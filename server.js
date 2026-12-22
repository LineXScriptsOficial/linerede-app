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
const blogRoutes = require('./routes/blog');
const redirectRoutes = require('./routes/redirect');
const adminRoutes = require('./routes/admin');
const avisosRoutes = require('./routes/avisos');

const app = express();
const VIEWS = path.join(__dirname, 'views');

app.set('trust proxy', 1);
// Limite maior para aceitar a foto de perfil (já reduzida no navegador)
app.use(express.json({ limit: '400kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Páginas operacionais nunca entram em buscadores
const PRIVADAS = ['/login', '/cadastro', '/esqueci-senha', '/redefinir-senha', '/dashboard', '/painel-saques', '/r/', '/etapa/', '/auth', '/links', '/financeiro', '/avancar', '/imp', '/denunciar', '/admin', '/api/admin'];
app.use((req, res, next) => {
  const p = req.path.toLowerCase();
  if (PRIVADAS.some((x) => p === x || p.startsWith(x.endsWith('/') ? x : x + '/') || p.startsWith(x + '.'))) {
    res.set('X-Robots-Tag', 'noindex, nofollow');
  }
  next();
});

// Neste projeto (encurtador) o /blog só serve de página de etapa: nunca indexar (o blog público é outro projeto)
app.use('/blog', (req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });

// Visitante dentro de um link não acessa painel, login, home nem blog: só segue as etapas
app.use((req, res, next) => {
  const logId = req.cookies && req.cookies.wl_em_link;
  if (!logId || !/^\d+$/.test(logId)) return next();
  const p = req.path.toLowerCase();
  const api = p.startsWith('/auth') || p.startsWith('/links') || p.startsWith('/financeiro');
  const paginas = ['/login', '/cadastro', '/esqueci-senha', '/redefinir-senha', '/dashboard', '/sobre', '/contato', '/privacidade', '/termos', '/painel-saques'];
  const bloqueada = p === '/' || p.endsWith('.html') || p.startsWith('/blog') || paginas.includes(p) || api;
  if (!bloqueada) return next();
  if (req.method === 'GET' && !api) return res.redirect('/etapa/' + logId);
  return res.status(403).json({ erro: 'Conclua as etapas do link para continuar.' });
});

// ---------- Páginas estáticas com layout e meta tags controlados ----------
function lerPagina(arquivo) {
  return fs.readFileSync(path.join(VIEWS, arquivo), 'utf8');
}

function paginaInstitucional(arquivo, ativo) {
  return (req, res) => {
    const variante = path.join('blog', arquivo);
    let html = lerPagina(cfg.siteMode === 'blog' && fs.existsSync(path.join(VIEWS, variante)) ? variante : arquivo);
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
['login', 'cadastro', 'dashboard', 'esqueci-senha', 'redefinir-senha'].forEach((nome) => {
  app.get([`/${nome}`, `/${nome}.html`], paginaPrivada(`${nome}.html`));
});

// Raiz: portal de conteúdo (modo blog) ou landing do encurtador (modo full)
app.get('/', (req, res, next) => {
  if (cfg.siteMode === 'blog') return blogRoutes.renderPortal(req, res);
  return res.type('html').sendFile(path.join(VIEWS, 'index.html'));
});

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

// ---------- SEO dinâmico ----------
app.get('/robots.txt', (req, res) => {
  const base = cfg.baseUrl(req);
  res.type('text/plain').send(`User-agent: *
Allow: /
Allow: /sobre
Allow: /contato
Allow: /privacidade
Allow: /termos
Allow: /feed.xml
Disallow: /blog
Disallow: /dashboard
Disallow: /painel-saques
Disallow: /login
Disallow: /cadastro
Disallow: /api/
Disallow: /admin
Disallow: /auth/
Disallow: /links/
Disallow: /financeiro/
Disallow: /r/
Disallow: /etapa/

Sitemap: ${base}/sitemap.xml
`);
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const base = cfg.baseUrl(req);
    const [artigos] = await db.query('SELECT slug, id, publicado_em FROM artigos ORDER BY id DESC');
    const [cats] = await db.query('SELECT DISTINCT categoria FROM artigos');
    const url = (loc, prio, mod) => `  <url><loc>${loc}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}<priority>${prio}</priority></url>`;
    const dia = (d) => { try { return new Date(d).toISOString().slice(0, 10); } catch (_) { return ''; } };
    const itens = [
      url(`${base}/`, '1.0'),
      url(`${base}/blog`, '0.9'),
      ...['sobre', 'contato', 'privacidade', 'termos'].map((p) => url(`${base}/${p}`, '0.5')),
      ...cats.map((c) => url(`${base}/blog?categoria=${encodeURIComponent(c.categoria)}`.replace(/&/g, '&amp;'), '0.7')),
      ...artigos.map((a) => url(`${base}/blog/${encodeURIComponent(a.slug || a.id)}`, '0.8', dia(a.publicado_em)))
    ];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${itens.join('\n')}\n</urlset>`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro ao gerar sitemap.');
  }
});

// Feed RSS dos artigos
app.get('/feed.xml', async (req, res) => {
  try {
    const base = cfg.baseUrl(req);
    const x = (s) => String(s || '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
    const [artigos] = await db.query('SELECT id, slug, titulo, resumo, categoria, publicado_em FROM artigos ORDER BY id DESC LIMIT 30');
    const itens = artigos.map((a) => `    <item>
      <title>${x(a.titulo)}</title>
      <link>${base}/blog/${encodeURIComponent(a.slug || a.id)}</link>
      <guid>${base}/blog/${encodeURIComponent(a.slug || a.id)}</guid>
      <category>${x(a.categoria)}</category>
      <pubDate>${new Date(a.publicado_em || Date.now()).toUTCString()}</pubDate>
      <description>${x(a.resumo)}</description>
    </item>`).join('\n');
    res.type('application/rss+xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>Revista Line Rede</title><link>${base}/</link>
  <description>Guias sobre finanças, saúde, tecnologia, produtividade e trabalho.</description><language>pt-br</language>
${itens}
</channel></rss>`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro ao gerar o feed.');
  }
});

// ads.txt do AdSense (gerado a partir do ADSENSE_CLIENT_ID)
app.get('/ads.txt', (req, res) => {
  const id = cfg.adsenseClient.replace(/^ca-/, '');
  if (!id) return res.status(404).type('text/plain').send('');
  res.type('text/plain').send(`google.com, ${id}, DIRECT, f08c47fec0942fa0\n`);
});

app.use('/', adminRoutes);

app.use(express.static(VIEWS, { index: false }));

app.use('/auth', authRoutes);
app.use('/links', linksRoutes);
app.use('/avisos', avisosRoutes);
app.use('/financeiro', financeiroRoutes);
app.use('/blog', blogRoutes);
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
    app.listen(PORT, () => console.log(`Line Rede rodando na porta ${PORT} (modo: ${cfg.siteMode}, rede: ${cfg.network})`));
    if (process.env.FOTOS_AUTO !== '0') {
      const rodarFotos = () => require('./fotos').executar().catch((e) => console.error('Fotos:', e.message));
      setTimeout(rodarFotos, 3000);
      setInterval(rodarFotos, 65 * 60 * 1000);
    }
  })
  .catch((err) => {
    console.error('Erro ao inicializar banco MySQL:', err);
    process.exit(1);
  });
