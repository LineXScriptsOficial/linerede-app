const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: process.env.ENV_FILE || path.join(__dirname, '.env') });

const cfg = require('./config');
const layout = require('./layout');
const db = require('./db');
const inicializarBanco = require('./initDb');
const authRoutes = require('./routes/auth');
const linksRoutes = require('./routes/links');
const financeiroRoutes = require('./routes/financeiro');
const redirectRoutes = require('./routes/redirect');
const adminRoutes = require('./routes/admin');
const avisosRoutes = require('./routes/avisos');
const contaRoutes = require('./routes/conta');
const cfgSite = require('./configuracoes');

const app = express();
const VIEWS = path.join(__dirname, 'views');

app.set('trust proxy', 1);
app.disable('x-powered-by');
// Um pedido malformado não pode derrubar o servidor inteiro
process.on('unhandledRejection', (err) => console.error('Erro não tratado:', err));

// Chaves fracas ou ausentes deixam sessões e etapas falsificáveis: avisa logo na inicialização
(function conferirChaves() {
  const fracas = ['', 'troque-esta-chave', 'secret', 'segredo', 'changeme', '123456'];
  const jwtSecret = String(process.env.JWT_SECRET || '');
  if (!jwtSecret) {
    console.error('ERRO: JWT_SECRET não está definido no .env. O login não funciona sem ele.');
    process.exit(1);
  }
  if (fracas.includes(jwtSecret.toLowerCase()) || jwtSecret.length < 32) {
    console.warn('AVISO DE SEGURANÇA: JWT_SECRET é curto ou previsível. Use 40 ou mais caracteres aleatórios.');
  }
  if (!process.env.SAFELINK_SECRET_KEY) {
    console.warn('AVISO DE SEGURANÇA: SAFELINK_SECRET_KEY não definido; as etapas estão usando o JWT_SECRET como chave.');
  }
})();

