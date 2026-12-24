#!/usr/bin/env node
/* Setup automático: cria o .env, gera segredos, garante o banco. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAIZ = __dirname;
const ENV_PATH = process.env.ENV_FILE || path.join(RAIZ, '.env');
const EXEMPLO = path.join(RAIZ, '.env.example');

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

(async () => {
  prepararEnv();
  await garantirBanco();
  log('concluído. Próximos passos: npm start');
})().catch((e) => { console.error('[setup] erro:', e); process.exit(1); });
