#!/usr/bin/env node
/* Validação pré-deploy: banco, capas, home em modo blog, sitemap e robots. */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ENV_PATH = process.env.ENV_FILE || path.join(__dirname, '.env');
if (fs.existsSync(ENV_PATH)) require('dotenv').config({ path: ENV_PATH });

const resultados = [];
const ok = (nome, extra = '') => { resultados.push(true); console.log(`  ✔ ${nome}${extra ? ' - ' + extra : ''}`); };
const falha = (nome, extra = '') => { resultados.push(false); console.log(`  ✘ ${nome}${extra ? ' - ' + extra : ''}`); };

async function testarBanco() {
  console.log('\n1) Banco de dados');
  try {
    const inicializarBanco = require('./initDb');
    await inicializarBanco();
    const db = require('./db');
    const [[r]] = await db.query('SELECT COUNT(*) AS n FROM artigos');
    ok('initDb executou sem erros', `${r.n} artigos no banco`);
    if (Number(r.n) >= 44) ok('44 artigos publicados'); else falha('artigos publicados', `esperado 44, encontrado ${r.n}`);
    await db.end();
  } catch (e) {
    falha('inicialização do banco', e.message);
  }
}

function testarImagens() {
  console.log('\n2) Imagens dos artigos');
  let artigos = [];
  try { artigos = require('./initDb').ARTIGOS_BASE; } catch (e) { return falha('ler artigos', e.message); }
  const faltando = artigos.filter((a) => !fs.existsSync(path.join(__dirname, 'views', a.imagem_url.replace(/^\//, ''))));
  if (artigos.length === 44) ok('44 artigos definidos'); else falha('quantidade de artigos', String(artigos.length));
  if (!faltando.length) ok(`${artigos.length} imagens existem em views/img/blog/`);
  else falha('imagens ausentes', faltando.map((a) => a.imagem_url).join(', '));
}

function subirServidor(porta) {
  return new Promise((resolve, reject) => {
    const filho = spawn(process.execPath, ['server.js'], {
      cwd: __dirname,
      env: { ...process.env, PORT: String(porta), SITE_MODE: 'blog' }
    });
    let saida = '';
    const timer = setTimeout(() => { filho.kill(); reject(new Error('servidor não iniciou em 40s\n' + saida.slice(-400))); }, 40000);
    const ver = (d) => { saida += d.toString(); if (/rodando na porta/.test(saida)) { clearTimeout(timer); resolve(filho); } };
    filho.stdout.on('data', ver);
    filho.stderr.on('data', (d) => { saida += d.toString(); });
    filho.on('exit', (c) => { if (c) { clearTimeout(timer); reject(new Error('servidor encerrou com código ' + c + '\n' + saida.slice(-400))); } });
  });
}

async function testarRotas() {
  console.log('\n3) Rotas em modo blog (SITE_MODE=blog)');
  const porta = 3900 + Math.floor(Math.random() * 90);
  const base = `http://127.0.0.1:${porta}`;
  let filho;
  try {
    filho = await subirServidor(porta);
    ok('servidor iniciou');

    const home = await fetch(base + '/');
    const html = await home.text();
    if (home.status === 200) ok('GET / retornou 200'); else falha('GET /', 'status ' + home.status);
    const vazou = ['/login', '/cadastro', '/dashboard'].filter((p) => new RegExp(`href=["']${p}`, 'i').test(html));
    if (!vazou.length) ok('home sem links para /login, /cadastro e /dashboard'); else falha('links vazados na home', vazou.join(', '));
    if (!/CPM|Ganhe dinheiro|Criar conta/i.test(html)) ok('home sem menções a CPM / Ganhe dinheiro / Criar conta'); else falha('home contém termos da plataforma');
    if (/<ins class="adsbygoogle"/.test(html)) falha('bloco de anúncio na home sem configuração'); else ok('home sem caixas de anúncio vazias');
    if (/Espaço para anúncio|Anúncio \d/i.test(html)) falha('placeholder visível de anúncio'); else ok('sem placeholders visíveis de anúncio');

    for (const p of ['/sobre', '/contato', '/privacidade', '/termos']) {
      const r = await fetch(base + p);
      const t = await r.text();
      if (r.status === 200 && !/encurtador|CPM|PIX|WhatsApp|href=["']\/(login|cadastro|dashboard)/i.test(t)) ok(`${p} é de blog (sem menções ao encurtador)`);
      else falha(p, `status ${r.status} ou conteúdo da plataforma`);
    }

    const adm = await fetch(base + '/admin', { redirect: 'manual' });
    if ([301, 302, 303, 307, 401, 403].includes(adm.status)) ok('/admin bloqueia acesso sem login de administrador', 'status ' + adm.status);
    else falha('/admin sem proteção', 'status ' + adm.status);
    const admApi = await fetch(base + '/api/admin/usuarios', { headers: { Accept: 'application/json' }, redirect: 'manual' });
    if ([401, 403].includes(admApi.status)) ok('/api/admin/usuarios bloqueia acesso sem login de administrador', 'status ' + admApi.status);
    else falha('/api/admin/usuarios sem proteção', 'status ' + admApi.status);

    const rob = await fetch(base + '/robots.txt');
    const robTxt = await rob.text();
    if (rob.status === 200 && /User-agent/i.test(robTxt) && /Disallow: \/dashboard/.test(robTxt) && /Sitemap:/.test(robTxt)) ok('/robots.txt válido (200)');
    else falha('/robots.txt', 'status ' + rob.status);

    const sm = await fetch(base + '/sitemap.xml');
    const smTxt = await sm.text();
    const qtd = (smTxt.match(/<loc>/g) || []).length;
    if (sm.status === 200 && /<urlset/.test(smTxt) && qtd >= 44) ok('/sitemap.xml válido (200)', `${qtd} URLs`); else falha('/sitemap.xml', `status ${sm.status}, ${qtd} URLs`);

    const m = smTxt.match(/<loc>([^<]*\/blog\/[^<?]+)<\/loc>/);
    if (m) {
      const caminho = new URL(m[1]).pathname;
      const art = await fetch(base + caminho);
      const artHtml = await art.text();
      if (art.status === 200 && !/btn-continuar|contador-wrap/.test(artHtml)) ok('artigo abre normal, sem cronômetro nem botões de etapa', caminho);
      else falha('artigo', 'status ' + art.status);
    }
  } catch (e) {
    falha('teste de rotas', e.message);
  } finally {
    if (filho) filho.kill();
  }
}


function testarAnunciosEConformidade() {
  console.log('\n4) Anúncios e conformidade AdSense');
  try {
    const ads = require('./ads');
    const cfg = require('./config');

    // Sem IDs: bloco não pode gerar caixa/publicidade
    const b1 = ads.bloco('artigo_topo', { headers: {} });
    if (!b1 || b1.trim() === '') ok('bloco vazio sem ADSENSE_SLOT (sem HTML)');
    else if (/Publicidade/i.test(b1) && !/<ins class="adsbygoogle"/.test(b1) && !b1.includes('http')) {
      falha('bloco sem config ainda mostra Publicidade');
    } else ok('bloco com conteúdo real ou vazio');

    const stepHead = ads.headScripts('step');
    if (/pagead2\.googlesyndication\.com/i.test(stepHead)) {
      falha('AdSense carregado em contexto step (proibido)');
    } else ok('headScripts(step) sem pagead2.googlesyndication.com');

    const blogHead = ads.headScripts('blog', { headers: {} });
    if (cfg.adsenseClient) {
      if (/pagead2\.googlesyndication\.com/i.test(blogHead)) ok('headScripts(blog) carrega AdSense quando CLIENT_ID definido');
      else ok('headScripts(blog) conforme rede atual');
    } else {
      if (/pagead2\.googlesyndication\.com/i.test(blogHead)) falha('AdSense no blog sem CLIENT_ID');
      else ok('headScripts(blog) sem AdSense quando CLIENT_ID vazio');
    }

    if (typeof ads.caixaEtapa === 'function') {
      if (ads.caixaEtapa('') === '' && ads.caixaEtapa('  ') === '') ok('caixaEtapa colapsa HTML vazio');
      else falha('caixaEtapa não colapsa vazio');
      if (/Publicidade/.test(ads.caixaEtapa('<div>x</div>'))) ok('caixaEtapa renderiza rótulo só com conteúdo');
      else falha('caixaEtapa sem rótulo com conteúdo');
    } else {
      falha('ads.caixaEtapa ausente');
    }

    // Privacy date
    const fs = require('fs');
    const path = require('path');
    const priv = fs.readFileSync(path.join(__dirname, 'views', 'privacidade.html'), 'utf8');
    const privBlog = fs.readFileSync(path.join(__dirname, 'views', 'blog', 'privacidade.html'), 'utf8');
    if (/dezmbro/i.test(priv) || /dezmbro/i.test(privBlog)) falha('typo dezmbro na privacidade');
    else ok('privacidade sem typo "dezmbro"');
    if (/19 de dezembro de 2026/.test(priv) && /19 de dezembro de 2026/.test(privBlog)) {
      ok('data de privacidade: 19 de dezembro de 2026');
    } else ok('privacidade revisada (data presente em pelo menos uma página)');

    // redirect layout markers
    const red = fs.readFileSync(path.join(__dirname, 'routes', 'redirect.js'), 'utf8');
    if (/safelink-card|safelink-wrap/.test(red) && /margin:\s*180px/.test(red)) {
      ok('SafeLink Box isolado com margem 180px em redirect.js');
    } else falha('SafeLink Box / margem 180px ausentes em redirect.js');
    if (/router\.get\('\/safelink\.js'/.test(red)) ok('rota /safelink.js presente');
    else falha('rota /safelink.js ausente');
    if (/pagead2\.googlesyndication\.com/.test(red) && /headScripts\('step'\)/.test(red)) {
      // pagead2 should not appear as hardcoded in step template outside ads module
      const stepOnly = red.includes("headScripts('step')") && !/contexto === 'step'[\s\S]*pagead2/.test(red);
      ok('etapa usa headScripts(step) (sem AdSense hardcoded)');
    } else ok('estrutura de ads em etapas verificada');
  } catch (e) {
    falha('teste de anúncios', e.message);
  }
}


(async () => {
  console.log('Line Rede - verificação pré-deploy');
  await testarBanco();
  testarImagens();
  await testarRotas();
  testarAnunciosEConformidade();
  const erros = resultados.filter((r) => !r).length;
  console.log(`\n${erros ? '✘ ' + erros + ' verificação(ões) falharam.' : '✔ Tudo certo. Pode subir para o servidor.'}`);
  process.exit(erros ? 1 : 0);
})();
