const express = require('express');
const router = express.Router();
const db = require('../db');
const indicacao = require('../indicacao');
const seg = require('../security');
const cfg = require('../config');
const jwt = require('jsonwebtoken');
const blogArtigos = require('../blogArtigos');
const cfgSite = require('../configuracoes');
const contaServico = require('../contaServico');

function origemBlogExterno(req) {
  const origin = String(req.headers.origin || '');
  if (!origin || !process.env.BLOG_BASE_URL) return null;
  try {
    const base = /^https?:\/\//i.test(process.env.BLOG_BASE_URL) ? process.env.BLOG_BASE_URL : 'https://' + process.env.BLOG_BASE_URL;
    const o = new URL(base).origin;
    // Aceita o blog com e sem "www"
    const alt = o.includes('://www.') ? o.replace('://www.', '://') : o.replace('://', '://www.');
    if (origin === o || origin === alt) return origin;
  } catch (_) { /* ignora */ }
  return null;
}

// CORS só para o blog externo (BLOG_BASE_URL): safelink.js chama /api/step/*
router.use((req, res, next) => {
  const o = origemBlogExterno(req);
  if (o) {
    res.set('Access-Control-Allow-Origin', o);
    res.set('Access-Control-Allow-Credentials', 'true');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.set('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS' && o) return res.sendStatus(204);
  next();
});


// CPM definido no painel admin; sem ele, vale o do .env
function obterEcpmBase() {
  return cfgSite.numero('ecpm', parseFloat(process.env.ECPM_REAL || process.env.ECPM_BASE || '4.00'));
}

// Avisos curtos legíveis no celular
const paginaSimples = (texto) => `<!DOCTYPE html><html lang="pt-br"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Line Rede</title><link rel="stylesheet" href="/css/style.css"></head><body><p style="max-width:420px;margin:30vh auto;padding:0 20px;text-align:center;">${texto}</p></body></html>`;

router.get('/r/:slug', async (req, res) => {
  const { slug } = req.params;

  // Trava do painel admin: todos os links curtos pausados
  if (!cfgSite.ligado('links_ativos')) {
    res.set('Cache-Control', 'no-store');
    res.set('Retry-After', '600');
    return res.status(503).send(`<!DOCTYPE html>
<html lang="pt-br">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>Links em manutenção - Line Rede</title>
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <div class="container" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 20px;">
    <h1 style="font-size:1.8rem;font-weight:800;margin-bottom:12px;">Links em manutenção</h1>
    <p class="text-muted" style="max-width:420px;margin-bottom:24px;">Os links estão temporariamente indisponíveis. Tente novamente em alguns minutos.</p>
    <button class="btn btn-primary" onclick="location.reload()">Tentar de novo</button>
  </div>
</body>
</html>`);
  }

  try {
    const [links] = await db.query('SELECT * FROM links WHERE slug = ? LIMIT 1', [slug]);
    if (links.length === 0 || links[0].ativo === 0 || Number(links[0].bloqueado) === 1) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="pt-br">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Link indisponível - Line Rede</title>
          <link rel="stylesheet" href="/css/style.css">
        </head>
        <body>
          <div class="container" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 20px;">
            <h1 style="font-size:3rem;margin-bottom:10px;" class="text-gradient">404</h1>
            <h2 style="margin-bottom:10px;">Link não encontrado ou pausado</h2>
            <p class="text-muted" style="max-width:420px;margin-bottom:24px;">Este link encurtado não existe, expirou ou foi desativado pelo criador.</p>
            <a href="/" class="btn btn-primary">Ir para a Line Rede</a>
          </div>
        </body>
        </html>
      `);
    }

    const link = links[0];
    const ua = String(req.headers['user-agent'] || '').slice(0, 250);
    const referer = String(req.headers['referer'] || req.headers['referrer'] || '').slice(0, 490);
    const ip = req.ip || req.connection?.remoteAddress || '';

    let valido = 1;
    let motivo = null;

    // Auto-clique: o dono logado do link não gera ganho
    try {
      const t = req.cookies && req.cookies.token;
      if (t) {
        const dados = jwt.verify(t, process.env.JWT_SECRET);
        if (dados && Number(dados.id) === Number(link.usuario_id)) { valido = 0; motivo = 'auto_clique'; }
      }
    } catch (_) { /* cookie inválido: ignora */ }

    if (valido === 1 && seg.cabecalhosSuspeitos(req)) { valido = 0; motivo = 'cabecalhos'; }
    if (valido === 1 && cfg.requireReferer && !referer) { valido = 0; motivo = 'sem_referer'; }
    if (valido === 1 && !seg.limitar('clk:' + ip, 40, 60 * 60 * 1000)) { valido = 0; motivo = 'excesso_ip'; }

    const fp = seg.fingerprint(req);
    if (valido === 1) {
      const [[porFp]] = await db.query(
        `SELECT COUNT(*) AS n FROM cliques_log
         WHERE link_id = ? AND fingerprint = ? AND valido = 1 AND criado_em >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
        [link.id, fp]
      );
      const [[porIp]] = await db.query(
        `SELECT COUNT(*) AS n FROM cliques_log
         WHERE link_id = ? AND ip = ? AND valido = 1 AND criado_em >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
        [link.id, ip]
      );
      if (Number(porFp.n) >= cfg.maxPaidPerIp24h || Number(porIp.n) >= cfg.maxPaidPerIp24h) { valido = 0; motivo = 'limite_24h'; }
    }

    const [log] = await db.query(
      'INSERT INTO cliques_log (link_id, ip, user_agent, referer, etapa_atual, concluido, valido, motivo_invalido, fingerprint) VALUES (?, ?, ?, ?, 1, 0, ?, ?, ?)',
      [link.id, ip, ua, referer, valido, motivo, fp]
    );

    await db.query('UPDATE links SET cliques = cliques + 1 WHERE id = ?', [link.id]);

    const urlArt = await urlArtigoEtapa(req, log.insertId, link.id, 1, link.etapas || 1, [], '');
    if (urlArt) {
      res.set('Cache-Control', 'no-store');
      return res.redirect(urlArt);
    }
    return res.status(503).send(paginaSimples('Não há artigos suficientes para iniciar esta sequência. Tente novamente mais tarde.'));

  } catch (err) {
    console.error(err);
    res.status(500).send(paginaSimples('Erro no servidor.'));
  }
});

// ---------- Modo "artigos reais como etapas" (USE_BLOG_ARTICLES_AS_STEPS=true) ----------
async function urlArtigoEtapa(req, logId, linkId, etapa, total, usados = [], categoriaFixa = '') {
  // Artigos vêm do blog externo (BLOG_BASE_URL). categoriaFixa trava a sequência na mesma categoria.
  const blogExterno = blogArtigos.baseExterna();
  if (!blogExterno) return '';
  const artigo = await blogArtigos.sortearArtigo(usados, categoriaFixa, total - etapa + 1);
  if (!artigo) return '';
  const usadosAtuais = [...new Set([...(Array.isArray(usados) ? usados : []), artigo.slug])];
  const cat = artigo.categoriaFixa || artigo.categoria || categoriaFixa || '';
  const kExt = seg.gerarTokenPasso(logId, linkId, etapa, total, artigo.slug, usadosAtuais, cat);
  return `${blogExterno}/blog/${encodeURIComponent(artigo.slug)}?k=${encodeURIComponent(kExt)}`;
}

async function carregarPasso(k) {
  const p = seg.lerTokenPasso(k);
  if (!p) return { erro: 'Link expirado ou inválido. Clique no link original novamente.', status: 403 };
  const [rows] = await db.query(
    `SELECT cl.id, cl.link_id, cl.etapa_atual, cl.concluido, cl.valido, cl.ganho_gerado, cl.etapa_servida_em,
            TIMESTAMPDIFF(SECOND, cl.etapa_servida_em, NOW()) AS decorrido,
            l.etapas, l.url_destino, l.usuario_id
       FROM cliques_log cl JOIN links l ON l.id = cl.link_id WHERE cl.id = ?`, [p.c]);
  if (!rows.length || Number(rows[0].link_id) !== Number(p.l)) return { erro: 'Sessão inválida.', status: 403 };
  const s = rows[0];
  if (Number(s.concluido) === 1) return { erro: 'Este link já foi concluído.', status: 409 };
  if (Number(s.etapa_atual) !== Number(p.s)) return { erro: 'Etapa já utilizada. Clique no link original novamente.', status: 409 };
  return { p, s };
}

// Inicia o cronômetro da etapa no servidor (só na primeira abertura da etapa)
router.post('/api/step/info', async (req, res) => {
  try {
    if (!seg.limitar('stpi:' + (req.ip || ''), 60, 60 * 1000)) return res.status(429).json({ erro: 'Muitas requisições.' });
    const r = await carregarPasso(req.body && req.body.k);
    if (r.erro) return res.status(r.status).json({ sucesso: false, erro: r.erro });
    await db.query('UPDATE cliques_log SET etapa_servida_em = NOW() WHERE id = ? AND etapa_servida_em IS NULL', [r.s.id]);

    const step = Number(r.p.s);
    const total = Math.min(Number(r.p.n), Number(r.s.etapas));
    const categoria = String(r.p.cat || (r.p.a ? blogArtigos.categoriaDeSlug(r.p.a) : '') || '');
    const usados = Array.isArray(r.p.u) ? r.p.u : [String(r.p.a || '')].filter(Boolean);
    const ultima = step >= total;

    // Prévia do próximo artigo (não avança a etapa — só para o card editorial no blog)
    let nextSlug = '';
    let nextCategoria = categoria;
    if (!ultima) {
      try {
        const preview = await blogArtigos.sortearArtigo(usados, categoria, total - step);
        if (preview) {
          nextSlug = preview.slug || '';
          nextCategoria = preview.categoriaFixa || preview.categoria || categoria;
        }
      } catch (_) { /* prévia opcional */ }
    }

    res.set('Cache-Control', 'no-store');
    res.json({
      sucesso: true,
      step,
      total,
      min: seg.MIN_SEGUNDOS(),
      categoria,
      ultima: !!ultima,
      nextSlug,
      nextCategoria,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ sucesso: false, erro: 'Erro no servidor.' });
  }
});

// Valida o tempo no servidor e avança: próximo artigo sorteado ou destino final (credita o saldo)
router.post('/api/step/verify', async (req, res) => {
  try {
    if (!seg.limitar('stpv:' + (req.ip || ''), 30, 60 * 1000)) return res.status(429).json({ erro: 'Muitas requisições.' });
    const r = await carregarPasso(req.body && req.body.k);
    if (r.erro) return res.status(r.status).json({ sucesso: false, erro: r.erro });
    const { p, s } = r;
    if (p.a && String(req.body && req.body.slug || '') !== p.a) {
      return res.status(403).json({ sucesso: false, erro: 'Artigo da etapa inválido.' });
    }

    if (s.decorrido === null) return res.status(409).json({ sucesso: false, erro: 'Recarregue a página para iniciar a contagem.' });
    if (Number(s.decorrido) < seg.MIN_SEGUNDOS() - 1) {
      await db.query('UPDATE cliques_log SET valido = 0, motivo_invalido = ? WHERE id = ?', ['bypass_tempo', s.id]);
      return res.status(429).json({ sucesso: false, erro: 'Aguarde o fim da contagem.' });
    }

    const total = Math.max(1, Number(s.etapas) || 1);
    const novaEtapa = Number(s.etapa_atual) + 1;
    let next = '';
    if (novaEtapa <= total) {
      const usados = Array.isArray(p.u) ? p.u : [String(req.body && req.body.slug || '')].filter(Boolean);
      // categoria fixa gravada no token da etapa anterior (trava a sequência)
      const categoriaFixa = String(p.cat || (p.a ? blogArtigos.categoriaDeSlug(p.a) : '') || '');
      next = await urlArtigoEtapa(req, s.id, s.link_id, novaEtapa, total, usados, categoriaFixa);
      if (!next) return res.status(503).json({ sucesso: false, erro: 'Não há artigos disponíveis para continuar esta sequência.' });
    }

    const [upd] = await db.query(
      'UPDATE cliques_log SET etapa_atual = etapa_atual + 1, imp_ok = 0, etapa_servida_em = NULL WHERE id = ? AND etapa_atual = ?',
      [s.id, s.etapa_atual]
    );
    if (upd.affectedRows === 0) return res.status(409).json({ sucesso: false, erro: 'Etapa já processada.' });

    if (novaEtapa > total) {
      let ganho = 0;
      if (Number(s.valido) === 1 && Number(s.ganho_gerado) === 0) {
        const fator = 1 + (total - 1) * 0.25;
        // Bônus do nível da conta (definido no painel admin; 0% quando nenhum nível tem bônus)
        let bonus = 0;
        try { bonus = await contaServico.bonusNivel(s.usuario_id); } catch (e) { console.error('Bônus de nível:', e.message); }
        ganho = Number((((obterEcpmBase() * fator) / 1000) * (1 + bonus / 100)).toFixed(4));
      }
      const [c] = await db.query('UPDATE cliques_log SET concluido = 1, ganho_gerado = ? WHERE id = ? AND concluido = 0', [ganho, s.id]);
      if (c.affectedRows > 0 && ganho > 0) {
        await indicacao.creditarGanho(s.usuario_id, ganho);
      }
      // Revalida na saída: um destino que entrou na lista de bloqueio depois não é aberto
      const seguro = await seg.validarDestino(s.url_destino);
      if (!seguro.ok) return res.status(403).json({ sucesso: false, erro: 'Destino bloqueado por segurança.' });
      return res.json({ sucesso: true, destino: s.url_destino });
    }

    res.json({ sucesso: true, next, step: novaEtapa, total });
  } catch (err) {
    console.error(err);
    res.status(500).json({ sucesso: false, erro: 'Erro ao avançar etapa.' });
  }
});

// Script do safelink (barra "ETAPA X de Y" + contador) incluído no blog externo:
// <script src="https://SEU_DOMINIO/safelink.js"></script>
router.get('/safelink.js', (req, res) => {
  res.type('application/javascript; charset=utf-8');
  res.set('Cache-Control', 'no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  const minSeg = Number(cfg.minStepSeconds) || 12;
  res.send(require('fs').readFileSync(require('path').join(__dirname, '..', 'safelink.client.js'), 'utf8').replace(/__MIN__/g, String(minSeg)));
});

module.exports = router;
