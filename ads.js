// Gerenciador de anúncios. Contextos:
//  - 'blog'  : artigos e conteúdo editorial público (único lugar onde o AdSense é permitido)
//  - 'step'  : páginas de etapa do encurtador (NUNCA recebem AdSense; só Adsterra se configurado)
const cfg = require('./config');

function pais(req) {
  if (!req) return '';
  return String(req.headers['cf-ipcountry'] || req.headers['x-vercel-ip-country'] || req.headers['x-country-code'] || '').toUpperCase();
}

// Decide qual rede usa em páginas de conteúdo editorial
function redeParaBlog(req) {
  const n = cfg.network;
  if (n === 'none') return 'none';
  if (n === 'adsense') return cfg.adsenseClient ? 'adsense' : 'none';
  if (n === 'adsterra') return temAdsterraConfigurado() ? 'adsterra' : 'none';
  if (n === 'hybrid') {
    const p = pais(req);
    const seguro = cfg.adsenseClient && p && cfg.safeCountries.includes(p);
    if (seguro) return 'adsense';
    return temAdsterraConfigurado() ? 'adsterra' : 'none';
  }
  return 'none';
}

// Nas etapas do encurtador o AdSense é proibido: usa apenas Adsterra quando configurado
function redeParaEtapa() {
  const n = cfg.network;
  if (n === 'adsterra' || n === 'hybrid') {
    return temAdsterraConfigurado() ? 'adsterra' : 'none';
  }
  return 'none';
}

function temAdsterraConfigurado() {
  if (cfg.adsterraScriptUrl) return true;
  if ([1, 2, 3, 4].some((n) => String(process.env['ADSTERRA_AD_' + n] || '').trim())) return true;
  if (process.env.ADSTERRA_BANNER_728X90_HTML || process.env.ADSTERRA_BANNER_300X250_HTML) return true;
  const chaves = ['HOME', 'SIDEBAR', 'ARTIGO_TOPO', 'ARTIGO_MEIO', 'ARTIGO_FIM'];
  return chaves.some((k) => String(process.env['ADSTERRA_BLOG_' + k] || '').trim());
}

function adsenseHead() {
  if (!cfg.adsenseClient) return '';
  return `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cfg.adsenseClient)}" crossorigin="anonymous"></script>`;
}

function adsenseBlock(n) {
  if (!cfg.adsenseClient) return '';
  const slot = String(process.env['ADSENSE_SLOT_' + n] || '').trim();
  if (!slot) return '';
  return `<ins class="adsbygoogle" style="display:block" data-ad-client="${cfg.adsenseClient}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>
<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>`;
}

function adsterraBlock(n) {
  const html = String(process.env['ADSTERRA_AD_' + n] || '').trim();
  if (html) return html;
  if (n === 1 && process.env.ADSTERRA_BANNER_728X90_HTML) return String(process.env.ADSTERRA_BANNER_728X90_HTML).trim();
  if (n !== 1 && process.env.ADSTERRA_BANNER_300X250_HTML) return String(process.env.ADSTERRA_BANNER_300X250_HTML).trim();
  return '';
}

// Páginas de conteúdo (artigos): scripts do <head>
// REGRA: pagead2.googlesyndication.com NUNCA em contexto 'step'
function headScripts(contexto, req) {
  if (contexto === 'blog') {
    const rede = redeParaBlog(req);
    if (rede === 'adsense') return adsenseHead();
    if (rede === 'adsterra' && cfg.adsterraScriptUrl) {
      return `<script async src="${String(cfg.adsterraScriptUrl).replace(/"/g, '')}"></script>`;
    }
    return '';
  }
  if (contexto === 'step') {
    // AdSense proibido nas etapas
    if (redeParaEtapa() === 'adsterra' && cfg.adsterraScriptUrl) {
      return `<script async src="${String(cfg.adsterraScriptUrl).replace(/"/g, '')}"></script>`;
    }
    return '';
  }
  return '';
}

