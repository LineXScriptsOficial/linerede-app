#!/usr/bin/env node
/* Setup automático: cria o .env, gera segredos, garante o banco e as capas editoriais. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAIZ = __dirname;
const ENV_PATH = process.env.ENV_FILE || path.join(RAIZ, '.env');
const EXEMPLO = path.join(RAIZ, '.env.example');
const IMG_DIR = path.join(RAIZ, 'views', 'img', 'blog');

const log = (m) => console.log(`[setup] ${m}`);
const segredo = () => crypto.randomBytes(32).toString('hex');
const ehPlaceholder = (v) => !v || /troque|sua_senha|seudominio|^$/i.test(v);

function lerEnv(texto) {
  const mapa = {};
  texto.split(/\r?\n/).forEach((l) => {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=(.*)$/);
    if (m) mapa[m[1]] = m[2];
  });
  return mapa;
}

function definir(texto, chave, valor) {
  const re = new RegExp(`^${chave}=.*$`, 'm');
  return re.test(texto) ? texto.replace(re, `${chave}=${valor}`) : texto.replace(/\s*$/, '\n') + `${chave}=${valor}\n`;
}

// 1) .env e segredos ---------------------------------------------------------
function prepararEnv() {
  let criado = false;
  if (!fs.existsSync(ENV_PATH)) {
    fs.mkdirSync(path.dirname(ENV_PATH), { recursive: true });
    fs.copyFileSync(EXEMPLO, ENV_PATH);
    criado = true;
    log(`.env criado a partir do .env.example (${ENV_PATH})`);
  }
  let texto = fs.readFileSync(ENV_PATH, 'utf8');
  let atual = lerEnv(texto);
  const exemplo = lerEnv(fs.readFileSync(EXEMPLO, 'utf8'));

  // variáveis novas do exemplo que faltam no .env existente
  Object.keys(exemplo).forEach((k) => {
    if (!(k in atual)) { texto = definir(texto, k, exemplo[k]); log(`variável adicionada: ${k}`); }
  });
  atual = lerEnv(texto);

  ['SAFELINK_SECRET_KEY', 'SESSION_SECRET', 'JWT_SECRET'].forEach((k) => {
    const cur = (process.env[k] || atual[k] || '').trim();
    if (ehPlaceholder(cur)) { texto = definir(texto, k, segredo()); log(`${k} gerado (64 caracteres hexadecimais)`); }
  });

  // senha do admin: gera uma forte se ainda estiver com o texto padrão
  const admSenha = (process.env.ADMIN_PASSWORD || lerEnv(texto).ADMIN_PASSWORD || '').trim();
  if (ehPlaceholder(admSenha)) {
    const nova = crypto.randomBytes(9).toString('base64').replace(/[^A-Za-z0-9]/g, 'x');
    texto = definir(texto, 'ADMIN_PASSWORD', nova);
    log(`ADMIN_PASSWORD gerada: ${nova}  (login em /login com o ADMIN_EMAIL do .env; altere se quiser)`);
  }

  // padrão inicial seguro para aprovação: só em .env novo
  if (criado) {
    texto = definir(texto, 'SITE_MODE', 'blog');
    texto = definir(texto, 'MONETIZATION_NETWORK', 'adsense');
  }
  fs.writeFileSync(ENV_PATH, texto);
  Object.entries(lerEnv(texto)).forEach(([k, v]) => { if (!(k in process.env)) process.env[k] = v.trim(); });
}

// 2) banco de dados -----------------------------------------------------------
async function garantirBanco() {
  let mysql;
  try { mysql = require('mysql2/promise'); } catch (_) { return log('mysql2 não instalado: pulei a criação do banco'); }
  const nome = process.env.DB_NAME || 'encurtador';
  for (let t = 1; t <= 30; t++) {
    try {
      const conn = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASS,
        ...(String(process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL || '').toLowerCase() === 'true' ? { allowPublicKeyRetrieval: true } : {}) });
      await conn.query(`CREATE DATABASE IF NOT EXISTS \`${nome}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      await conn.end();
      return log(`banco "${nome}" pronto`);
    } catch (e) {
      if (t === 30) return log(`aviso: não consegui conectar ao MySQL (${e.code || e.message}). Confira DB_HOST/DB_USER/DB_PASS.`);
      if (t === 1) log('aguardando o MySQL ficar disponível...');
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

// 3) capas editoriais coloridas (capa-30 a capa-44) --------------------------
const PALETAS = {
  'Finanças': ['#065f46', '#10b981', '#facc15'],
  'Saúde': ['#9f1239', '#f43f5e', '#fed7aa'],
  'Tecnologia': ['#1e3a8a', '#6366f1', '#22d3ee'],
  'Produtividade': ['#b45309', '#f59e0b', '#fef08a'],
  'Trabalho': ['#312e81', '#3b82f6', '#c4b5fd']
};
const ICONES = {
  'Finanças': '<circle r="150" fill="none" stroke="#fff" stroke-width="16"/><circle r="108" fill="none" stroke="#fff" stroke-width="8"/><text y="62" font-size="170" font-weight="800" text-anchor="middle" fill="#fff">$</text>',
  'Saúde': '<rect x="-48" y="-160" width="96" height="320" rx="22" fill="#fff"/><rect x="-160" y="-48" width="320" height="96" rx="22" fill="#fff"/>',
  'Tecnologia': '<rect x="-100" y="-100" width="200" height="200" rx="26" fill="none" stroke="#fff" stroke-width="14"/><rect x="-46" y="-46" width="92" height="92" rx="12" fill="#fff"/>' +
    [-60, 0, 60].map((p) => `<path d="M${p} -100v-48M${p} 100v48M-100 ${p}h-48M100 ${p}h48" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`).join(''),
  'Produtividade': '<circle r="150" fill="none" stroke="#fff" stroke-width="16"/><path d="M0 0V-100M0 0L70 34" stroke="#fff" stroke-width="16" stroke-linecap="round"/><circle r="12" fill="#fff"/>',
  'Trabalho': '<rect x="-150" y="-70" width="300" height="220" rx="24" fill="none" stroke="#fff" stroke-width="16"/><path d="M-60 -70v-44a20 20 0 0 1 20-20h80a20 20 0 0 1 20 20v44" fill="none" stroke="#fff" stroke-width="16"/><path d="M-150 20h300" stroke="#fff" stroke-width="12"/><rect x="-18" y="6" width="36" height="32" rx="6" fill="#fff"/>'
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function quebrar(titulo, max = 21) {
  const linhas = []; let cur = '';
  titulo.split(/\s+/).forEach((p) => {
    if ((cur + ' ' + p).trim().length > max && cur) { linhas.push(cur); cur = p; } else cur = (cur + ' ' + p).trim();
  });
  if (cur) linhas.push(cur);
  return linhas.slice(0, 5);
}

function svgCapa(a) {
  const [c1, c2, ac] = PALETAS[a.categoria] || PALETAS['Tecnologia'];
  const linhas = quebrar(a.titulo);
  const y0 = 337 - Math.round(linhas.length * 33) + 46;
  const textos = linhas.map((l, i) => `<text x="70" y="${y0 + i * 66}" font-size="50" font-weight="800" fill="#fff" font-family="Arial, Helvetica, sans-serif">${esc(l)}</text>`).join('');
  const larg = a.categoria.length * 19 + 56;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="1200" height="675" fill="url(#g)"/>
<circle cx="1050" cy="60" r="300" fill="#fff" opacity="0.07"/><circle cx="120" cy="700" r="240" fill="#fff" opacity="0.06"/>
<g transform="translate(1010 337) scale(0.9)">${ICONES[a.categoria] || ICONES['Tecnologia']}</g>
<rect x="70" y="64" width="${larg}" height="52" rx="26" fill="#fff"/>
<text x="98" y="103" font-size="24" font-weight="800" fill="${c1}" font-family="Arial, Helvetica, sans-serif">${esc(a.categoria.toUpperCase())}</text>
${textos}
<rect x="70" y="557" width="80" height="5" fill="${ac}"/>
<text x="70" y="596" font-size="22" fill="#fff" opacity="0.88" font-family="Arial, Helvetica, sans-serif">REVISTA Line Rede</text>
</svg>`;
}

async function garantirCapas() {
  let artigos = [];
  try { artigos = require('./initDb').ARTIGOS_BASE.filter((a) => a.id >= 30 && a.id <= 44); } catch (e) { return log('não consegui ler os artigos: ' + e.message); }
  fs.mkdirSync(IMG_DIR, { recursive: true });
  const forcar = process.env.FORCE_COVERS === '1' || process.argv.includes('--covers');
  let sharp = null;
  try { sharp = require('sharp'); } catch (_) { /* opcional */ }

  let gerou = 0, faltando = 0;
  for (const a of artigos) {
    const arquivo = path.join(IMG_DIR, path.basename(a.imagem_url));
    if (fs.existsSync(arquivo) && !forcar) continue;
    if (!sharp) { faltando++; continue; }
    await sharp(Buffer.from(svgCapa(a))).jpeg({ quality: 90 }).toFile(arquivo);
    gerou++;
  }
  if (gerou) log(`${gerou} capa(s) editorial(is) gerada(s) em views/img/blog/`);
  if (faltando) log(`aviso: ${faltando} capa(s) ausente(s) e o pacote "sharp" não está instalado (npm install sharp).`);
  if (!gerou && !faltando) log('capas editoriais 30-44 ok');
}

(async () => {
  prepararEnv();
  await garantirBanco();
  await garantirCapas();
  log('concluído. Próximos passos: npm run check  e  npm start');
})().catch((e) => { console.error('[setup] erro:', e); process.exit(1); });
