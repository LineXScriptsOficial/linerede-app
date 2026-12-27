const sessoes = require('../sessao');

async function autenticar(req, res, next) {
  const token = req.cookies.token;
  const isApi = req.path.startsWith('/') && (
    req.headers.accept?.includes('application/json') ||
    req.baseUrl === '/links' ||
    req.originalUrl.startsWith('/auth/me')
  );

  if (!token) {
    return isApi
      ? res.status(401).json({ erro: 'Não autenticado.', redirect: '/login' })
      : res.redirect('/login');
  }

  try {
    const sessao = await sessoes.validar(token);
    if (!sessao) {
      res.clearCookie('token');
      return isApi
        ? res.status(401).json({ erro: 'Sessão expirada.', redirect: '/login' })
        : res.redirect('/login');
    }
    const u = sessao.usuario;
    if (u.status === 'bloqueado') {
      res.clearCookie('token');
      return isApi
        ? res.status(403).json({ erro: 'Conta bloqueada.' + (u.motivo_bloqueio ? ' Motivo: ' + u.motivo_bloqueio : '') + ' Entre em contato com o suporte.', redirect: '/login' })
        : res.redirect('/login');
    }
    req.usuario = sessao.dados;
    next();
  } catch (err) {
    console.error('Sessão:', err.message);
    return res.status(503).json({ erro: 'Não foi possível conferir sua sessão. Tente de novo.' });
  }
}

// Somente administrador (ADMIN_EMAIL ou is_admin = 1)
async function isAdmin(req, res, next) {
  const pagina = req.method === 'GET' && !req.originalUrl.startsWith('/api/');
  const negar = (codigo, msg) => (pagina && codigo === 401
    ? res.redirect('/login')
    : res.status(codigo === 401 ? 403 : codigo).json({ erro: msg }));
  const token = req.cookies && req.cookies.token;
  if (!token) return negar(401, 'Acesso restrito ao administrador.');
  try {
    const sessao = await sessoes.validar(token);
    if (!sessao) return negar(401, 'Acesso restrito ao administrador.');
    const u = sessao.usuario;
    const admEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const admin = Number(u.is_admin) === 1 || (admEmail && String(u.email).toLowerCase() === admEmail);
    if (!admin || u.status === 'bloqueado') return res.status(403).json({ erro: 'Acesso restrito ao administrador.' });
    req.usuario = { id: u.id, nome: u.nome, email: u.email };
    req.admin = true;
    next();
  } catch (_) {
    return negar(401, 'Acesso restrito ao administrador.');
  }
}

module.exports = autenticar;
module.exports.autenticar = autenticar;
module.exports.isAdmin = isAdmin;
