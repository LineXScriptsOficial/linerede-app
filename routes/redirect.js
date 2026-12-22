const express = require('express');
const router = express.Router();
const db = require('../db');
const ads = require('../ads');
const seg = require('../security');
const cfg = require('../config');
const jwt = require('jsonwebtoken');
const blogArtigos = require('../blogArtigos');

function buildUrlEtapaExterna(dominios, logId, token, step, total, slugArtigo, tokenStep) {
  const raw = dominios[Math.floor(Math.random() * dominios.length)];
  let base = String(raw || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (!/^https?:\/\//i.test(base)) base = 'https://' + base;
  let originPath;
  try {
    const u = new URL(base);
    const temPath = u.pathname && u.pathname !== '/';
    originPath = temPath ? (u.origin + u.pathname.replace(/\/+$/, '')) : (u.origin + '/' + String(slugArtigo || 'artigo').replace(/^\/+/, ''));
  } catch (_) {
    originPath = base;
  }
  const stepToken = typeof tokenStep === 'string' ? tokenStep : '';
  const qs = new URLSearchParams({
    log: String(logId),
    k: String(token || ''),
    t: stepToken,
    step: String(step || 1),
    total: String(total || 1)
  });
  return `${originPath}?${qs.toString()}`;
}

function origemBlogExterno(req) {
  const origin = String(req.headers.origin || '');
  if (!origin) return null;
  const dominios = cfg.blogDomains.concat(process.env.BLOG_BASE_URL ? [process.env.BLOG_BASE_URL] : []);
  for (const d of dominios) {
    try {
      const base = /^https?:\/\//i.test(d) ? d : 'https://' + d;
      const o = new URL(base).origin;
      // Aceita o blog com e sem "www" (https://soaresblog.com e https://www.soaresblog.com)
      const alt = o.includes('://www.') ? o.replace('://www.', '://') : o.replace('://', '://www.');
      if (origin === o || origin === alt) return origin;
    } catch (_) { /* ignora */ }
  }
  return null;
}

// CORS só para blogs externos em BLOG_DOMAINS (safelink.js / avançar / imp)
router.use((req, res, next) => {
  const o = origemBlogExterno(req);
  if (o) {
    res.set('Access-Control-Allow-Origin', o);
    res.set('Access-Control-Allow-Credentials', 'true');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.set('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS' && o) return res.sendStatus(204);
  next();
});


function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
}

function ehBotOuPreview(userAgent) {
  const ua = String(userAgent || '').toLowerCase();
  if (!ua || ua.length < 10) return true;
  const assinaturas = [
    'bot', 'crawler', 'spider', 'curl', 'wget', 'python', 'headless',
    'phantom', 'selenium', 'puppeteer', 'facebookexternalhit',
    'whatsapp', 'telegrambot', 'discordbot', 'slurp', 'bingpreview'
  ];
  return assinaturas.some((s) => ua.includes(s));
}

function obterEcpmBase() {
  return parseFloat(process.env.ECPM_REAL || process.env.ECPM_BASE || '4.00');
}

router.get('/r/:slug', async (req, res) => {
  const { slug } = req.params;

  try {
    const [links] = await db.query('SELECT * FROM links WHERE slug = ? LIMIT 1', [slug]);
    if (links.length === 0 || links[0].ativo === 0 || Number(links[0].bloqueado) === 1) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="pt-br">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Link indisponível - Line Rede</title>
          <link rel="stylesheet" href="/css/style.css">
        </head>
        <body>
          <div class="container" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 20px;">
            <h1 style="font-size:3rem;margin-bottom:10px;" class="text-gradient">404</h1>
            <h2 style="margin-bottom:10px;">Link não encontrado ou pausado</h2>
            <p class="text-muted" style="max-width:420px;margin-bottom:24px;">Este link encurtado não existe, expirou ou foi desativado pelo criador.</p>
            <a href="/" class="btn btn-primary">Ir para a Line Rede</a>
          </div>
        </body>
        </html>
      `);
    }

    const link = links[0];
    const ua = String(req.headers['user-agent'] || '').slice(0, 250);
    const referer = String(req.headers['referer'] || req.headers['referrer'] || '').slice(0, 490);
    const ip = req.ip || req.connection?.remoteAddress || '';

    let valido = 1;
    let motivo = null;

    // Auto-clique: o dono logado do link não gera ganho
    try {
      const t = req.cookies && req.cookies.token;
      if (t) {
        const dados = jwt.verify(t, process.env.JWT_SECRET);
        if (dados && Number(dados.id) === Number(link.usuario_id)) { valido = 0; motivo = 'auto_clique'; }
      }
    } catch (_) { /* cookie inválido: ignora */ }

    if (valido === 1 && seg.cabecalhosSuspeitos(req)) { valido = 0; motivo = 'cabecalhos'; }
    if (valido === 1 && cfg.requireReferer && !referer) { valido = 0; motivo = 'sem_referer'; }
    if (valido === 1 && !seg.limitar('clk:' + ip, 40, 60 * 60 * 1000)) { valido = 0; motivo = 'excesso_ip'; }

    const fp = seg.fingerprint(req);
    if (valido === 1) {
      const [[porFp]] = await db.query(
        `SELECT COUNT(*) AS n FROM cliques_log
         WHERE link_id = ? AND fingerprint = ? AND valido = 1 AND criado_em >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
        [link.id, fp]
      );
      const [[porIp]] = await db.query(
        `SELECT COUNT(*) AS n FROM cliques_log
         WHERE link_id = ? AND ip = ? AND valido = 1 AND criado_em >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
        [link.id, ip]
      );
      if (Number(porFp.n) >= cfg.maxPaidPerIp24h || Number(porIp.n) >= cfg.maxPaidPerIp24h) { valido = 0; motivo = 'limite_24h'; }
    }

    const [log] = await db.query(
      'INSERT INTO cliques_log (link_id, ip, user_agent, referer, etapa_atual, concluido, valido, motivo_invalido, fingerprint) VALUES (?, ?, ?, ?, 1, 0, ?, ?, ?)',
      [link.id, ip, ua, referer, valido, motivo, fp]
    );

    await db.query('UPDATE links SET cliques = cliques + 1 WHERE id = ?', [link.id]);

    // Modo artigos reais como etapas: redireciona direto para /blog/:slug?k=TOKEN (sem /etapa/)
    if (cfg.useBlogArticlesAsSteps) {
      const urlArt = await urlArtigoEtapa(req, log.insertId, link.id, 1, link.etapas || 1, [], '');
      if (urlArt) {
        res.set('Cache-Control', 'no-store');
        return res.redirect(urlArt);
      }
      return res.status(503).send('Não há artigos suficientes para iniciar esta sequência. Tente novamente mais tarde.');
    }

    // Token assinado (HMAC + expiração + hash do IP)
    const token = seg.gerarTokenSessao(log.insertId, ip);
    const dominios = cfg.blogDomains;
    // Modo URL amigável: blogs externos em BLOG_DOMAINS recebem o visitante com params assinados (sem /etapa/ na URL)
    if (dominios.length) {
      let slugArt = 'artigo';
      try {
        const [arts] = await db.query('SELECT slug FROM artigos ORDER BY RAND() LIMIT 1');
        if (arts.length) slugArt = arts[0].slug || slugArt;
      } catch (_) { /* sem artigos ainda */ }
      const stepTok = seg.gerarToken(log.insertId, 1);
      const urlExt = buildUrlEtapaExterna(dominios, log.insertId, token, 1, link.etapas || 1, slugArt, stepTok);
      if (urlExt) return res.redirect(urlExt);
    }
    return res.redirect(`/etapa/${log.insertId}?k=${encodeURIComponent(token)}`);

  } catch (err) {
    console.error(err);
    res.status(500).send('Erro no servidor.');
  }
});

// ---------- Modo "artigos reais como etapas" (USE_BLOG_ARTICLES_AS_STEPS=true) ----------
async function urlArtigoEtapa(req, logId, linkId, etapa, total, usados = [], categoriaEvitar = '') {
  // Soares Blog (site separado): sorteia entre os artigos publicados lá
  const blogExterno = blogArtigos.baseExterna();
  if (blogExterno) {
    const artigo = await blogArtigos.sortearArtigo(usados, categoriaEvitar, total - etapa + 1);
    if (!artigo) return '';
    const usadosAtuais = [...new Set([...(Array.isArray(usados) ? usados : []), artigo.slug])];
    const kExt = seg.gerarTokenPasso(logId, linkId, etapa, total, artigo.slug, usadosAtuais);
    return `${blogExterno}/blog/${encodeURIComponent(artigo.slug)}?k=${encodeURIComponent(kExt)}`;
  }
  let arts = [];
  try {
    const [r] = await db.query('SELECT slug, id, categoria FROM artigos');
    arts = r;
  } catch (_) { /* sem tabela/artigos */ }
  const usadosSet = new Set((Array.isArray(usados) ? usados : []).map(String));
  const disponiveis = arts.filter((a) => !usadosSet.has(String(a.slug || a.id)));
  if (!disponiveis.length) return '';
  const porCategoria = new Map();
  for (const artigo of disponiveis) {
    const categoria = String(artigo.categoria || '');
    const lista = porCategoria.get(categoria) || [];
    lista.push(artigo);
    porCategoria.set(categoria, lista);
  }
  let categorias = [...porCategoria.entries()]
    .filter(([, lista]) => lista.length >= Math.max(1, total - etapa + 1))
    .map(([categoria]) => categoria);
  if (!categorias.length) categorias = [...porCategoria.keys()];
  const semRepetir = categorias.filter((categoria) => categoria !== categoriaEvitar);
  if (semRepetir.length) categorias = semRepetir;
  const categoria = categorias[Math.floor(Math.random() * categorias.length)];
  const lista = porCategoria.get(categoria) || [];
  const art = lista[Math.floor(Math.random() * lista.length)];
  const slug = String(art.slug || art.id);
  const usadosAtuais = [...new Set([...(Array.isArray(usados) ? usados : []), slug])];
  const k = seg.gerarTokenPasso(logId, linkId, etapa, total, slug, usadosAtuais);
  return `${cfg.blogBaseUrl(req)}/blog/${encodeURIComponent(slug)}?k=${encodeURIComponent(k)}`;
}

async function carregarPasso(k) {
  const p = seg.lerTokenPasso(k);
  if (!p) return { erro: 'Link expirado ou inválido. Clique no link original novamente.', status: 403 };
  const [rows] = await db.query(
    `SELECT cl.id, cl.link_id, cl.etapa_atual, cl.concluido, cl.valido, cl.ganho_gerado, cl.etapa_servida_em,
            TIMESTAMPDIFF(SECOND, cl.etapa_servida_em, NOW()) AS decorrido,
            l.etapas, l.url_destino, l.usuario_id
       FROM cliques_log cl JOIN links l ON l.id = cl.link_id WHERE cl.id = ?`, [p.c]);
  if (!rows.length || Number(rows[0].link_id) !== Number(p.l)) return { erro: 'Sessão inválida.', status: 403 };
  const s = rows[0];
  if (Number(s.concluido) === 1) return { erro: 'Este link já foi concluído.', status: 409 };
  if (Number(s.etapa_atual) !== Number(p.s)) return { erro: 'Etapa já utilizada. Clique no link original novamente.', status: 409 };
  return { p, s };
}

// Inicia o cronômetro da etapa no servidor (só na primeira abertura da etapa)
router.post('/api/step/info', async (req, res) => {
  try {
    if (!seg.limitar('stpi:' + (req.ip || ''), 60, 60 * 1000)) return res.status(429).json({ erro: 'Muitas requisições.' });
    const r = await carregarPasso(req.body && req.body.k);
    if (r.erro) return res.status(r.status).json({ sucesso: false, erro: r.erro });
    await db.query('UPDATE cliques_log SET etapa_servida_em = NOW() WHERE id = ? AND etapa_servida_em IS NULL', [r.s.id]);
    res.set('Cache-Control', 'no-store');
    res.json({ sucesso: true, step: r.p.s, total: Math.min(Number(r.p.n), Number(r.s.etapas)), min: seg.MIN_SEGUNDOS() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ sucesso: false, erro: 'Erro no servidor.' });
  }
});

// Valida o tempo no servidor e avança: próximo artigo sorteado ou destino final (credita o saldo)
router.post('/api/step/verify', async (req, res) => {
  try {
    if (!seg.limitar('stpv:' + (req.ip || ''), 30, 60 * 1000)) return res.status(429).json({ erro: 'Muitas requisições.' });
    const r = await carregarPasso(req.body && req.body.k);
    if (r.erro) return res.status(r.status).json({ sucesso: false, erro: r.erro });
    const { p, s } = r;
    if (p.a && String(req.body && req.body.slug || '') !== p.a) {
      return res.status(403).json({ sucesso: false, erro: 'Artigo da etapa inválido.' });
    }

    if (s.decorrido === null) return res.status(409).json({ sucesso: false, erro: 'Recarregue a página para iniciar a contagem.' });
    if (Number(s.decorrido) < seg.MIN_SEGUNDOS() - 1) {
      await db.query('UPDATE cliques_log SET valido = 0, motivo_invalido = ? WHERE id = ?', ['bypass_tempo', s.id]);
      return res.status(429).json({ sucesso: false, erro: 'Aguarde o fim da contagem.' });
    }

    const total = Math.max(1, Number(s.etapas) || 1);
    const novaEtapa = Number(s.etapa_atual) + 1;
    let next = '';
    if (novaEtapa <= total) {
      const usados = Array.isArray(p.u) ? p.u : [String(req.body && req.body.slug || '')].filter(Boolean);
      const categoriaAtual = p.a ? blogArtigos.categoriaDeSlug(p.a) : '';
      next = await urlArtigoEtapa(req, s.id, s.link_id, novaEtapa, total, usados, categoriaAtual);
      if (!next) return res.status(503).json({ sucesso: false, erro: 'Não há artigos disponíveis para continuar esta sequência.' });
    }

    const [upd] = await db.query(
      'UPDATE cliques_log SET etapa_atual = etapa_atual + 1, imp_ok = 0, etapa_servida_em = NULL WHERE id = ? AND etapa_atual = ?',
      [s.id, s.etapa_atual]
    );
    if (upd.affectedRows === 0) return res.status(409).json({ sucesso: false, erro: 'Etapa já processada.' });

    if (novaEtapa > total) {
      let ganho = 0;
      if (Number(s.valido) === 1 && Number(s.ganho_gerado) === 0) {
        const fator = 1 + (total - 1) * 0.25;
        ganho = Number(((obterEcpmBase() * fator) / 1000).toFixed(4));
      }
      const [c] = await db.query('UPDATE cliques_log SET concluido = 1, ganho_gerado = ? WHERE id = ? AND concluido = 0', [ganho, s.id]);
      if (c.affectedRows > 0 && ganho > 0) {
        await db.query('UPDATE usuarios SET saldo = saldo + ? WHERE id = ?', [ganho, s.usuario_id]);
      }
      return res.json({ sucesso: true, destino: s.url_destino });
    }

    res.json({ sucesso: true, next, step: novaEtapa, total });
  } catch (err) {
    console.error(err);
    res.status(500).json({ sucesso: false, erro: 'Erro ao avançar etapa.' });
  }
});

router.get('/etapa/:logId', async (req, res) => {
  const { logId } = req.params;

  try {
    const [logs] = await db.query(
      `SELECT cliques_log.*, links.etapas, links.url_destino, links.slug, links.artigo_id, links.usuario_id
       FROM cliques_log
       JOIN links ON links.id = cliques_log.link_id
       WHERE cliques_log.id = ?`,
      [logId]
    );

    if (logs.length === 0) return res.redirect('/');
    const sessao = logs[0];

    // Acesso só com token assinado (query ou cookie). Sem token, vai para a página inicial normal.
    let tokenSessao = String(req.query.k || '');
    if (!tokenSessao) {
      const [cid, ctk] = String((req.cookies && req.cookies.wl_k) || '').split(':');
      if (String(cid) === String(logId)) tokenSessao = ctk || '';
    }
    if (!seg.tokenSessaoValido(logId, req.ip, tokenSessao)) return res.redirect('/');
    res.cookie('wl_k', `${logId}:${tokenSessao}`, { httpOnly: true, sameSite: 'lax', maxAge: 14 * 60 * 1000 });

    // Se concluiu todas as etapas, credita ganho real (uma única vez) e redireciona
    if (sessao.etapa_atual > sessao.etapas) {
      if (Number(sessao.concluido) === 0) {
        let ganho = 0;
        if (Number(sessao.valido) === 1 && Number(sessao.ganho_gerado) === 0) {
          const ecpmBase = obterEcpmBase();
          const fatorEtapa = 1 + (Math.max(1, Number(sessao.etapas)) - 1) * 0.25;
          ganho = Number(((ecpmBase * fatorEtapa) / 1000).toFixed(4));
        }

        const [upd] = await db.query(
          'UPDATE cliques_log SET concluido = 1, ganho_gerado = ? WHERE id = ? AND concluido = 0',
          [ganho, logId]
        );

        if (upd.affectedRows > 0 && ganho > 0) {
          await db.query('UPDATE usuarios SET saldo = saldo + ? WHERE id = ?', [ganho, sessao.usuario_id]);
        }
      }

      res.clearCookie('wl_em_link');
      res.clearCookie('wl_k');
      return res.redirect(sessao.url_destino);
    }

    // Seleciona artigo DIFERENTE em cada etapa (sem repetir entre etapas 1..7)
    const [todosArtigos] = await db.query('SELECT * FROM artigos ORDER BY id ASC');
    let artigo = null;
    let relacionados = [];

    if (todosArtigos.length > 0) {
      const deslocamentoInicial = (Number(sessao.link_id) + Number(sessao.id)) % todosArtigos.length;
      const indiceEtapa = (deslocamentoInicial + Number(sessao.etapa_atual) - 1) % todosArtigos.length;
      artigo = todosArtigos[indiceEtapa];

      relacionados = [];
      for (let i = 1; i <= Math.min(4, todosArtigos.length - 1); i++) {
        relacionados.push(todosArtigos[(indiceEtapa + i) % todosArtigos.length]);
      }
    }

    await db.query('UPDATE cliques_log SET etapa_servida_em = NOW(), imp_ok = 0 WHERE id = ?', [logId]);
    sessao.token = seg.gerarToken(logId, sessao.etapa_atual);
    sessao.minSegundos = seg.MIN_SEGUNDOS();

    res.cookie('wl_em_link', String(logId), { httpOnly: true, sameSite: 'lax', maxAge: 20 * 60 * 1000 });
    res.set('Cache-Control', 'no-store');
    res.set('X-Robots-Tag', 'noindex, nofollow');
    // Sem anúncios ativos: libera impressão automaticamente (não bloqueia o fluxo)
    if (!ads.etapaTemAnuncios()) {
      await db.query('UPDATE cliques_log SET imp_ok = 1 WHERE id = ?', [logId]);
    }
    res.send(gerarPaginaEtapa(sessao, logId, artigo, relacionados));
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro no servidor.');
  }
});

// Registro de impressão: só chega aqui se os anúncios foram exibidos e visíveis (sem bloqueador)
router.post('/imp/:logId', async (req, res) => {
  try {
    const logId = Number(req.params.logId);
    if (!logId || !seg.origemConfiavel(req)) return res.status(403).json({ erro: 'Origem inválida.' });
    if (!seg.limitar('imp:' + (req.ip || '') + ':' + logId, 6, 60 * 1000)) return res.status(429).json({ erro: 'Muitas requisições.' });

    const [rows] = await db.query('SELECT etapa_atual, etapa_servida_em FROM cliques_log WHERE id = ?', [logId]);
    if (rows.length === 0) return res.status(404).json({ erro: 'Sessão inválida.' });
    if (!seg.tokenValido(logId, rows[0].etapa_atual, req.body && req.body.t)) return res.status(403).json({ erro: 'Token inválido.' });

    const row = rows[0];
    if (!row.etapa_servida_em) {
      await db.query('UPDATE cliques_log SET etapa_servida_em = NOW(), imp_ok = 1 WHERE id = ?', [logId]);
    } else {
      await db.query(
        'UPDATE cliques_log SET imp_ok = 1 WHERE id = ? AND TIMESTAMPDIFF(SECOND, etapa_servida_em, NOW()) >= 2',
        [logId]
      );
    }
    res.json({ sucesso: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao registrar impressão.' });
  }
});

// Avanço de etapa: exige token assinado, impressão registrada e tempo mínimo medido no servidor
router.post('/avancar/:logId', async (req, res) => {
  try {
    const logId = Number(req.params.logId);
    if (!logId) return res.status(400).json({ erro: 'Sessão inválida.' });
    if (!seg.origemConfiavel(req)) return res.status(403).json({ erro: 'Origem inválida.' });
    if (!seg.limitar('av:' + (req.ip || '') + ':' + logId, 8, 60 * 1000)) return res.status(429).json({ erro: 'Muitas requisições.' });

    const [rows] = await db.query(
      `SELECT etapa_atual, imp_ok, concluido,
              TIMESTAMPDIFF(SECOND, etapa_servida_em, NOW()) AS decorrido
       FROM cliques_log WHERE id = ?`,
      [logId]
    );
    if (rows.length === 0) return res.status(404).json({ erro: 'Sessão inválida.' });
    const s = rows[0];

    const marcarInvalido = async (motivo) => {
      await db.query('UPDATE cliques_log SET valido = 0, motivo_invalido = ? WHERE id = ?', [motivo, logId]);
    };

    if (!seg.tokenValido(logId, s.etapa_atual, req.body && req.body.t)) {
      await marcarInvalido('token');
      return res.status(403).json({ erro: 'Token inválido.' });
    }
    if (s.decorrido === null || Number(s.decorrido) < seg.MIN_SEGUNDOS() - 1) {
      await marcarInvalido('bypass_tempo');
      return res.status(429).json({ erro: 'Aguarde o tempo da etapa.' });
    }
    if (Number(s.imp_ok) !== 1) {
      return res.status(409).json({ erro: 'Anúncios não carregados. Desative o bloqueador e recarregue a página.' });
    }

    const [upd] = await db.query(
      'UPDATE cliques_log SET etapa_atual = etapa_atual + 1, imp_ok = 0, etapa_servida_em = NULL WHERE id = ? AND etapa_atual = ?',
      [logId, s.etapa_atual]
    );
    if (upd.affectedRows === 0) return res.json({ sucesso: false });

    const novaEtapa = Number(s.etapa_atual) + 1;
    let next = `/etapa/${logId}`;
    const [sessRows] = await db.query(
      `SELECT cliques_log.id, cliques_log.etapa_atual, links.etapas
       FROM cliques_log JOIN links ON links.id = cliques_log.link_id WHERE cliques_log.id = ?`,
      [logId]
    );
    const totalEt = sessRows[0] ? Number(sessRows[0].etapas) || 1 : 1;
    // Mantém sessão por cookie no domínio principal; em blogs externos devolve URL amigável
    let tokenSessao = '';
    try {
      const [cid, ctk] = String((req.cookies && req.cookies.wl_k) || '').split(':');
      if (String(cid) === String(logId)) tokenSessao = ctk || '';
    } catch (_) { /* */ }
    if (!tokenSessao) tokenSessao = seg.gerarTokenSessao(logId, req.ip || '');
    next = `/etapa/${logId}?k=${encodeURIComponent(tokenSessao)}`;

    if (cfg.blogDomains.length) {
      let slugArt = 'artigo';
      try {
        const [arts] = await db.query('SELECT slug FROM artigos ORDER BY RAND() LIMIT 1');
        if (arts.length) slugArt = arts[0].slug || slugArt;
      } catch (_) { /* */ }
      const stepTok = seg.gerarToken(logId, novaEtapa);
      const urlExt = buildUrlEtapaExterna(cfg.blogDomains, logId, tokenSessao, novaEtapa, totalEt, slugArt, stepTok);
      if (urlExt) next = urlExt;
    }
    res.json({ sucesso: true, next, step: novaEtapa, total: totalEt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao avançar etapa.' });
  }
});

// Denúncia de abuso: 3 denúncias de IPs diferentes em 24h bloqueiam o link automaticamente
router.post('/denunciar', async (req, res) => {
  try {
    const slug = String((req.body && req.body.slug) || '').slice(0, 50);
    const motivo = String((req.body && req.body.motivo) || 'outro').slice(0, 40);
    const permitidos = ['malware', 'phishing', 'pirataria', 'spam', 'outro'];
    const ip = req.ip || '';
    if (!seg.limitar('den:' + ip, 5, 60 * 60 * 1000)) return res.status(429).json({ erro: 'Limite de denúncias atingido.' });

    const [links] = await db.query('SELECT id FROM links WHERE slug = ? LIMIT 1', [slug]);
    if (links.length === 0) return res.status(404).json({ erro: 'Link não encontrado.' });
    const linkId = links[0].id;

    await db.query('INSERT INTO denuncias (link_id, motivo, ip) VALUES (?, ?, ?)', [linkId, permitidos.includes(motivo) ? motivo : 'outro', ip]);
    const [[cont]] = await db.query(
      'SELECT COUNT(DISTINCT ip) AS n FROM denuncias WHERE link_id = ? AND criado_em >= DATE_SUB(NOW(), INTERVAL 24 HOUR)',
      [linkId]
    );
    if (Number(cont.n) >= 3) {
      await db.query('UPDATE links SET bloqueado = 1, ativo = 0 WHERE id = ?', [linkId]);
    }
    res.json({ sucesso: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao registrar denúncia.' });
  }
});

function expandirArtigoHtml(artigo, relacionados) {
  const titulo = escapeHtml(artigo ? artigo.titulo : 'Guia prático de produtividade e organização digital');
  const categoria = escapeHtml(artigo ? artigo.categoria : 'Tecnologia');
  const autor = escapeHtml(artigo?.autor || 'Redação Line Rede');
  const resumo = escapeHtml(artigo?.resumo || '');
  const p1 = String(artigo?.conteudo_parte1 || '').trim();
  const p2 = String(artigo?.conteudo_parte2 || '').trim();
  const p3 = String(artigo?.conteudo_parte3 || '').trim();

  function frases(txt) {
    return String(txt || '')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 20);
  }

  function paras(txt) {
    const f = frases(txt);
    if (f.length <= 1) return txt ? `<p class="texto">${escapeHtml(txt)}</p>` : '';
    const chunks = [];
    for (let i = 0; i < f.length; i += 2) {
      chunks.push(f.slice(i, i + 2).join(' '));
    }
    return chunks.map((c) => `<p class="texto">${escapeHtml(c)}</p>`).join('\n');
  }

  const f1 = frases(p1);
  const f2 = frases(p2);
  const f3 = frases(p3);

  // Checklist a partir das frases (visual de artigo longo)
  const bullets = [...f1, ...f2].slice(0, 5).map((s) => {
    const short = s.length > 140 ? s.slice(0, 137) + '…' : s;
    return `<li>${escapeHtml(short)}</li>`;
  }).join('');

  const citacao = escapeHtml((f2[0] || f1[0] || 'Informação clara ajuda a tomar decisões melhores no dia a dia.').replace(/\.$/, ''));

  const relMid = (relacionados || []).slice(0, 3).map((r) => `
    <a class="inline-rel" href="#">
      <img src="${escapeHtml(r.imagem_url || '/img/blog/article-tecnologia.jpg')}" alt="">
      <div>
        <span class="rel-cat">${escapeHtml(r.categoria || '')}</span>
        <strong>${escapeHtml(r.titulo || '')}</strong>
      </div>
    </a>`).join('');

  const relBottom = (relacionados || []).slice(0, 4).map((r) => `
    <a class="inline-rel" href="#">
      <img src="${escapeHtml(r.imagem_url || '/img/blog/article-tecnologia.jpg')}" alt="">
      <div>
        <span class="rel-cat">${escapeHtml(r.categoria || '')}</span>
        <strong>${escapeHtml(r.titulo || '')}</strong>
      </div>
    </a>`).join('');

  // Seções editoriais extras por categoria (alongam a página de forma coerente)
  const extrasPorCat = {
    'Finanças': {
      h2a: 'Como aplicar no orçamento da semana',
      extra: 'Comece revisando os últimos 30 dias de gastos e separe o que é fixo, variável e impulsivo. Uma planilha simples ou o bloco de notas do celular já bastam para enxergar padrões. O objetivo não é cortar tudo de uma vez, e sim identificar duas ou três decisões que liberam margem sem derrubar a qualidade de vida.',
      h2b: 'Erros frequentes que custam caro',
      extra2: 'Ignorar taxas de rotativo, não comparar anuidades e misturar reserva de emergência com dinheiro de lazer são armadilhas comuns. Tratar o tema com calma, em blocos semanais de revisão, costuma render mais do que mudanças radicais feitas sob pressão.'
    },
    'Saúde': {
      h2a: 'Pequenos ajustes com efeito cumulativo',
      extra: 'Em vez de revirar a rotina inteira, escolha um hábito âncora — horário de sono mais estável, caminhada curta após o almoço ou pausa de tela à noite. A consistência vence a intensidade: o corpo responde melhor a mudanças que cabem na agenda real.',
      h2b: 'Sinais de que vale buscar orientação profissional',
      extra2: 'Dor persistente, cansaço desproporcional, alterações de humor prolongadas ou qualquer sintoma que fuja do padrão merecem avaliação. Conteúdo informativo ajuda a se preparar para a conversa, mas não substitui diagnóstico nem conduta clínica.'
    },
    'Tecnologia': {
      h2a: 'Configurações que valem os minutos investidos',
      extra: 'Revisar permissões de aplicativos, atualizar o sistema e organizar pastas de download reduz atrito diário. Muitas lentidões e drenos de bateria vêm de processos em segundo plano que o usuário nunca autorizaria se visse a lista com clareza.',
      h2b: 'Segurança sem complicar o uso',
      extra2: 'Senhas longas, autenticação em dois fatores nas contas principais e cuidado com redes Wi-Fi abertas formam uma base sólida. Evite instalar APKs de fontes desconhecidas e desconfie de links encurtados recebidos fora de contexto.'
    },
    'Produtividade': {
      h2a: 'Desenhe o dia em camadas, não em listas infinitas',
      extra: 'Separe o que precisa de concentração profunda do que é operacional. Proteja pelo menos um bloco ininterrupto pela manhã e deixe mensagens para janelas específicas. A sensação de controle costuma voltar quando o número de frentes abertas diminui.',
      h2b: 'Quando pausar também é produzir',
      extra2: 'Microintervalos de cinco minutos entre tarefas intensas preservam a qualidade da atenção. Encerrar o expediente com um fechamento curto — o que ficou pronto e o primeiro passo de amanhã — evita carregar pendências mentais para a noite.'
    },
    'Trabalho': {
      h2a: 'Comunicação clara reduz retrabalho',
      extra: 'Antes de uma entrega, confirme o critério de pronto com quem solicitou. Um parágrafo objetivo sobre prazo, formato e responsável evita idas e vindas. Em times remotos, registrar decisões em canal permanente vale mais do que acordos só no chat efêmero.',
      h2b: 'Limites saudáveis sustentam desempenho',
      extra2: 'Responder mensagens fora do horário de forma excepcional, e não como regra, protege foco e energia. Combinar janelas de disponibilidade com a equipe é tão importante quanto cumprir as metas da sprint ou do mês.'
    }
  };
  const pack = extrasPorCat[artigo?.categoria] || extrasPorCat['Tecnologia'];

  return `
    ${resumo ? `<p class="lead">${resumo}</p>` : ''}
    <nav class="toc-box" aria-label="Neste artigo">
      <strong>Neste artigo</strong>
      <ol>
        <li>Contexto e panorama</li>
        <li>O que fazer na prática</li>
        <li>${escapeHtml(pack.h2a)}</li>
        <li>Pontos de atenção</li>
        <li>${escapeHtml(pack.h2b)}</li>
        <li>Síntese e próximos passos</li>
      </ol>
    </nav>

    <h2>Contexto e panorama</h2>
    ${paras(p1)}
    <p class="texto">Em ${categoria.toLowerCase()}, o detalhe que separa quem só consome informação de quem de fato melhora o resultado costuma ser a tradução do conceito para a rotina — com prazo, ferramenta e critério de conclusão bem definidos.</p>

    <h2>O que fazer na prática</h2>
    ${paras(p2)}
    ${bullets ? `<div class="tip-box"><h3>Checklist rápido</h3><ul class="check-list">${bullets}</ul></div>` : ''}

    <blockquote class="pull-quote">“${citacao}.”</blockquote>

    <h2>${escapeHtml(pack.h2a)}</h2>
    <p class="texto">${escapeHtml(pack.extra)}</p>
    <p class="texto">Vale testar a mudança por sete dias antes de julgar se funciona. Anote o que facilitou e o que emperrou: esse diário curto vira mapa para a próxima semana, em vez de recomeçar do zero a cada segunda-feira.</p>

    ${relMid ? `<div class="mid-rel"><h3>Leitura relacionada</h3><div class="mid-rel-grid">${relMid}</div></div>` : ''}

    <h2>Pontos de atenção</h2>
    ${paras(p3)}
    <p class="texto">Evite acumular dez frentes ao mesmo tempo. Escolha uma prioridade da lista acima, execute até o fim e só então avance. A clareza de sequência costuma importar mais do que a quantidade de táticas decoradas.</p>

    <div class="tip-box tip-alt">
      <h3>Antes de seguir</h3>
      <p>Confirme se a recomendação se encaixa no seu contexto — tempo disponível, ferramentas que você já usa e nível de urgência. Ajustes pequenos e constantes superam planos ambiciosos abandonados na primeira semana.</p>
    </div>

    <h2>${escapeHtml(pack.h2b)}</h2>
    <p class="texto">${escapeHtml(pack.extra2)}</p>
    <p class="texto">Se algo não estiver claro, volte ao trecho inicial deste guia e releia com calma. Muitas dúvidas se resolvem quando o objetivo da mudança fica explícito em uma frase objetiva.</p>

    <h2>Síntese e próximos passos</h2>
    <p class="texto">${escapeHtml((f3[0] || f2[0] || f1[0] || 'Comece pelo passo mais simples e meça o resultado em uma semana.'))}</p>
    <p class="texto">Registre o que funcionou, descarte o que só gerou atrito e compartilhe o aprendizado com quem vive o mesmo desafio. Artigos como este existem para orientar decisões — a execução, no fim, é pessoal e contínua.</p>

    <div class="author-mini">
      <strong>${autor}</strong>
      <span>Redação Line Rede · ${categoria}</span>
      <p>Conteúdo informativo baseado em boas práticas e fontes públicas. Não substitui aconselhamento profissional especializado quando o tema exigir.</p>
    </div>

    ${relBottom ? `<div class="mid-rel"><h3>Continue explorando</h3><div class="mid-rel-grid">${relBottom}</div></div>` : ''}
  `;
}

function gerarPaginaEtapa(sessao, logId, artigo, relacionados) {
  const titulo = escapeHtml(artigo ? artigo.titulo : 'Guia prático de produtividade e organização digital');
  const categoria = escapeHtml(artigo ? artigo.categoria : 'Tecnologia');
  const autor = escapeHtml(artigo?.autor || 'Redação Line Rede');
  const tempoLeitura = Math.max(Number(artigo?.tempo_leitura || 4), 8);
  const imagem = escapeHtml(artigo?.imagem_url || '/img/blog/article-tecnologia.jpg');

  const etapaAtual = Number(sessao.etapa_atual) || 1;
  const totalEtapas = Number(sessao.etapas) || 1;
  const progressoPct = Math.min(100, Math.round((etapaAtual / totalEtapas) * 100));
  const ultimaEtapa = etapaAtual >= totalEtapas;
  const minSeg = Number(sessao.minSegundos) || seg.MIN_SEGUNDOS();

  const adsterraHeadScript = ads.headScripts('step');
  const adTop = ads.caixaEtapa(ads.ad1());
  const adMiddle = ads.caixaEtapa(ads.ad2());
  const adEnd = ads.caixaEtapa(ads.ad3());
  const adSide = ads.caixaEtapa(ads.ad4());
  const hasAds = ads.etapaTemAnuncios();

  const corpoLongo = expandirArtigoHtml(artigo, relacionados);

  const sidebarCards = (relacionados || []).map((r) => `
    <div class="rel-item">
      <img src="${escapeHtml(r.imagem_url || '/img/blog/article-tecnologia.jpg')}" alt="${escapeHtml(r.titulo)}">
      <div>
        <span class="rel-cat">${escapeHtml(r.categoria)}</span>
        <div class="rel-title">${escapeHtml(r.titulo)}</div>
      </div>
    </div>
  `).join('');

  const btnLabel = ultimaEtapa ? 'Obter Link →' : 'Continuar →';
  const waitLabel = ultimaEtapa ? 'Preparando seu link final' : 'Preparando a próxima etapa';

  return `<!DOCTYPE html>
<html lang="pt-br">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <link rel="icon" href="/favicon.png" type="image/png">
  <title>${titulo} - Revista Line Rede</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Merriweather:wght@400;700&display=swap" rel="stylesheet">
  ${adsterraHeadScript}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', system-ui, sans-serif; background: #000; color: #fafafa; line-height: 1.7; min-height: 100vh; display: flex; flex-direction: column; }
    header { background: #000; border-bottom: 1px solid #1f1f1f; position: sticky; top: 0; z-index: 30; }
    .header-inner { max-width: 1120px; margin: 0 auto; padding: 10px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; font-weight: 800; font-size: 1.1rem; }
    .brand img { width: 38px; height: 38px; object-fit: contain; }
    .wrap { max-width: 1120px; width: 100%; margin: 24px auto 64px; padding: 0 20px; flex: 1; }
    .ad-box { background: #0d0d0d; border: 1px solid #1f1f1f; border-radius: 12px; padding: 10px; margin: 28px 0; text-align: center; overflow: hidden; }
    .ad-box:empty { display: none !important; height: 0; margin: 0; padding: 0; border: 0; }
    .ad-label { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.09em; color: #737373; margin-bottom: 8px; }
    .step-bar { background: #0d0d0d; border: 1px solid #1f1f1f; border-radius: 12px; padding: 13px 18px; margin-bottom: 22px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
    .step-badge { font-size: 0.84rem; font-weight: 700; }
    .progress-track { flex: 1; min-width: 140px; height: 8px; background: #1f1f1f; border-radius: 999px; overflow: hidden; }
    .progress-fill { height: 100%; width: ${progressoPct}%; background: #fff; border-radius: 999px; }
    .grid-layout { display: grid; grid-template-columns: 1.85fr 1fr; gap: 28px; align-items: start; }
    article.post-card { background: #0d0d0d; border: 1px solid #1f1f1f; border-radius: 16px; padding: 36px 40px 48px; min-height: 1200px; }
    .cat-tag { display: inline-block; background: #1f1f1f; color: #fff; border: 1px solid #333; font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; padding: 4px 11px; border-radius: 999px; margin-bottom: 14px; }
    h1 { font-family: 'Merriweather', Georgia, serif; font-size: clamp(1.55rem, 3vw, 2.15rem); line-height: 1.28; color: #fff; margin-bottom: 12px; }
    article.post-card h2 { font-family: 'Merriweather', Georgia, serif; font-size: 1.35rem; line-height: 1.35; color: #fff; margin: 36px 0 14px; padding-top: 8px; border-top: 1px solid #1f1f1f; }
    article.post-card h3 { font-size: 1.02rem; margin: 0 0 10px; color: #fff; }
    .meta-row { font-size: 0.82rem; color: #a3a3a3; display: flex; gap: 10px; flex-wrap: wrap; padding-bottom: 18px; margin-bottom: 20px; border-bottom: 1px solid #1f1f1f; }
    .cover-img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 12px; margin-bottom: 22px; display: block; background: #1f1f1f; }
    .lead { font-size: 1.12rem; color: #d4d4d4; line-height: 1.75; margin-bottom: 22px; border-left: 3px solid #333; padding-left: 16px; }
    p.texto { font-size: 1.05rem; color: #d4d4d4; line-height: 1.85; margin-bottom: 18px; }
    .toc-box { background: #0a0a0a; border: 1px solid #1f1f1f; border-radius: 12px; padding: 16px 20px; margin: 0 0 28px; font-size: 0.92rem; }
    .toc-box strong { display: block; margin-bottom: 8px; color: #fff; }
    .toc-box ol { margin: 0 0 0 18px; color: #a3a3a3; line-height: 1.85; }
    .tip-box { background: #111; border: 1px solid #2a2a2a; border-radius: 12px; padding: 18px 20px; margin: 24px 0; }
    .tip-box.tip-alt { border-color: #333; background: #0c0c0c; }
    .tip-box p { color: #d4d4d4; font-size: 0.98rem; line-height: 1.7; margin: 0; }
    .check-list { margin: 0 0 0 18px; color: #d4d4d4; line-height: 1.75; }
    .check-list li { margin-bottom: 8px; }
    .pull-quote { margin: 28px 0; padding: 18px 22px; border-left: 4px solid #fff; background: #111; color: #e5e5e5; font-family: 'Merriweather', Georgia, serif; font-size: 1.08rem; line-height: 1.55; font-style: italic; }
    .mid-rel { margin: 32px 0; padding: 20px 0; border-top: 1px solid #1f1f1f; border-bottom: 1px solid #1f1f1f; }
    .mid-rel h3 { font-size: 0.78rem; letter-spacing: .12em; text-transform: uppercase; color: #737373; margin-bottom: 14px; }
    .mid-rel-grid { display: grid; gap: 12px; }
    .inline-rel { display: flex; gap: 12px; align-items: center; text-decoration: none; padding: 10px; border-radius: 10px; background: #0a0a0a; border: 1px solid #1f1f1f; color: inherit; }
    .inline-rel img { width: 88px; height: 64px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
    .inline-rel strong { display: block; font-size: 0.88rem; line-height: 1.35; color: #fff; }
    .author-mini { margin: 36px 0 12px; padding: 18px 20px; border: 1px solid #2a2a2a; border-radius: 12px; background: #0a0a0a; }
    .author-mini strong { color: #fff; display: block; }
    .author-mini span { color: #737373; font-size: 0.8rem; }
    .author-mini p { margin-top: 8px; color: #a3a3a3; font-size: 0.88rem; line-height: 1.6; }
    .ad-slot { background: transparent; border-radius: 10px; overflow: hidden; }
    .safelink-wrap { margin: 180px auto 48px; max-width: 440px; }
    .safelink-card {
      background: #111827; border: 1px solid #1f2937; border-radius: 16px;
      padding: 28px 24px; text-align: center; box-shadow: 0 12px 40px rgba(0,0,0,.45);
    }
    .safelink-card .countdown-ring {
      width: 72px; height: 72px; margin: 0 auto 16px; border-radius: 50%;
      border: 3px solid #374151; display: flex; align-items: center; justify-content: center;
      font-size: 1.4rem; font-weight: 800; color: #fff; background: #0b1220;
      animation: pulse-ring 1.2s ease-in-out infinite;
    }
    @keyframes pulse-ring { 0%,100% { box-shadow: 0 0 0 0 rgba(255,255,255,.12); } 50% { box-shadow: 0 0 0 10px rgba(255,255,255,0); } }
    .safelink-card .wait-text { color: #9ca3af; font-size: 0.92rem; margin-bottom: 14px; }
    .safelink-card .mini-progress { height: 6px; background: #1f2937; border-radius: 999px; overflow: hidden; margin-bottom: 18px; }
    .safelink-card .mini-progress > span { display: block; height: 100%; background: #fff; width: 0%; transition: width .9s linear; }
    #btn-continuar {
      display: none; width: 100%; padding: 14px 20px; background: #fff; color: #000; border: none;
      border-radius: 10px; cursor: pointer; font-size: 0.98rem; font-family: inherit; font-weight: 800;
    }
    #btn-continuar:hover { background: #d4d4d4; }
    #btn-continuar:disabled { opacity: .6; cursor: wait; }
    aside.sidebar { display: flex; flex-direction: column; gap: 18px; position: sticky; top: 72px; }
    .side-card { background: #0d0d0d; border: 1px solid #1f1f1f; border-radius: 14px; padding: 20px; }
    .side-card h3 { font-size: 0.96rem; font-weight: 800; margin-bottom: 14px; color: #fff; }
    .rel-list { display: flex; flex-direction: column; gap: 12px; }
    .rel-item { display: flex; gap: 12px; align-items: center; text-decoration: none; padding: 8px; border-radius: 10px; }
    .rel-item:hover { background: #141414; }
    .rel-item img { width: 72px; height: 52px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
    .rel-cat { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; color: #a3a3a3; }
    .rel-title { font-size: 0.83rem; font-weight: 600; color: #fff; line-height: 1.3; }
    footer { background: #000; border-top: 1px solid #1f1f1f; color: #a3a3a3; padding: 24px 20px; font-size: 0.82rem; }
    .footer-inner { max-width: 1120px; margin: 0 auto; }
    #adblock-overlay { display: none; position: fixed; inset: 0; z-index: 9999; background: rgba(0,0,0,0.96); align-items: center; justify-content: center; padding: 20px; }
    .adblock-box { max-width: 460px; background: #0d0d0d; border: 1px solid #333; border-radius: 16px; padding: 30px; text-align: center; }
    .adblock-box h2 { font-size: 1.25rem; margin-bottom: 12px; color: #fff; }
    .adblock-box p { color: #a3a3a3; font-size: 0.95rem; margin-bottom: 20px; }
    .adblock-box button { background: #fff; color: #000; border: none; border-radius: 10px; padding: 12px 22px; font-weight: 800; cursor: pointer; font-family: inherit; }
    @media (max-width: 860px) {
      .grid-layout { grid-template-columns: 1fr; }
      article.post-card { padding: 22px 18px; min-height: 0; }
      aside.sidebar { position: static; }
      .safelink-wrap { margin: 120px auto 40px; }
    }
  </style>
</head>
<body>
  <header>
    <div class="header-inner">
      <div class="brand">
        <img src="/img/logo.png" alt="Line Rede">
        Revista Line Rede
      </div>
    </div>
  </header>

  <main class="wrap">
    ${adTop}

    <div class="step-bar">
      <span class="step-badge">Etapa ${etapaAtual} de ${totalEtapas}</span>
      <div class="progress-track"><div class="progress-fill"></div></div>
      <span style="font-size:0.8rem;color:#555555;font-weight:600;">${progressoPct}% concluído</span>
    </div>

    <div class="grid-layout">
      <article class="post-card">
        <span class="cat-tag">${categoria}</span>
        <h1>${titulo}</h1>
        <div class="meta-row">
          <span>Por <strong>${autor}</strong></span>
          <span>•</span>
          <span>${tempoLeitura} min de leitura</span>
          <span>•</span>
          <span>Atualizado em 2026</span>
        </div>

        <img class="cover-img" src="${imagem}" alt="${titulo}">

        ${corpoLongo}

        ${adMiddle}

        <!-- Botão bem abaixo do artigo completo -->
        <div class="safelink-wrap">
          <div class="safelink-card" id="safelink-box">
            <div class="countdown-ring" id="contador">${minSeg}</div>
            <p class="wait-text" id="wait-text">Aguarde um momento... ${waitLabel}</p>
            <div class="mini-progress"><span id="mini-bar"></span></div>
            <button type="button" id="btn-continuar">${btnLabel}</button>
          </div>
        </div>

        ${adEnd}
      </article>

      <aside class="sidebar">
        ${adSide ? `<div class="side-card">${adSide}</div>` : ''}

        <div class="side-card">
          <h3>Mais lidos na Revista</h3>
          <div class="rel-list">${sidebarCards}</div>
        </div>

        <div class="side-card">
          <h3>Denunciar link</h3>
          <p style="font-size:0.86rem;color:#a3a3a3;margin-bottom:12px;">Encontrou algum destino suspeito ou abusivo? Fale com nossa equipe.</p>
          <select id="motivo-denuncia" style="width:100%;background:#000;color:#fff;border:1px solid #333;border-radius:8px;padding:9px;margin-bottom:10px;font-family:inherit;">
            <option value="malware">Malware / vírus</option>
            <option value="phishing">Phishing / golpe</option>
            <option value="pirataria">Pirataria</option>
            <option value="spam">Spam</option>
            <option value="outro">Outro</option>
          </select>
          <button type="button" onclick="denunciarLink()" style="width:100%;background:#fff;color:#000;border:none;border-radius:8px;padding:10px;font-weight:700;cursor:pointer;font-family:inherit;">Enviar denúncia</button>
          <p id="msg-denuncia" style="font-size:0.8rem;color:#a3a3a3;margin-top:8px;"></p>
        </div>
      </aside>
    </div>
  </main>

  <footer>
    <div class="footer-inner">
      <span>© ${new Date().getFullYear()} Line Rede - Todos os direitos reservados.</span>
    </div>
  </footer>

  <div id="adblock-overlay" role="alertdialog" aria-live="assertive">
    <div class="adblock-box">
      <h2>Bloqueador de anúncios detectado</h2>
      <p>A Line Rede é mantida pelos anúncios exibidos nestas páginas. Desative o bloqueador de anúncios (ou pause-o para este site) e a página liberará o botão automaticamente.</p>
      <button type="button" onclick="location.reload()">Já desativei, recarregar</button>
    </div>
  </div>

  <script src="/ads/banner-ads.js"></script>
  <script>
    (function () {
      const LOG_ID = '${encodeURIComponent(logId)}';
      const TOKEN = '${sessao.token || ''}';
      const HAS_ADS = ${hasAds ? 'true' : 'false'};
      const MIN_SEG = ${minSeg};
      let restante = MIN_SEG;
      let bloqueado = false;
      let impEnviada = false;

      const elContador = document.getElementById('contador');
      const btn = document.getElementById('btn-continuar');
      const waitText = document.getElementById('wait-text');
      const miniBar = document.getElementById('mini-bar');
      const overlay = document.getElementById('adblock-overlay');
      if (miniBar) miniBar.style.transitionDuration = MIN_SEG + 's';
      setTimeout(() => { if (miniBar) miniBar.style.width = '100%'; }, 50);

      async function detectarBloqueio() {
        if (!HAS_ADS) return false;
        try {
          // banner-ads.js define window.__wlAdOK = true; se o bloqueador barrar o arquivo, a variável não existe.
          return window.__wlAdOK !== true;
        } catch (e) {}
        return false;
      }

      async function registrarImpressao() {
        if (impEnviada) return;
        impEnviada = true;
        try {
          await fetch('/imp/' + LOG_ID, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ t: TOKEN })
          });
        } catch (e) { impEnviada = false; }
      }

      const slots = document.querySelectorAll('.ad-slot, .ad-box');
      if (HAS_ADS && slots.length && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.3)) {
            setTimeout(() => { if (document.visibilityState === 'visible') registrarImpressao(); }, 1500);
          }
        }, { threshold: 0.3 });
        slots.forEach((s) => io.observe(s));
      } else {
        setTimeout(registrarImpressao, ${hasAds ? 3000 : 800});
      }

      async function verificar() {
        if (!HAS_ADS) { overlay.style.display = 'none'; return; }
        const antes = bloqueado;
        bloqueado = await detectarBloqueio();
        overlay.style.display = bloqueado ? 'flex' : 'none';
        if (antes && !bloqueado) location.reload();
      }

      setInterval(() => {
        if (bloqueado || document.visibilityState !== 'visible' || restante <= 0) return;
        restante--;
        elContador.textContent = restante;
        if (restante <= 0) {
          elContador.style.animation = 'none';
          if (waitText) waitText.textContent = 'Pronto! Você já pode continuar.';
          btn.style.display = 'block';
        }
      }, 1000);

      verificar();
      setInterval(verificar, 2500);

      btn.addEventListener('click', async () => {
        if (bloqueado) return;
        btn.disabled = true;
        btn.textContent = 'Carregando...';
        try {
          const resp = await fetch('/avancar/' + LOG_ID, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ t: TOKEN })
          });
          const dados = await resp.json();
          if (!dados.sucesso) {
            btn.disabled = false;
            btn.textContent = 'Tentar novamente';
            if (resp.status === 409) { impEnviada = false; registrarImpressao(); }
            return;
          }
          window.location.href = dados.next || ('/etapa/' + LOG_ID);
        } catch (e) {
          btn.disabled = false;
          btn.textContent = 'Tentar novamente';
        }
      });

      window.denunciarLink = async function () {
        const motivo = document.getElementById('motivo-denuncia').value;
        const msg = document.getElementById('msg-denuncia');
        try {
          const resp = await fetch('/denunciar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug: '${escapeHtml(sessao.slug)}', motivo })
          });
          const d = await resp.json();
          msg.textContent = d.sucesso ? 'Denúncia enviada. Obrigado.' : (d.erro || 'Não foi possível enviar.');
        } catch (e) { msg.textContent = 'Não foi possível enviar.'; }
      };
    })();
  </script>
</body>
</html>`;
}


// Script remoto para blogs externos aprovados no AdSense (BLOG_DOMAINS)
// Inclusão no blog: <script src="https://SEU_DOMINIO/safelink.js"></script>
// Sem params de etapa na URL (orgânico/Googlebot): não renderiza nada.
router.get('/safelink.js', (req, res) => {
  res.type('application/javascript; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=120');
  res.set('X-Content-Type-Options', 'nosniff');
  const minSeg = Number(cfg.minStepSeconds) || 12;
  if (cfg.useBlogArticlesAsSteps) {
    try {
      res.set('Cache-Control', 'no-store');
      return res.send(require('fs').readFileSync(require('path').join(__dirname, '..', 'safelink.client.js'), 'utf8').replace(/__MIN__/g, String(minSeg)));
    } catch (_) { /* usa o script legado abaixo */ }
  }
  const body = "(function(){try{\nvar q=new URLSearchParams(window.location.search);\nvar log=q.get(\"log\")||q.get(\"id\");\nvar k=q.get(\"k\")||\"\";\nvar t=q.get(\"t\")||q.get(\"token\")||k;\nvar step=parseInt(q.get(\"step\")||\"0\",10);\nvar total=parseInt(q.get(\"total\")||\"0\",10);\nif(!log||!(k||t)||!step||!total)return;\nvar API=\"\";\ntry{var sc=document.currentScript&&document.currentScript.src;if(sc)API=new URL(sc).origin;}catch(e0){}\nif(!API&&window.LINE_REDE_API)API=String(window.LINE_REDE_API).replace(/\\/+$/,\"\");\nif(!API)return;\nvar MIN=__MIN__;\nvar css=document.createElement(\"style\");\ncss.textContent=\"#lr-step-bar{position:fixed;top:0;left:0;right:0;z-index:2147483000;background:#0b1220;color:#fff;font:600 13px/1.4 system-ui,sans-serif;padding:10px 16px;display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #1f2937}#lr-safelink-wrap{margin:180px auto;max-width:440px;font-family:system-ui,sans-serif}#lr-safelink-card{background:#111827;border:1px solid #1f2937;border-radius:16px;padding:28px 24px;text-align:center;color:#fafafa;box-shadow:0 12px 40px rgba(0,0,0,.35)}#lr-count{width:72px;height:72px;margin:0 auto 16px;border-radius:50%;border:3px solid #374151;display:flex;align-items:center;justify-content:center;font-size:1.4rem;font-weight:800;background:#0b1220}#lr-btn{display:none;width:100%;padding:14px 20px;background:#fff;color:#000;border:0;border-radius:10px;font-weight:800;cursor:pointer;font-size:15px}#lr-wait{color:#9ca3af;font-size:0.92rem;margin-bottom:14px}#lr-bar{height:6px;background:#1f2937;border-radius:999px;overflow:hidden;margin-bottom:18px}#lr-bar>i{display:block;height:100%;width:0;background:#fff;transition:width \"+MIN+\"s linear}\";\ndocument.head.appendChild(css);\nvar bar=document.createElement(\"div\");bar.id=\"lr-step-bar\";\nbar.innerHTML=\"<span>ETAPA \"+step+\" de \"+total+\"</span><span>\"+Math.min(100,Math.round(step/total*100))+\"% conclu\u00eddo</span>\";\n(document.body||document.documentElement).appendChild(bar);\nvar wrap=document.createElement(\"div\");wrap.id=\"lr-safelink-wrap\";\nwrap.innerHTML='<div id=\"lr-safelink-card\"><div id=\"lr-count\">'+MIN+'</div><p id=\"lr-wait\">Aguarde um momento... Preparando seu link</p><div id=\"lr-bar\"><i></i></div><button type=\"button\" id=\"lr-btn\">Continuar \u2192</button></div>';\nfunction inject(){\nvar body=document.body;if(!body)return setTimeout(inject,40);\nvar kids=Array.prototype.slice.call(body.children).filter(function(el){return el.id!==\"lr-step-bar\";});\nif(kids.length>=3){var nearEnd=kids[Math.max(2, kids.length-2)];nearEnd.parentNode.insertBefore(wrap,nearEnd);}else{body.appendChild(wrap);}\nvar barFill=document.querySelector(\"#lr-bar>i\");setTimeout(function(){if(barFill)barFill.style.width=\"100%\";},40);\nfetch(API+\"/imp/\"+encodeURIComponent(log),{method:\"POST\",credentials:\"include\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({t:t})}).catch(function(){});\nvar restante=MIN;var elC=document.getElementById(\"lr-count\");var btn=document.getElementById(\"lr-btn\");var wait=document.getElementById(\"lr-wait\");\nvar timer=setInterval(function(){if(document.visibilityState!==\"visible\"||restante<=0)return;restante--;if(elC)elC.textContent=restante;if(restante<=0){clearInterval(timer);if(wait)wait.textContent=\"Pronto! Voc\u00ea j\u00e1 pode continuar.\";if(btn)btn.style.display=\"block\";}},1000);\nif(btn)btn.addEventListener(\"click\",function(){btn.disabled=true;btn.textContent=\"Carregando...\";\nfetch(API+\"/avancar/\"+encodeURIComponent(log),{method:\"POST\",credentials:\"include\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({t:t})})\n.then(function(r){return r.json();}).then(function(d){if(d&&d.sucesso&&d.next){window.location.href=d.next;return;}btn.disabled=false;btn.textContent=\"Tentar novamente\";})\n.catch(function(){btn.disabled=false;btn.textContent=\"Tentar novamente\";});});\n}\nif(document.readyState===\"loading\")document.addEventListener(\"DOMContentLoaded\",inject);else inject();\n}catch(err){}})();".replace(/__MIN__/g, String(minSeg));
  res.send(body);
});

module.exports = router;
