const express = require('express');
const router = express.Router();
const db = require('../db');
const cfg = require('../config');
const ads = require('../ads');
const layout = require('../layout');
const fs = require('fs');
const path = require('path');

function caixaAutor(art) {
  let cfgAutores = {};
  try { cfgAutores = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'views', 'autores.json'), 'utf8')); } catch (_) { /* usa o padrão */ }
  const real = cfgAutores[art.autor] || cfgAutores[art.categoria];
  if (real && real.nome && real.nome !== 'Nome Real do Autor') {
    return `<aside class="author-box"><strong>${esc(real.nome)}</strong>${real.funcao ? ` <span>${esc(real.funcao)}</span>` : ''}<p>${esc(real.bio || '')}</p></aside>`;
  }
  return `<aside class="author-box"><strong>Redação Line Rede</strong><p>Textos produzidos pela equipe editorial da revista a partir de fontes públicas e oficiais. Conteúdos sobre saúde, dinheiro e trabalho são informativos e não substituem a orientação de um profissional. Encontrou algum erro? <a href="/contato">Avise a redação</a>.</p></aside>`;
}

function creditoFoto(id) {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'views', 'creditos-fotos.json'), 'utf8'));
    return j[String(id)] || null;
  } catch (_) { return null; }
}

const CATEGORIAS_PRINCIPAIS = ['Finanças', 'Saúde', 'Tecnologia', 'Produtividade', 'Trabalho'];
const POR_PAGINA = 9;

function esc(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function dataBR(d) {
  try { return new Date(d || Date.now()).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }); }
  catch (_) { return ''; }
}

function head({ titulo, descricao, canonical, extra = '', og = '' }) {
  return `<meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(titulo)}</title>
  <meta name="description" content="${esc(descricao)}">
  <link rel="canonical" href="${esc(canonical)}">
  ${og}
  <link rel="icon" href="/favicon.png" type="image/png">
  <link rel="alternate" type="application/rss+xml" title="Revista Line Rede" href="/feed.xml">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/style.css">
  <link rel="stylesheet" href="/css/blog.css">
  ${extra}`;
}

function card(a) {
  return `<a href="/blog/${esc(a.slug || String(a.id))}" class="blog-card">
    <div class="blog-thumb">
      <img src="${esc(a.imagem_url || '/img/blog/article-tecnologia.jpg')}" alt="${esc(a.titulo)}" loading="lazy">
      <span class="blog-cat">${esc(a.categoria)}</span>
    </div>
    <div class="blog-body">
      <h2>${esc(a.titulo)}</h2>
      <p>${esc(a.resumo || '')}</p>
      <div class="blog-meta"><span>Por ${esc(a.autor || 'Redação Line Rede')}</span><span>•</span><span>${Number(a.tempo_leitura || 4)} min de leitura</span></div>
    </div>
  </a>`;
}

