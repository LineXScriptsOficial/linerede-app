// Configuração central lida do .env (valores padrão seguros)
const lista = (v) => String(v || '').split(',').map((x) => x.trim().replace(/\/+$/, '')).filter(Boolean);

const cfg = {
  get siteMode() { return String(process.env.SITE_MODE || 'full').toLowerCase() === 'blog' ? 'blog' : 'full'; },
  get network() {
    const n = String(process.env.MONETIZATION_NETWORK || 'none').toLowerCase();
    return ['adsense', 'adsterra', 'hybrid', 'none'].includes(n) ? n : 'none';
  },
  get adsenseClient() { return String(process.env.ADSENSE_CLIENT_ID || '').trim(); },
  get adsterraScriptUrl() { return String(process.env.ADSTERRA_SCRIPT_URL || process.env.ADSTERRA_HEAD_SCRIPT_URL || '').trim(); },
  get blogDomains() { return lista(process.env.BLOG_DOMAINS); },
  get secret() { return process.env.SAFELINK_SECRET_KEY || process.env.JWT_SECRET || 'troque-esta-chave'; },
  get minStepSeconds() { return 12; },
  get maxPaidPerIp24h() { return Math.max(1, parseInt(process.env.MAX_PAID_PER_IP_24H || '2', 10)); },
  get requireReferer() { return String(process.env.REQUIRE_REFERER || 'false').toLowerCase() === 'true'; },
  get safeCountries() { return lista(process.env.ADSENSE_SAFE_COUNTRIES || 'BR,PT,US,CA,GB,DE,FR,ES,IT').map((c) => c.toUpperCase()); },
  get useBlogArticlesAsSteps() { return String(process.env.USE_BLOG_ARTICLES_AS_STEPS || 'true').toLowerCase() === 'true'; },
  get adPreview() { return String(process.env.AD_PREVIEW_MODE || 'false').toLowerCase() === 'true'; },
  // Base do blog que hospeda os artigos-etapa: BLOG_BASE_URL > um dos BLOG_DOMAINS > domínio atual
  blogBaseUrl(req) {
    const norm = (v) => { let b = String(v || '').trim().replace(/\/+$/, ''); if (b && !/^https?:\/\//i.test(b)) b = 'https://' + b; return b; };
    const fixo = norm(process.env.BLOG_BASE_URL);
    if (fixo) return fixo;
    const lst = this.blogDomains.map(norm).filter(Boolean);
    if (lst.length) return lst[Math.floor(Math.random() * lst.length)];
    return this.baseUrl(req);
  },
  baseUrl(req) {
    if (process.env.DOMINIO && process.env.DOMINIO.trim()) return process.env.DOMINIO.replace(/\/+$/, '');
    return `${req.protocol}://${req.get('host')}`;
  }
};

module.exports = cfg;
