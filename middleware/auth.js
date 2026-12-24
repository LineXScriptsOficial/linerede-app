const jwt = require('jsonwebtoken');
const db = require('../db');

async function autenticar(req, res, next) {
  const token = req.cookies.token;
  const isApi = req.path.startsWith('/') && (
    req.headers.accept?.includes('application/json') ||
    req.baseUrl === '/links' ||
    req.originalUrl.startsWith('/auth/me')
  );

  if (!token) {
    return isApi
      ? res.status(401).json({ erro: 'Não autenticado.', redirect: '/login.html' })
      : res.redirect('/login.html');
  }

  try {
    const dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    try {
      const [r] = await db.query('SELECT status, motivo_bloqueio FROM usuarios WHERE id = ?', [dados.id]);
      if (r.length && r[0].status === 'bloqueado') {
        res.clearCookie('token');
        return isApi
          ? res.status(403).json({ erro: 'Conta bloqueada.' + (r[0].motivo_bloqueio ? ' Motivo: ' + r[0].motivo_bloqueio : '') + ' Entre em contato com o suporte.', redirect: '/login.html' })
          : res.redirect('/login.html');
      }
    } catch (_) { /* coluna ainda não migrada: segue */ }
    req.usuario = dados;
    next();
  } catch (err) {
    return isApi
      ? res.status(401).json({ erro: 'Sessão expirada.', redirect: '/login.html' })
      : res.redirect('/login.html');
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
    const dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const [r] = await db.query('SELECT id, nome, email, status, is_admin FROM usuarios WHERE id = ?', [dados.id]);
    if (!r.length) return negar(401, 'Acesso restrito ao administrador.');
    const u = r[0];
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
