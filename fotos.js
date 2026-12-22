#!/usr/bin/env node
/* Baixa fotos reais (Unsplash, licença gratuita, não geradas por IA) para as capas dos artigos.
   Uso: npm run fotos   (precisa de internet). Se algum download falhar, a capa atual é mantida. */
const fs = require('fs');
const path = require('path');
try { require('dotenv').config({ path: path.join(__dirname, '.env') }); } catch (_) {}
try {
  const extra = JSON.parse(fs.readFileSync(path.join(__dirname, 'chaves-fotos.json'), 'utf8'));
  for (const [k, v] of Object.entries(extra)) if (v && !process.env[k]) process.env[k] = String(v).trim();
} catch (_) {}

const IMG_DIR = path.join(__dirname, 'views', 'img', 'blog');
const CREDITOS = path.join(__dirname, 'views', 'creditos-fotos.json');

// id do artigo -> foto gratuita (Unsplash: https://unsplash.com/photos/<id> | Pexels: https://www.pexels.com/photo/<id>/)
const FOTOS = {
  12: { fonte: 'unsplash', id: 'nSpj-Z12lX0', autor: 'Tingey Injury Law Firm' },
  13: { fonte: 'unsplash', id: 'feySQdnLQv0', autor: 'Unsplash' },
  15: { fonte: 'unsplash', id: 'tdEjTjdLyuE', autor: 'Marília Castelli' },
  25: { fonte: 'commons', id: 'Chapada_Diamantina_91.jpg', autor: 'Lucia Carvalho Horta', licenca: 'CC BY-SA 4.0' },
  28: { fonte: 'unsplash', id: 'DUwZP3JzVC4', autor: 'Pauli Nie' },
  29: { fonte: 'unsplash', id: 'cB0rtI_FvNI', autor: 'Izabelly Marques' },
  // Fotos dos 8 artigos originais (substituem article-*.jpg)
  1: { fonte: 'unsplash', id: 'ZHHVvXNdMW0', autor: 'Dan Burton', arquivo: 'article-produtividade.jpg' },
  2: { fonte: 'unsplash', id: 'J2e34-1CVVs', autor: 'Thom Holmes', arquivo: 'article-tecnologia.jpg' },
  4: { fonte: 'unsplash', id: 'X_bbCAYzlTs', autor: 'Nathan Dumlao', arquivo: 'article-financas.jpg' },
  3: { fonte: 'unsplash', id: 'oQR1B87HsNs', autor: 'Tobias Rademacher', arquivo: 'article-espaco.jpg' },
  5: { fonte: 'unsplash', id: 'rUc9hVE-L-E', autor: 'Unsplash', arquivo: 'article-saude.jpg' },
  6: { fonte: 'unsplash', id: 'CzxYcHmkMSE', autor: 'Unsplash', arquivo: 'article-entretenimento.jpg' },
  7: { fonte: 'unsplash', id: 'saYjUJnF99E', autor: 'Markus Freise', arquivo: 'article-exercicio.jpg' },
  8: { fonte: 'unsplash', id: 'ouU8_n9aIlA', autor: 'Unsplash', arquivo: 'article-trabalho.jpg' },
  9: { fonte: 'unsplash', id: 'v9iowyOH7QQ', autor: "Unsplash" },
  10: { fonte: 'unsplash', id: 'b8YJ_OA2Ub4', autor: "Akshat Sharma" },
  11: { fonte: 'unsplash', id: 'evzHeMgbKOg', autor: "Vishnu Kalanad" },
  14: { fonte: 'unsplash', id: 'S8E1yLUNAw8', autor: "Jakub Żerdzicki" },
  16: { fonte: 'unsplash', id: 'lVZjvw-u9V8', autor: "İsmail Enes Ayhan" },
  17: { fonte: 'unsplash', id: 'hoadhzCXHps', autor: "SumUp" },
  18: { fonte: 'unsplash', id: '6L7iC129PNE', autor: "Oleksandr Sushko" },
  19: { fonte: 'unsplash', id: 'JSk0OT2Klac', autor: "SumUp" },
  20: { fonte: 'unsplash', id: 'mwaQp_50kz8', autor: "Kristaps Ungurs" },
  21: { fonte: 'unsplash', id: 'lcfH0p6emhw', autor: "Anastasiia Chepinska" },
  22: { fonte: 'unsplash', id: '6qxUg4jTWdE', autor: "Slaapwijsheid.nl" },
  23: { fonte: 'unsplash', id: 'IFOmcCYRwYI', autor: "idec" },
  24: { fonte: 'unsplash', id: '5zePzWNBr14', autor: "Raffaele Parente" },
  26: { fonte: 'pexels', id: '34234284', autor: "Beatriz Haiana" },
  27: { fonte: 'unsplash', id: 'lis10aPHkEI', autor: "Šárka Vajcová" },
  30: { fonte: 'unsplash', id: 'LNnmSumlwO4', autor: "Jakub Żerdzicki" },
  31: { fonte: 'unsplash', id: 'gI7NLBsb368', autor: "Behnam Norouzi" },
  32: { fonte: 'unsplash', id: 'QfQW294I8sQ', autor: "Cht Gsml" },
  33: { fonte: 'unsplash', id: 'sj-wTHJs9qU', autor: "Christina Rumpf" },
  34: { fonte: 'unsplash', id: '0eVhtxeZAR0', autor: "Centre for Ageing Better" },
  35: { fonte: 'unsplash', id: 'iuiS5w9nDIg', autor: "Greg Rosenke" },
  36: { fonte: 'unsplash', id: 'FnA5pAzqhMM', autor: "Towfiqu barbhuiya" },
  37: { fonte: 'unsplash', id: 'MBVBzp8WH4E', autor: "Samsung Memory US" },
  38: { fonte: 'unsplash', id: '43ak6tfF4Ss', autor: "dlxmedia.hu" },
  39: { fonte: 'unsplash', id: 'H6ak5z1tiyg', autor: "Daniil Komov" },
  40: { fonte: 'unsplash', id: 'srrvlsaB2P4', autor: "Unsplash" },
  41: { fonte: 'unsplash', id: '0lrpNScIBp4', autor: "Unsplash" },
  42: { fonte: 'unsplash', id: 'jEpZNyFSQwQ', autor: "Vitaly Gariev" },
  43: { fonte: 'unsplash', id: 'GfM6AG6QSfo', autor: "Aleksandra Dementeva" },
  44: { fonte: 'unsplash', id: '9TF9pMrCFMo', autor: "Unsplash" }
};

