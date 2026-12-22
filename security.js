const crypto = require('crypto');
const cfg = require('./config');

const SEGREDO = () => cfg.secret;
const MIN_SEGUNDOS = () => cfg.minStepSeconds;

const ENCURTADORES = [
  'bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'is.gd', 'goo.gl', 'ow.ly', 'rebrand.ly',
  'shorturl.at', 'tiny.cc', 'bl.ink', 'rb.gy', 'linktr.ee'
];
const PALAVRAS_PROIBIDAS = ['keygen', 'warez', 'nulled', 'crackeado', 'serial-key', 'phishing'];

function listaEnv(nome) {
  return String(process.env[nome] || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
}

function ipPrivadoOuLiteral(host) {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  if (host.includes(':')) return true;
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return true;
  return false;
}

function hostBate(host, dominio) {
  return host === dominio || host.endsWith('.' + dominio);
}

// Valida a URL de destino antes de criar o link (malware, phishing, pirataria, loops)
async function validarDestino(urlStr) {
  let u;
  try { u = new URL(urlStr); } catch (_) { return { ok: false, erro: 'URL inválida.' }; }

  if (!['http:', 'https:'].includes(u.protocol)) return { ok: false, erro: 'Use apenas links http:// ou https://.' };
  if (u.username || u.password) return { ok: false, erro: 'URLs com usuário e senha não são permitidas.' };

  const host = u.hostname.toLowerCase();
  if (ipPrivadoOuLiteral(host)) return { ok: false, erro: 'Links para endereços IP ou rede local não são permitidos.' };
  if (host.split('.').some((p) => p.startsWith('xn--'))) return { ok: false, erro: 'Domínios com caracteres disfarçados não são permitidos.' };
  if (urlStr.length > 2000) return { ok: false, erro: 'URL muito longa.' };

  const proprio = (process.env.DOMINIO || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
  if (proprio && hostBate(host, proprio)) return { ok: false, erro: 'Não é possível encurtar um link da própria Line Rede.' };
  if (ENCURTADORES.some((d) => hostBate(host, d))) return { ok: false, erro: 'Links de outros encurtadores não são aceitos.' };

  const bloqueados = listaEnv('BLOCKLIST_DOMINIOS');
  if (bloqueados.some((d) => hostBate(host, d))) return { ok: false, erro: 'Este domínio está bloqueado por violar nossos termos.' };

  const alvo = (host + u.pathname).toLowerCase();
  const palavras = PALAVRAS_PROIBIDAS.concat(listaEnv('BLOCKLIST_PALAVRAS'));
  if (palavras.some((p) => alvo.includes(p))) return { ok: false, erro: 'Este tipo de conteúdo não é permitido na Line Rede.' };

  // Google Safe Browsing (opcional): defina SAFE_BROWSING_KEY no .env
  const chave = process.env.SAFE_BROWSING_KEY;
  if (chave && typeof fetch === 'function') {
    try {
      const resp = await fetch('https://safebrowsing.googleapis.com/v4/threatMatches:find?key=' + encodeURIComponent(chave), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: { clientId: 'linerede', clientVersion: '1.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url: urlStr }]
          }
        }),
        signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined
      });
      const dados = await resp.json();
      if (dados && dados.matches && dados.matches.length > 0) {
        return { ok: false, erro: 'Este link foi identificado como malicioso (malware ou phishing).' };
      }
    } catch (_) { /* se a consulta falhar, segue com as demais regras */ }
  }
  return { ok: true };
}

function gerarToken(logId, etapa) {
  return crypto.createHmac('sha256', SEGREDO()).update(`${logId}:${etapa}`).digest('hex').slice(0, 32);
}

