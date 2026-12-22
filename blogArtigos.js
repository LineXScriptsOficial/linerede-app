// Artigos do Soares Blog usados como etapas.
// O blog é um site separado: os artigos dele não ficam mais no MySQL deste projeto,
// então a lista é lida do próprio blog (BLOG_BASE_URL/api/public/artigos) e guardada por 10 minutos.
const cfg = require('./config');

const VALIDADE_MS = 10 * 60 * 1000;
let cache = { base: '', artigos: [], em: 0 };

function norm(v) {
  let b = String(v || '').trim().replace(/\/+$/, '');
  if (b && !/^https?:\/\//i.test(b)) b = 'https://' + b;
  return b;
}

// Endereço do blog externo, ou '' quando o blog é este mesmo projeto (comportamento antigo, via MySQL)
function baseExterna() {
  const blog = norm(process.env.BLOG_BASE_URL);
  if (!blog) return '';
  const proprio = norm(process.env.DOMINIO);
  try {
    if (proprio && new URL(blog).origin === new URL(proprio).origin) return '';
  } catch (_) { return ''; }
  return blog;
}

async function listarSlugs() {
  const base = baseExterna();
  if (!base) return [];
  if (cache.base === base && cache.artigos.length && Date.now() - cache.em < VALIDADE_MS) return cache.artigos;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const r = await fetch(base + '/api/public/artigos', { headers: { accept: 'application/json' }, signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    const artigos = (Array.isArray(d && d.artigos) ? d.artigos : [])
      .map((a) => ({
        slug: String((a && a.slug) || '').trim(),
        categoria: String((a && a.categoria) || '').trim(),
      }))
      .filter((a) => /^[a-z0-9][a-z0-9-]{0,199}$/i.test(a.slug) && a.categoria);
    if (!artigos.length) throw new Error('lista vazia');
    cache = { base, artigos, em: Date.now() };
    return artigos;
  } catch (err) {
    console.error('[soares-blog] Não foi possível ler os artigos de ' + base + ': ' + err.message);
    // Blog fora do ar por um momento: segue com a última lista conhecida
    return cache.base === base ? cache.artigos : [];
  }
}

function categoriaDeSlug(slug) {
  return cache.artigos.find((a) => a.slug === String(slug || ''))?.categoria || '';
}

// Sortear categoria e artigo sem repetir slugs no fluxo assinado.
async function sortearArtigo(usados = [], categoriaEvitar = '', restantes = 1) {
  const artigos = await listarSlugs();
  const jaUsados = new Set((Array.isArray(usados) ? usados : []).map(String));
  const disponiveis = artigos.filter((a) => !jaUsados.has(a.slug));
  if (!disponiveis.length) return null;
  const porCategoria = new Map();
  for (const artigo of disponiveis) {
    const lista = porCategoria.get(artigo.categoria) || [];
    lista.push(artigo);
    porCategoria.set(artigo.categoria, lista);
  }
  let categorias = [...porCategoria.entries()]
    .filter(([, lista]) => lista.length >= Math.max(1, Number(restantes) || 1))
    .map(([categoria]) => categoria);
  if (!categorias.length) categorias = [...porCategoria.keys()];
  const semRepetir = categorias.filter((categoria) => categoria !== categoriaEvitar);
  if (semRepetir.length) categorias = semRepetir;
  const categoria = categorias[Math.floor(Math.random() * categorias.length)];
  const lista = porCategoria.get(categoria) || [];
  return lista[Math.floor(Math.random() * lista.length)] || null;
}

module.exports = { baseExterna, listarSlugs, sortearArtigo, categoriaDeSlug };