const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9' };

async function baixarImagem(url) {
  const resp = await fetch(url, { redirect: 'follow', headers: UA });
  if (!resp.ok) throw new Error('imagem HTTP ' + resp.status);
  const tipo = resp.headers.get('content-type') || '';
  if (!tipo.startsWith('image/')) throw new Error('resposta não é imagem (' + tipo + ')');
  const buf = Buffer.from(await resp.arrayBuffer());
  if (buf.length < 20 * 1024) throw new Error('arquivo muito pequeno');
  return buf;
}

async function urlDaPagina(pagina, padrao) {
  const resp = await fetch(pagina, { redirect: 'follow', headers: UA });
  if (!resp.ok) throw new Error('página HTTP ' + resp.status);
  const html = await resp.text();
  const m = html.match(padrao);
  if (!m) throw new Error('imagem não encontrada na página');
  return m[0].replace(/&amp;/g, '&');
}

const UA_WIKI = { 'User-Agent': 'LineRedeBlog/1.0 (blog editorial; contato via site) node-fetch' };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function baixarComTentativas(url, headers, tentativas = 4) {
  let ultimo;
  for (let t = 1; t <= tentativas; t++) {
    const resp = await fetch(url, { redirect: 'follow', headers });
    if (resp.status === 429 || resp.status >= 500) { ultimo = new Error('HTTP ' + resp.status); await esperar(4000 * t); continue; }
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const tipo = resp.headers.get('content-type') || '';
    if (!tipo.startsWith('image/')) throw new Error('resposta não é imagem (' + tipo + ')');
    const buf = Buffer.from(await resp.arrayBuffer());
    if (buf.length < 20 * 1024) throw new Error('arquivo muito pequeno');
    return buf;
  }
  throw ultimo || new Error('falha desconhecida');
}