// Bloco de anúncio n (1..4) para o contexto — retorna string vazia se não houver anúncio real
function slot(contexto, n, req) {
  if (contexto === 'blog') {
    const rede = redeParaBlog(req);
    if (rede === 'adsense') return adsenseBlock(n);
    if (rede === 'adsterra') return adsterraBlock(n);
    return '';
  }
  if (contexto === 'step') {
    if (redeParaEtapa() === 'adsterra') return adsterraBlock(n);
    return '';
  }
  return '';
}

// Em páginas de etapa, o anti-adblock só faz sentido se há anúncios Adsterra configurados
function etapaTemAnuncios() {
  return redeParaEtapa() === 'adsterra' && [1, 2, 3, 4].some((n) => Boolean(adsterraBlock(n)));
}

// ---------- Espaços reservados do blog ----------
// Posições: home, sidebar, artigo_topo, artigo_meio, artigo_fim
// SEM configuração: retorna string vazia (zero HTML, zero caixa, zero rótulo "Publicidade")
const POSICOES = ['home', 'sidebar', 'artigo_topo', 'artigo_meio', 'artigo_fim'];

function conteudoPosicao(pos, req) {
  const rede = redeParaBlog(req);
  const chave = pos.toUpperCase();
  if (rede === 'adsense') {
    const slotId = String(process.env['ADSENSE_SLOT_' + chave] || '').trim();
    if (!cfg.adsenseClient || !slotId) return '';
    return `<ins class="adsbygoogle" style="display:block" data-ad-client="${cfg.adsenseClient}" data-ad-slot="${slotId}" data-ad-format="auto" data-full-width-responsive="true"></ins>
<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>`;
  }
  if (rede === 'adsterra') return String(process.env['ADSTERRA_BLOG_' + chave] || '').trim();
  return '';
}

function bloco(pos, req) {
  if (!POSICOES.includes(pos)) return '';
  const interno = conteudoPosicao(pos, req);
  // Modo de teste visual (AD_PREVIEW_MODE=true): marcador pontilhado nos 3 pontos do artigo quando não há anúncio real
  if (!interno && cfg.adPreview && ['artigo_topo', 'artigo_meio', 'artigo_fim'].includes(pos)) {
    const nome = { artigo_topo: 'Topo do artigo', artigo_meio: 'Meio do artigo', artigo_fim: 'Fim do artigo' }[pos];
    return `<div class="ad-preview" data-posicao="${pos}" style="margin:28px auto;max-width:728px;min-height:90px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:2px dashed #888;border-radius:10px;background:rgba(255,255,255,.03);color:#a3a3a3;font:600 13px/1.4 system-ui,sans-serif;text-align:center;padding:14px;"><span>Espaço Reservado AdSense - 728x90 / In-Article</span><small style="font-weight:400;opacity:.7;">${nome}</small></div>`;
  }
  // Sem anúncio ativo: não renderiza NADA (evita espaços vazios na revisão do AdSense)
  if (!interno) return '';
  return `<div class="ad-container ad-blog ad-${pos}" data-posicao="${pos}"><span class="ad-label">Publicidade</span>${interno}</div>`;
}

// Wrapper seguro para páginas de etapa: só monta a caixa se houver HTML de anúncio
function caixaEtapa(html) {
  const body = String(html || '').trim();
  if (!body) return '';
  return `<div class="ad-box ad-step"><div class="ad-label">Publicidade</div><div class="ad-slot">${body}</div></div>`;
}

module.exports = {
  bloco,
  POSICOES,
  headScripts,
  slot,
  etapaTemAnuncios,
  redeParaBlog,
  redeParaEtapa,
  caixaEtapa,
  ad1: () => slot('step', 1),
  ad2: () => slot('step', 2),
  ad3: () => slot('step', 3),
  ad4: () => slot('step', 4)
};