// Vitrine do portal de conteúdo (usada em "/" no modo blog e em "/blog")
async function renderPortal(req, res) {
  try {
    const categoria = String(req.query.categoria || '').trim();
    const busca = String(req.query.q || '').trim().slice(0, 80);
    const pagina = Math.max(1, parseInt(req.query.page || '1', 10) || 1);

    const filtros = [];
    const params = [];
    if (categoria) { filtros.push('LOWER(categoria) = LOWER(?)'); params.push(categoria); }
    if (busca) { filtros.push('(titulo LIKE ? OR resumo LIKE ?)'); params.push(`%${busca}%`, `%${busca}%`); }
    const where = filtros.length ? ' WHERE ' + filtros.join(' AND ') : '';

    const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM artigos${where}`, params);
    const paginas = Math.max(1, Math.ceil(Number(total) / POR_PAGINA));
    const pg = Math.min(pagina, paginas);
    const [artigos] = await db.query(
      `SELECT id, slug, titulo, categoria, autor, tempo_leitura, imagem_url, resumo FROM artigos${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, POR_PAGINA, (pg - 1) * POR_PAGINA]
    );
    const [cats] = await db.query('SELECT DISTINCT categoria FROM artigos');
    const nomes = cats.map((c) => c.categoria);
    const ordenadas = CATEGORIAS_PRINCIPAIS.filter((c) => nomes.includes(c)).concat(nomes.filter((c) => !CATEGORIAS_PRINCIPAIS.includes(c)).sort());

    const destaque = '';

    const qs = (p) => {
      const q = new URLSearchParams();
      if (categoria) q.set('categoria', categoria);
      if (busca) q.set('q', busca);
      if (p > 1) q.set('page', String(p));
      const s = q.toString();
      return (req.baseUrl === '/blog' ? '/blog' : '/') + (s ? '?' + s : '');
    };
    let pag = '';
    if (paginas > 1) {
      pag = '<nav class="pagination" aria-label="Paginação">';
      if (pg > 1) pag += `<a href="${esc(qs(pg - 1))}">← Anterior</a>`;
      for (let p = 1; p <= paginas; p++) pag += p === pg ? `<span class="atual">${p}</span>` : `<a href="${esc(qs(p))}">${p}</a>`;
      if (pg < paginas) pag += `<a href="${esc(qs(pg + 1))}">Próxima →</a>`;
      pag += '</nav>';
    }

    const base = cfg.baseUrl(req);
    const titulo = categoria ? `${categoria}: artigos e guias - Revista Line Rede` : 'Revista Line Rede - Finanças, Saúde, Tecnologia, Produtividade e Trabalho';
    const descricao = 'Artigos completos e guias práticos sobre finanças pessoais, saúde, tecnologia, produtividade e carreira, publicados pela redação Line Rede.';
    const canonical = base + (categoria || busca || pg > 1 ? qs(pg) : '/');
    const robots = busca ? '<meta name="robots" content="noindex, follow">' : '';

    const lista = artigos.length
      ? `<h2 class="section-title">${categoria ? esc(categoria) : busca ? 'Resultados da busca' : 'Últimos artigos'}</h2><div class="blog-grid">${artigos.map(card).join('')}</div>`
      : '<div class="empty-box">Nenhum artigo encontrado.</div>';

    res.send(`<!DOCTYPE html>
<html lang="pt-br">
<head>
  ${head({ titulo, descricao, canonical, extra: robots + '\n  ' + ads.headScripts('blog', req), og: `<meta property="og:type" content="website"><meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(descricao)}">` })}
</head>
<body>
  ${layout.header('home')}
  <main class="container">
    <div class="blog-hero">
      <span class="section-tag">Portal de conteúdo</span>
      <h1>Informação clara para o seu dia a dia</h1>
      <p class="text-muted">Guias completos sobre dinheiro, saúde, tecnologia, produtividade e trabalho.</p>
    </div>

    <form class="search-form" method="get" action="${req.baseUrl === '/blog' ? '/blog' : '/'}" role="search">
      <input type="search" name="q" value="${esc(busca)}" placeholder="Buscar artigos" aria-label="Buscar artigos">
      ${categoria ? `<input type="hidden" name="categoria" value="${esc(categoria)}">` : ''}
      <button class="btn btn-primary" type="submit">Buscar</button>
    </form>

    <div class="cat-bar">
      <a class="cat-pill ${!categoria ? 'active' : ''}" href="${req.baseUrl === '/blog' ? '/blog' : '/'}">Todos</a>
      ${ordenadas.map((c) => `<a class="cat-pill ${c.toLowerCase() === categoria.toLowerCase() ? 'active' : ''}" href="${req.baseUrl === '/blog' ? '/blog' : '/'}?categoria=${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}
    </div>

    <div class="portal-layout">
      <div class="portal-main">
        ${destaque}
        ${ads.bloco('home', req)}
        ${lista}
        ${pag}
      </div>
      <aside class="portal-side" aria-label="Barra lateral">
        <div class="side-card" id="categorias">
          <h3>Categorias</h3>
          <ul class="side-cats">${ordenadas.map((c) => `<li><a href="${req.baseUrl === '/blog' ? '/blog' : '/'}?categoria=${encodeURIComponent(c)}">${esc(c)}</a></li>`).join('')}</ul>
        </div>
        <div class="side-ad">${ads.bloco('sidebar', req)}</div>
        <div class="side-card">
          <h3>Sobre a revista</h3>
          <p class="text-small text-muted">Guias gratuitos sobre dinheiro, saúde, tecnologia, produtividade e trabalho. <a href="/sobre" style="text-decoration:underline;">Conheça nossa linha editorial</a>.</p>
        </div>
      </aside>
    </div>
  </main>
  ${layout.footer()}
</body>
</html>`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro ao carregar o portal.');
  }
}

function slugify(t) {
  return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'secao';
}

// Cria âncoras nos <h2>, sumário (quando há 3+ seções) e encaixa o anúncio do meio do texto
function prepararCorpo(html, req) {
  const titulos = [];
  let corpo = html.replace(/<h2>(.*?)<\/h2>/g, (m, t) => {
    const id = slugify(t.replace(/<[^>]+>/g, ''));
    titulos.push({ id, t: t.replace(/<[^>]+>/g, '') });
    return `<h2 id="${id}">${t}</h2>`;
  });
  const partes = corpo.split(/(?=<h2 id=)/);
  if (partes.length > 4) {
    const meio = Math.ceil(partes.length / 2);
    partes[meio - 1] += ads.bloco('artigo_meio', req);
    corpo = partes.join('');
  } else {
    corpo += ads.bloco('artigo_meio', req);
  }
  const toc = titulos.length >= 3
    ? `<nav class="toc" aria-label="Neste artigo"><strong>Neste artigo</strong><ol>${titulos.map((t) => `<li><a href="#${t.id}">${esc(t.t)}</a></li>`).join('')}</ol></nav>`
    : '';
  return toc + corpo;
}

// Artigo: sempre uma página editorial normal, sem cronômetro, sem etapas e sem botões de avanço
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const [rows] = await db.query('SELECT * FROM artigos WHERE slug = ? OR id = ? LIMIT 1', [slug, Number(slug) || 0]);
    if (rows.length === 0) return res.redirect('/blog');
    const art = rows[0];

    const [rel] = await db.query(
      'SELECT id, slug, titulo, categoria, imagem_url FROM artigos WHERE id != ? AND categoria = ? ORDER BY id DESC LIMIT 3',
      [art.id, art.categoria]
    );
    const [rel2] = await db.query(
      'SELECT id, slug, titulo, categoria, imagem_url FROM artigos WHERE id != ? AND categoria != ? ORDER BY RAND() LIMIT 3',
      [art.id, art.categoria]
    );
    const relacionados = rel.concat(rel2).slice(0, 5);

    const base = cfg.baseUrl(req);
    const url = `${base}/blog/${art.slug || art.id}`;
    const imagem = `${base}${art.imagem_url || '/img/blog/article-tecnologia.jpg'}`;
    const publicado = art.publicado_em ? new Date(art.publicado_em).toISOString() : new Date().toISOString();

    const corpo = art.conteudo_html
      ? art.conteudo_html
      : [art.conteudo_parte1, art.conteudo_parte2, art.conteudo_parte3].filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('\n');
    const conteudo = prepararCorpo(corpo, req);

    const jsonld = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: art.titulo,
      description: art.resumo || '',
      image: [imagem],
      datePublished: publicado,
      dateModified: publicado,
      author: { '@type': 'Person', name: art.autor || 'Redação Line Rede' },
      publisher: { '@type': 'Organization', name: 'Line Rede', logo: { '@type': 'ImageObject', url: `${base}/img/logo.png` } },
      mainEntityOfPage: url
    };
    const migalhas = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: base + '/' },
        { '@type': 'ListItem', position: 2, name: art.categoria, item: `${base}/blog?categoria=${encodeURIComponent(art.categoria)}` },
        { '@type': 'ListItem', position: 3, name: art.titulo, item: url }
      ]
    };

    const relHtml = relacionados.map((r) => `
      <a href="/blog/${esc(r.slug || String(r.id))}" style="display:flex;gap:12px;align-items:center;padding:10px;border-radius:10px;background:rgba(255,255,255,0.025);border:1px solid var(--border);">
        <img src="${esc(r.imagem_url || '/img/blog/article-tecnologia.jpg')}" alt="${esc(r.titulo)}" loading="lazy" style="width:74px;height:52px;object-fit:cover;border-radius:7px;flex-shrink:0;">
        <div><span style="font-size:0.7rem;color:#a3a3a3;font-weight:700;text-transform:uppercase;">${esc(r.categoria)}</span>
        <div style="font-size:0.84rem;font-weight:600;line-height:1.3;">${esc(r.titulo)}</div></div>
      </a>`).join('');

    res.send(`<!DOCTYPE html>
<html lang="pt-br">
<head>
  ${head({
    titulo: `${art.titulo} - Revista Line Rede`,
    descricao: art.resumo || art.titulo,
    canonical: url,
    og: `<meta property="og:type" content="article"><meta property="og:title" content="${esc(art.titulo)}"><meta property="og:description" content="${esc(art.resumo || '')}"><meta property="og:image" content="${esc(imagem)}"><meta property="og:url" content="${esc(url)}">`,
    extra: `<meta name="robots" content="index, follow, max-image-preview:large">\n  <script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>\n  <script type="application/ld+json">${JSON.stringify(migalhas).replace(/</g, '\\u003c')}</script>\n  ${ads.headScripts('blog', req)}`
  })}
</head>
<body>
  ${layout.header('blog')}
  <main class="container article-layout">
    <article class="article-box">
      <div class="breadcrumb"><a href="/">Início</a> / <a href="/blog?categoria=${encodeURIComponent(art.categoria)}">${esc(art.categoria)}</a></div>
      <span class="badge badge-green">${esc(art.categoria)}</span>
      <h1>${esc(art.titulo)}</h1>
      <div class="text-small text-muted">Por <strong style="color:var(--text-primary);">${esc(art.autor || 'Redação Line Rede')}</strong> • ${dataBR(art.publicado_em)} • ${Number(art.tempo_leitura || 4)} min de leitura</div>
      <img class="article-cover" src="${esc(art.imagem_url || '/img/blog/article-tecnologia.jpg')}" alt="${esc(art.titulo)}" width="1200" height="675" fetchpriority="high">
      ${(() => { const c = creditoFoto(art.id); return c ? `<p class="text-small text-muted" style="margin:-14px 0 20px;">Foto: <a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.autor)}</a> / ${esc(c.fonte || 'Unsplash')}</p>` : ''; })()}
      ${ads.bloco('artigo_topo', req)}
      <div class="article-body">${conteudo}</div>
      ${ads.bloco('artigo_fim', req)}
      ${caixaAutor(art)}
    </article>
    <aside class="side-box">
      <h3 style="margin-bottom:14px;font-size:1rem;">Leia também</h3>
      <div style="display:flex;flex-direction:column;gap:12px;">${relHtml}</div>
    </aside>
  </main>
  ${layout.footer()}
  <script src="/safelink.js" defer></script>
</body>
</html>`);
  } catch (err) {
    console.error(err);
    res.redirect('/blog');
  }
});

router.get('/', renderPortal);

module.exports = router;
module.exports.renderPortal = renderPortal;