function tokenValido(logId, etapa, token) {
  const esperado = gerarToken(logId, etapa);
  const a = Buffer.from(esperado);
  const b = Buffer.from(String(token || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Rate limit simples em memória
const baldes = new Map();
function limitar(chave, max, janelaMs) {
  const agora = Date.now();
  const item = baldes.get(chave) || { n: 0, ate: agora + janelaMs };
  if (agora > item.ate) { item.n = 0; item.ate = agora + janelaMs; }
  item.n += 1;
  baldes.set(chave, item);
  return item.n <= max;
}
setInterval(() => {
  const agora = Date.now();
  for (const [k, v] of baldes) if (agora > v.ate) baldes.delete(k);
}, 60000).unref();

function origemConfiavel(req) {
  const origem = req.headers.origin || req.headers.referer || '';
  if (!origem) return false;
  try {
    const host = new URL(origem).host;
    if (host === req.get('host')) return true;
    for (const d of cfg.blogDomains) {
      try {
        const base = /^https?:\/\//i.test(d) ? d : 'https://' + d;
        if (new URL(base).host === host) return true;
      } catch (_) { /* ignora entrada inválida */ }
    }
    return false;
  } catch (_) { return false; }
}

// ---------- Antifraude ----------
const ASSINATURAS_BOT = [
  'bot', 'crawler', 'spider', 'curl', 'wget', 'python', 'headless', 'phantom', 'selenium', 'puppeteer',
  'playwright', 'httpclient', 'okhttp', 'axios', 'node-fetch', 'go-http', 'java/', 'libwww', 'scrapy',
  'facebookexternalhit', 'whatsapp', 'telegrambot', 'discordbot', 'slurp', 'bingpreview', 'lighthouse',
  'googlebot', 'adsbot', 'mediapartners', 'preview', 'monitor', 'uptime'
];

function ehBot(ua) {
  const u = String(ua || '').toLowerCase();
  if (!u || u.length < 15) return true;
  return ASSINATURAS_BOT.some((s) => u.includes(s));
}

// Cabeçalhos inconsistentes: navegador de verdade sempre envia accept-language e accept
function cabecalhosSuspeitos(req) {
  const h = req.headers;
  if (!h['accept-language'] || !h['accept']) return true;
  const ua = String(h['user-agent'] || '');
  if (/Chrome\/\d+/.test(ua) && !h['sec-fetch-mode'] && !/Android|iPhone|iPad|Instagram|FBAN|FBAV|Line|Telegram/i.test(ua)) return true;
  return false;
}

function ipPrefixo(ip) {
  const s = String(ip || '').replace(/^::ffff:/, '');
  if (s.includes('.')) return s.split('.').slice(0, 3).join('.');
  return s.split(':').slice(0, 4).join(':');
}

function hashCurto(txt) {
  return crypto.createHmac('sha256', SEGREDO()).update(String(txt)).digest('hex').slice(0, 24);
}

function fingerprint(req) {
  const ip = req.ip || '';
  return hashCurto(`${ip}|${req.headers['user-agent'] || ''}|${req.headers['accept-language'] || ''}`);
}

// Token de sessão assinado (HMAC + expiração + hash do IP), usado para entrar na etapa (inclusive em outro domínio)
function gerarTokenSessao(logId, ip, minutos = 14) {
  const exp = Date.now() + minutos * 60 * 1000;
  const base = `${logId}.${exp}.${hashCurto(ipPrefixo(ip))}`;
  const sig = crypto.createHmac('sha256', SEGREDO()).update(base).digest('hex').slice(0, 32);
  return `${exp}.${sig}`;
}

function tokenSessaoValido(logId, ip, token) {
  const [exp, sig] = String(token || '').split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const base = `${logId}.${exp}.${hashCurto(ipPrefixo(ip))}`;
  const esperado = crypto.createHmac('sha256', SEGREDO()).update(base).digest('hex').slice(0, 32);
  const a = Buffer.from(esperado), b = Buffer.from(sig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Token do passo (parâmetro ?k= do artigo): { c: clique, l: link, s: etapa, n: total, ts } + HMAC
function b64u(buf) { return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function gerarTokenPasso(logId, linkId, etapa, total, artigoSlug = '', usados = []) {
  const corpo = b64u(JSON.stringify({
    c: Number(logId), l: Number(linkId), s: Number(etapa), n: Number(total), ts: Date.now(),
    a: String(artigoSlug || ''), u: [...new Set((Array.isArray(usados) ? usados : []).map(String))].slice(0, 7)
  }));
  const sig = crypto.createHmac('sha256', SEGREDO()).update('passo.' + corpo).digest('hex').slice(0, 40);
  return `${corpo}.${sig}`;
}
function lerTokenPasso(token, maxMin = 14) {
  const [corpo, sig] = String(token || '').split('.');
  if (!corpo || !sig) return null;
  const esperado = crypto.createHmac('sha256', SEGREDO()).update('passo.' + corpo).digest('hex').slice(0, 40);
  const a = Buffer.from(esperado), b = Buffer.from(sig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(corpo.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (!p || !p.c || !p.l || !p.s || !p.n || Date.now() - Number(p.ts) > maxMin * 60 * 1000) return null;
    if (p.a && (!Array.isArray(p.u) || !p.u.includes(p.a))) return null;
    return p;
  } catch (_) { return null; }
}

module.exports = {
  gerarTokenPasso, lerTokenPasso,
  validarDestino, gerarToken, tokenValido, limitar, origemConfiavel, MIN_SEGUNDOS,
  ehBot, cabecalhosSuspeitos, fingerprint, gerarTokenSessao, tokenSessaoValido
};