// Cabeçalhos de segurança em todas as respostas
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  res.set('Content-Security-Policy', "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'");
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  if (process.env.NODE_ENV === 'production') {
    res.set('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  }
  next();
});
// URLs sem .html: /dashboard.html vira /dashboard
app.use((req, res, next) => {
  if ((req.method !== 'GET' && req.method !== 'HEAD') || !/\.html$/i.test(req.path)) return next();
  const limpo = req.path.slice(0, -5).replace(/\/index$/i, '/').replace(/^[\/\\]+/, '/') || '/';
  res.redirect(301, limpo + req.originalUrl.slice(req.path.length));
});
// Limite maior para aceitar a foto de perfil (já reduzida no navegador)
app.use(express.json({ limit: '400kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
// Os formulários só enviam textos, números e sim/não nos campos de conta e links
app.use(['/auth', '/links', '/financeiro', '/contato'], (req, res, next) => {
  const ruim = Object.values(req.body || {}).some((v) => v !== null && typeof v === 'object');
  if (ruim) return res.status(400).json({ erro: 'Dados inválidos.' });
  next();
});

// ---------- Configurações do painel admin e modo manutenção ----------
// As configurações ficam no banco; o cache é renovado no máximo a cada 8 segundos.
app.use(async (req, res, next) => {
  try { await cfgSite.atualizar(); } catch (_) { /* segue com o último valor conhecido */ }
  next();
});

function escaparHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function paginaManutencao() {
  const previsao = cfgSite.texto('manutencao_previsao');
  return `<!DOCTYPE html>
<html lang="pt-br">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>Em manutenção - Line Rede</title>
  <link rel="icon" href="/favicon.png" type="image/png">
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <div class="container" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 20px;">
    <img src="/img/logo.png" alt="Line Rede" style="width:72px;height:72px;object-fit:contain;margin-bottom:22px;">
    <h1 style="font-size:1.9rem;font-weight:800;margin-bottom:12px;">Estamos em manutenção</h1>
    <p class="text-muted" style="max-width:460px;margin-bottom:14px;">${escaparHtml(cfgSite.texto('manutencao_mensagem'))}</p>
    ${previsao ? `<p style="font-size:.92rem;margin-bottom:22px;">Previsão de retorno: <strong>${escaparHtml(previsao)}</strong></p>` : ''}
    <button class="btn btn-primary" onclick="location.reload()">Tentar de novo</button>
  </div>
</body>
</html>`;
}

// Durante a manutenção continuam no ar: arquivos de aparência, login (para o admin entrar), painel admin,
// os links curtos e as etapas (esses têm uma trava própria no painel admin)
const LIVRES_NA_MANUTENCAO = ['/css/', '/img/', '/js/', '/favicon.png', '/robots.txt', '/login', '/login.html', '/auth/login', '/auth/logout', '/admin', '/api/admin', '/r/', '/api/step', '/safelink.js'];
async function ehAdminLogado(req) {
  try {
    const dados = require('jsonwebtoken').verify(req.cookies.token || '', process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const [r] = await db.query('SELECT email, is_admin, status FROM usuarios WHERE id = ?', [dados.id]);
    if (!r.length || r[0].status === 'bloqueado') return false;
    const adm = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    return Number(r[0].is_admin) === 1 || (!!adm && String(r[0].email).toLowerCase() === adm);
  } catch (_) { return false; }
}
app.use(async (req, res, next) => {
  if (!cfgSite.ligado('manutencao')) return next();
  const p = req.path.toLowerCase();
  if (LIVRES_NA_MANUTENCAO.some((x) => p === x || p.startsWith(x.endsWith('/') ? x : x + '/'))) return next();
  if (await ehAdminLogado(req)) return next();
  res.set('Cache-Control', 'no-store');
  res.set('Retry-After', '600');
  res.set('X-Manutencao', '1');
  const querHtml = req.method === 'GET' && String(req.headers.accept || '').includes('text/html');
  if (querHtml) return res.status(503).type('html').send(paginaManutencao());
  res.status(503).json({ erro: 'Site em manutenção. ' + cfgSite.texto('manutencao_mensagem'), manutencao: true });
});

// Páginas operacionais nunca entram em buscadores
const PRIVADAS = ['/login', '/cadastro', '/esqueci-senha', '/redefinir-senha', '/dashboard', '/painel-saques', '/r/', '/auth', '/links', '/financeiro', '/conta', '/avisos', '/admin', '/api/admin'];
app.use((req, res, next) => {
  const p = req.path.toLowerCase();
  if (PRIVADAS.some((x) => p === x || p.startsWith(x.endsWith('/') ? x : x + '/') || p.startsWith(x + '.'))) {
    res.set('X-Robots-Tag', 'noindex, nofollow');
  }
  next();
});

// ---------- Páginas estáticas com layout e meta tags controlados ----------
function lerPagina(arquivo) {
  return fs.readFileSync(path.join(VIEWS, arquivo), 'utf8');
}

function paginaInstitucional(arquivo, ativo) {
  return (req, res) => {
    let html = lerPagina(arquivo);
    html = html.replace(/<header class="navbar">[\s\S]*?<\/header>/, layout.header(ativo));
    html = html.replace(/<footer class="footer">[\s\S]*?<\/footer>/, layout.footer());
    res.type('html').send(html);
  };
}

function paginaPrivada(arquivo) {
  return (req, res) => {
    let html = lerPagina(arquivo);
    html = html.replace('</title>', '</title>\n  <meta name="robots" content="noindex, nofollow">');
    res.type('html').send(html);
  };
}

const institucionais = { sobre: 'sobre', contato: 'contato', privacidade: 'privacidade', termos: 'termos' };
Object.entries(institucionais).forEach(([nome, ativo]) => {
  app.get([`/${nome}`, `/${nome}.html`], paginaInstitucional(`${nome}.html`, ativo));
});
// Quem já está conectado vai direto para o painel, sem digitar os dados de novo
app.get(['/login', '/login.html'], (req, res, next) => {
  try {
    const token = req.cookies && req.cookies.token;
    if (token && !req.query.senha) {
      require('jsonwebtoken').verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
      return res.redirect('/dashboard');
    }
  } catch (_) { res.clearCookie('token'); }
  next();
});
['login', 'cadastro', 'dashboard', 'esqueci-senha', 'redefinir-senha'].forEach((nome) => {
  app.get([`/${nome}`, `/${nome}.html`], paginaPrivada(`${nome}.html`));
});

app.get('/', (req, res) => res.type('html').sendFile(path.join(VIEWS, 'index.html')));

// ---------- Formulário de contato do blog ----------
const seguranca = require('./security');
app.post('/contato/enviar', async (req, res) => {
  try {
    const b = req.body || {};
    if (b.site) return res.json({ sucesso: true }); // honeypot: robôs preenchem este campo
    if (!seguranca.limitar('contato:' + (req.ip || ''), 5, 60 * 60 * 1000)) return res.status(429).json({ erro: 'Muitas mensagens em pouco tempo. Tente mais tarde.' });
    const nome = String(b.nome || '').trim().slice(0, 100);
    const email = String(b.email || '').trim().slice(0, 150);
    const assunto = String(b.assunto || 'Outro').trim().slice(0, 80);
    const mensagem = String(b.mensagem || '').trim().slice(0, 3000);
    if (nome.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || mensagem.length < 10) {
      return res.status(400).json({ erro: 'Preencha nome, um e-mail válido e uma mensagem com pelo menos 10 caracteres.' });
    }
    await db.query('INSERT INTO mensagens_contato (nome, email, assunto, mensagem, ip) VALUES (?, ?, ?, ?, ?)', [nome, email, assunto, mensagem, req.ip || '']);
    res.json({ sucesso: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao enviar a mensagem.' });
  }
});

// ---------- SEO ----------
app.get('/robots.txt', (req, res) => {
  const base = cfg.baseUrl(req);
  res.type('text/plain').send(`User-agent: *
Allow: /
Allow: /sobre
Allow: /contato
Allow: /privacidade
Allow: /termos
Disallow: /dashboard
Disallow: /painel-saques
Disallow: /login
Disallow: /cadastro
Disallow: /api/
Disallow: /admin
Disallow: /auth/
Disallow: /links/
Disallow: /financeiro/
Disallow: /conta/
Disallow: /r/

Sitemap: ${base}/sitemap.xml
`);
});

app.get('/sitemap.xml', (req, res) => {
  const base = cfg.baseUrl(req);
  const itens = ['', 'sobre', 'contato', 'privacidade', 'termos']
    .map((p) => `  <url><loc>${base}/${p}</loc><priority>${p ? '0.5' : '1.0'}</priority></url>`).join('\n');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${itens}\n</urlset>`);
});

app.use('/api/admin', seguranca.protegerOrigem);
app.use('/', adminRoutes);

app.use(express.static(VIEWS, { index: false, extensions: ['html'] }));

// Painel e dados da conta nunca ficam guardados no navegador ou em intermediários,
// e só aceitam alterações vindas do próprio site
const semCache = (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); };
app.use('/auth', semCache, seguranca.protegerOrigem, authRoutes);
app.use('/links', semCache, seguranca.protegerOrigem, linksRoutes);
app.use('/avisos', semCache, seguranca.protegerOrigem, avisosRoutes);
app.use('/financeiro', semCache, seguranca.protegerOrigem, financeiroRoutes);
app.use('/conta', semCache, seguranca.protegerOrigem, contaRoutes);
app.use('/', redirectRoutes);

app.use((req, res) => {
  res.status(404).send(`<!DOCTYPE html>
<html lang="pt-br">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>Página não encontrada - Line Rede</title>
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <div class="container" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 20px;">
    <h1 style="font-size:4.2rem;font-weight:800;margin-bottom:8px;" class="text-gradient">404</h1>
    <h2 style="font-size:1.4rem;margin-bottom:12px;">Página não encontrada</h2>
    <p class="text-muted" style="max-width:420px;margin-bottom:28px;">O endereço acessado não existe ou foi removido.</p>
    <a href="/" class="btn btn-primary">Voltar ao início</a>
  </div>
</body>
</html>`);
});

const PORT = process.env.PORT || 3000;

inicializarBanco()
  .then(() => {
    app.listen(PORT, () => console.log(`Line Rede rodando na porta ${PORT}`));
  })
  .catch((err) => {
    console.error('Erro ao inicializar banco MySQL:', err);
    process.exit(1);
  });
