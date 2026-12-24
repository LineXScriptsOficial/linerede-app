// Configuração central lida do .env
const cfg = {
  get secret() { return process.env.SAFELINK_SECRET_KEY || process.env.JWT_SECRET; },
  get minStepSeconds() { return Math.max(5, parseInt(process.env.MIN_STEP_SECONDS || '12', 10)); },
  get maxPaidPerIp24h() { return Math.max(1, parseInt(process.env.MAX_PAID_PER_IP_24H || '2', 10)); },
  get requireReferer() { return String(process.env.REQUIRE_REFERER || 'false').toLowerCase() === 'true'; },
  baseUrl(req) {
    if (process.env.DOMINIO && process.env.DOMINIO.trim()) return process.env.DOMINIO.replace(/\/+$/, '');
    return `${req.protocol}://${req.get('host')}`;
  }
};

module.exports = cfg;