async function baixar(foto) {
  if (foto.fonte === 'commons') {
    return baixarComTentativas(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(foto.id)}?width=1600`, UA_WIKI);
  }
  if (foto.fonte === 'pexels') {
    const chave = process.env.PEXELS_API_KEY;
    if (!chave) throw new Error('defina PEXELS_API_KEY no .env (grátis em pexels.com/api)');
    const r = await fetch(`https://api.pexels.com/v1/photos/${foto.id}`, { headers: { Authorization: chave } });
    if (!r.ok) throw new Error('Pexels API HTTP ' + r.status);
    const j = await r.json();
    return baixarComTentativas(j.src.large2x || j.src.large, {});
  }
  const chave = process.env.UNSPLASH_ACCESS_KEY;
  if (!chave) throw new Error('chave do Unsplash não encontrada. Preencha UNSPLASH_ACCESS_KEY em .env ou em chaves-fotos.json (pasta: ' + __dirname + ')');
  const r = await fetch(`https://api.unsplash.com/photos/${foto.id}`, { headers: { Authorization: `Client-ID ${chave}`, 'Accept-Version': 'v1' } });
  if (r.status === 403 || r.status === 429) { const e = new Error('limite da API do Unsplash atingido (50/hora). Rode de novo daqui a 1 hora'); e.limite = true; throw e; }
  if (!r.ok) throw new Error('Unsplash API HTTP ' + r.status);
  const j = await r.json();
  const buf = await baixarComTentativas(j.urls.regular, {});
  if (j.links && j.links.download_location) fetch(j.links.download_location, { headers: { Authorization: `Client-ID ${chave}` } }).catch(() => {});
  return buf;
}

async function executar() {
  fs.mkdirSync(IMG_DIR, { recursive: true });
  let creditos = {};
  try { creditos = JSON.parse(fs.readFileSync(CREDITOS, 'utf8')); } catch (_) {}
  let ok = 0, falhas = 0;

  for (const [artigo, foto] of Object.entries(FOTOS)) {
    if (foto.opcional && !process.argv.includes('--originais')) continue;
    const destino = path.join(IMG_DIR, foto.arquivo || `capa-${artigo}.jpg`);
    if (creditos[artigo] && fs.existsSync(destino) && process.env.FORCE_FOTOS !== '1') { ok++; continue; }
    try {
      const buf = await baixar(foto);
      fs.writeFileSync(destino, buf);
      creditos[artigo] = {
        autor: foto.autor,
        fonte: foto.fonte === 'pexels' ? 'Pexels' : foto.fonte === 'commons' ? 'Wikimedia Commons' + (foto.licenca ? ' (' + foto.licenca + ')' : '') : 'Unsplash',
        url: foto.fonte === 'pexels' ? `https://www.pexels.com/photo/${foto.id}/` : foto.fonte === 'commons' ? `https://commons.wikimedia.org/wiki/File:${foto.id}` : `https://unsplash.com/photos/${foto.id}`
      };
      ok++;
      console.log(`  ✔ capa-${artigo}.jpg  (${foto.autor})`);
    } catch (e) {
      falhas++;
      console.log(`  ✘ capa-${artigo}.jpg  mantida a capa atual (${e.message})`);
      if (e.limite) { console.log('  Parando: tente novamente mais tarde.'); break; }
    }
    await esperar(foto.fonte === 'commons' ? 3000 : 600);
  }

  fs.writeFileSync(CREDITOS, JSON.stringify(creditos, null, 2));
  console.log(`\n${ok} foto(s) baixada(s), ${falhas} falha(s). Créditos salvos em views/creditos-fotos.json`);
  if (falhas) console.log('Se houve falhas, baixe manualmente em https://unsplash.com/photos/<id> e salve como capa-<n>.jpg em views/img/blog/.');
}

module.exports = { executar };
if (require.main === module) executar();
