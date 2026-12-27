const express = require('express');
const router = express.Router();
const { nanoid } = require('nanoid');
const db = require('../db');
const autenticar = require('../middleware/auth');
const seguranca = require('../security');
const cfgSite = require('../configuracoes');
const { resolverPeriodo, somarDias } = require('../periodo');

function obterDominioBase(req) {
  if (process.env.DOMINIO && process.env.DOMINIO.trim() !== '') {
    return process.env.DOMINIO.replace(/\/+$/, '');
  }
  return `${req.protocol}://${req.get('host')}`;
}

function normalizarAlias(alias) {
  if (!alias) return null;
  const limpo = String(alias)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '');
  if (limpo.length < 3 || limpo.length > 35) return false;
  return limpo;
}

// Nomes que confundiriam o visitante com páginas oficiais do site
const ALIAS_RESERVADOS = ['admin', 'login', 'cadastro', 'dashboard', 'painel', 'suporte', 'contato', 'saque', 'saques', 'pix', 'api', 'auth', 'links', 'linerede', 'line-rede', 'oficial', 'seguranca', 'senha', 'conta'];

// CPM definido no painel admin; sem ele, vale o do .env
function obterEcpmBase() {
  return cfgSite.numero('ecpm', parseFloat(process.env.ECPM_REAL || process.env.ECPM_BASE || '6.00'));
}

// Criar link encurtado
router.post('/criar', autenticar, async (req, res) => {
  // Trava do painel admin: criação de links pausada
  if (!cfgSite.ligado('criacao_links_aberta')) {
    return res.status(403).json({ erro: 'A criação de novos links está temporariamente pausada pela administração.' });
  }
  let { url_destino, etapas, titulo, alias } = req.body;
  url_destino = String(url_destino || '').trim();
  titulo = String(titulo || '').trim().slice(0, 120);

  if (!url_destino || !/^https?:\/\/.+/.test(url_destino)) {
    return res.status(400).json({ erro: 'URL inválida. Deve começar com http:// ou https://' });
  }

  const check = await seguranca.validarDestino(url_destino);
  if (!check.ok) return res.status(400).json({ erro: check.erro });

  if (!seguranca.limitar('criar:' + req.usuario.id, 60, 60 * 60 * 1000)) {
    return res.status(429).json({ erro: 'Limite de links por hora atingido. Tente novamente mais tarde.' });
  }

  etapas = parseInt(etapas, 10) || 3;
  if (etapas < 1) etapas = 1;
  if (etapas > 7) etapas = 7;

  let slug;
  if (alias && String(alias).trim() !== '') {
    slug = normalizarAlias(alias);
    if (!slug) {
      return res.status(400).json({
        erro: 'Alias inválido. Use de 3 a 35 caracteres (letras, números, - ou _).'
      });
    }
    if (ALIAS_RESERVADOS.includes(slug)) {
      return res.status(400).json({ erro: 'Esse alias é reservado. Escolha outro.' });
    }
  } else {
    slug = nanoid(7);
  }

  try {
    const [existe] = await db.query('SELECT id FROM links WHERE slug = ?', [slug]);
    if (existe.length > 0) {
      return res.status(400).json({ erro: 'Esse alias já está em uso. Escolha outro.' });
    }

    await db.query(
      'INSERT INTO links (usuario_id, slug, url_destino, etapas, titulo, ativo) VALUES (?, ?, ?, ?, ?, 1)',
      [req.usuario.id, slug, url_destino, etapas, titulo || null]
    );

    const base = obterDominioBase(req);
    res.json({
      sucesso: true,
      slug,
      link_curto: `${base}/r/${slug}`
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao criar link.' });
  }
});

// Listar links do usuário com métricas de conclusão e ganho real
router.get('/meus-links', autenticar, async (req, res) => {
  try {
    const busca = (req.query.q || '').trim();
    const base = obterDominioBase(req);

    let sql = `
      SELECT
        l.id, l.slug, l.url_destino, l.etapas, l.titulo, l.cliques, l.ativo, l.criado_em,
        COALESCE(SUM(CASE WHEN c.concluido = 1 AND c.valido = 1 THEN 1 ELSE 0 END), 0) AS cliques_validos,
        COALESCE(SUM(c.ganho_gerado), 0) AS receita_link
      FROM links l
      LEFT JOIN cliques_log c ON c.link_id = l.id
      WHERE l.usuario_id = ?
    `;
    const params = [req.usuario.id];

    if (busca) {
      sql += ' AND (l.slug LIKE ? OR l.titulo LIKE ? OR l.url_destino LIKE ?)';
      const like = `%${busca}%`;
      params.push(like, like, like);
    }

    sql += ' GROUP BY l.id ORDER BY l.criado_em DESC';

    const [rows] = await db.query(sql, params);
    const links = rows.map((link) => ({
      ...link,
      cliques: Number(link.cliques || 0),
      cliques_validos: Number(link.cliques_validos || 0),
      receita_link: Number(link.receita_link || 0),
      link_curto: `${base}/r/${link.slug}`
    }));

    res.json({ links });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar links.' });
  }
});

// Atualizar link (inclui pausar/ativar)
router.put('/:id', autenticar, async (req, res) => {
  const { titulo, url_destino, etapas, ativo } = req.body;
  const id = parseInt(req.params.id, 10);

  if (!id) return res.status(400).json({ erro: 'ID inválido.' });

  const destinoLimpo = String(url_destino || '').trim();
  if (!destinoLimpo || !/^https?:\/\/.+/.test(destinoLimpo)) {
    return res.status(400).json({ erro: 'URL de destino inválida.' });
  }
  if (!seguranca.limitar('editar:' + req.usuario.id, 120, 60 * 60 * 1000)) {
    return res.status(429).json({ erro: 'Muitas alterações em pouco tempo. Tente novamente mais tarde.' });
  }

  let etapasNum = parseInt(etapas, 10) || 1;
  if (etapasNum < 1) etapasNum = 1;
  if (etapasNum > 7) etapasNum = 7;

  const ativoVal = ativo === false || ativo === 0 || ativo === '0' ? 0 : 1;

  try {
    // O destino novo passa pelas mesmas regras da criação: sem isso, um link aprovado
    // poderia ser trocado depois por um endereço bloqueado
    const [atual] = await db.query('SELECT url_destino FROM links WHERE id = ? AND usuario_id = ?', [id, req.usuario.id]);
    if (atual.length === 0) return res.status(404).json({ erro: 'Link não encontrado.' });
    if (atual[0].url_destino !== destinoLimpo) {
      const check = await seguranca.validarDestino(destinoLimpo);
      if (!check.ok) return res.status(400).json({ erro: check.erro });
    }

    const [result] = await db.query(
      'UPDATE links SET titulo = ?, url_destino = ?, etapas = ?, ativo = ? WHERE id = ? AND usuario_id = ?',
      [String(titulo || '').trim().slice(0, 120) || null, destinoLimpo, etapasNum, ativoVal, id, req.usuario.id]
    );
    res.json({ sucesso: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar link.' });
  }
});

const DIA_MS = 24 * 60 * 60 * 1000;

function variacaoPct(atual, anterior) {
  if (!anterior) return atual > 0 ? null : 0; // sem base de comparação
  return Math.round(((atual - anterior) / anterior) * 1000) / 10;
}

// Cliques, cliques concluídos e ganhos por dia, do período pedido e do período anterior (para comparar).
// As datas usam o relógio do banco, o mesmo que grava os cliques.
async function serieDiaria(usuarioId, dias) {
  const [[agora]] = await db.query("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS hoje");
  const [rows] = await db.query(
    `SELECT DATE_FORMAT(c.criado_em, '%Y-%m-%d') AS dia,
            COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN c.concluido = 1 AND c.valido = 1 THEN 1 ELSE 0 END), 0) AS validos,
            COALESCE(SUM(c.ganho_gerado), 0) AS ganho
     FROM cliques_log c
     JOIN links l ON l.id = c.link_id
     WHERE l.usuario_id = ?
       AND c.criado_em >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
     GROUP BY dia`,
    [usuarioId, dias * 2 - 1]
  );

  const mapa = new Map();
  rows.forEach((r) => mapa.set(r.dia, { total: Number(r.total), validos: Number(r.validos), ganho: Number(r.ganho) }));

  const base = Date.parse(agora.hoje + 'T00:00:00Z');
  const montar = (inicio) => {
    const lista = [];
    for (let i = inicio + dias - 1; i >= inicio; i--) {
      const d = new Date(base - i * DIA_MS);
      const key = d.toISOString().slice(0, 10);
      const item = mapa.get(key) || { total: 0, validos: 0, ganho: 0 };
      lista.push({
        dia: key,
        label: key.slice(8, 10) + '/' + key.slice(5, 7),
        semana: d.toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'UTC' }).replace('.', ''),
        total: item.total,
        validos: item.validos,
        ganho: Number(item.ganho.toFixed(4))
      });
    }
    return lista;
  };
  const somar = (lista) => lista.reduce(
    (acc, i) => ({ total: acc.total + i.total, validos: acc.validos + i.validos, ganho: acc.ganho + i.ganho }),
    { total: 0, validos: 0, ganho: 0 }
  );

  const serie = montar(0);
  const serieAnterior = montar(dias);
  const atual = somar(serie);
  const anterior = somar(serieAnterior);

  return {
    dias,
    hoje: agora.hoje,
    serie,
    serie_anterior: serieAnterior,
    atual,
    anterior,
    variacao: {
      total: variacaoPct(atual.total, anterior.total),
      validos: variacaoPct(atual.validos, anterior.validos),
      ganho: variacaoPct(atual.ganho, anterior.ganho)
    }
  };
}

// Dia e hora sempre no horário de Brasília, mesmo que o servidor esteja em outro fuso
const BRASILIA = '-03:00';

// Cliques, concluídos e ganhos do período escolhido. Um dia só sai por hora; vários dias, por dia.
async function seriePeriodo(usuarioId, periodo, hoje, horaAtual) {
  const umDia = periodo.de === periodo.ate;
  const formato = umDia ? '%H' : '%Y-%m-%d';

  const consultar = async (de, ate) => {
    const [rows] = await db.query(
      `SELECT DATE_FORMAT(CONVERT_TZ(c.criado_em, @@session.time_zone, ?), ?) AS chave,
              COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN c.concluido = 1 AND c.valido = 1 THEN 1 ELSE 0 END), 0) AS validos,
              COALESCE(SUM(c.ganho_gerado), 0) AS ganho
       FROM cliques_log c
       JOIN links l ON l.id = c.link_id
       WHERE l.usuario_id = ?
         AND c.criado_em >= CONVERT_TZ(?, ?, @@session.time_zone)
         AND c.criado_em < CONVERT_TZ(?, ?, @@session.time_zone)
       GROUP BY chave`,
      [BRASILIA, formato, usuarioId, de + ' 00:00:00', BRASILIA, somarDias(ate, 1) + ' 00:00:00', BRASILIA]
    );
    return new Map(rows.map((r) => [r.chave, { total: Number(r.total), validos: Number(r.validos), ganho: Number(r.ganho) }]));
  };
  const somar = (mapa) => [...mapa.values()].reduce(
    (acc, i) => ({ total: acc.total + i.total, validos: acc.validos + i.validos, ganho: acc.ganho + i.ganho }),
    { total: 0, validos: 0, ganho: 0 }
  );

  const [mapa, mapaAnterior] = await Promise.all([
    consultar(periodo.de, periodo.ate),
    consultar(periodo.anteriorDe, periodo.anteriorAte)
  ]);

  const chaves = [];
  if (umDia) {
    // Hoje vai até a hora atual (no mínimo duas horas, para o gráfico ter uma linha)
    const ultima = periodo.de === hoje ? Math.max(1, horaAtual) : 23;
    for (let h = 0; h <= ultima; h++) chaves.push({ chave: String(h).padStart(2, '0'), label: String(h).padStart(2, '0') + 'h' });
  } else {
    for (let d = periodo.de; d <= periodo.ate; d = somarDias(d, 1)) {
      chaves.push({ chave: d, label: d.slice(8, 10) + '/' + d.slice(5, 7) });
    }
  }
  const serie = chaves.map(({ chave, label }) => ({ label, ...(mapa.get(chave) || { total: 0, validos: 0, ganho: 0 }) }));
  const atual = somar(mapa);
  const anterior = somar(mapaAnterior);

  return {
    periodo: periodo.periodo,
    de: periodo.de,
    ate: periodo.ate,
    hoje,
    por_hora: umDia,
    serie,
    atual,
    anterior,
    variacao: {
      total: variacaoPct(atual.total, anterior.total),
      validos: variacaoPct(atual.validos, anterior.validos),
      ganho: variacaoPct(atual.ganho, anterior.ganho)
    }
  };
}

// Painel: /links/serie?periodo=mes_atual|mes_anterior|hoje|ontem|personalizado&de=AAAA-MM-DD&ate=AAAA-MM-DD
router.get('/serie', autenticar, async (req, res) => {
  try {
    const [[agora]] = await db.query(
      "SELECT DATE_FORMAT(CONVERT_TZ(NOW(), @@session.time_zone, ?), '%Y-%m-%d %H') AS agora",
      [BRASILIA]
    );
    const [hoje, hora] = agora.agora.split(' ');
    const periodo = resolverPeriodo(String(req.query.periodo || ''), hoje, req.query.de, req.query.ate);
    if (periodo.erro) return res.status(400).json({ erro: periodo.erro });
    res.json(await seriePeriodo(req.usuario.id, periodo, hoje, Number(hora)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar o desempenho.' });
  }
});

// Estatísticas gerais com eCPM real e saldo
router.get('/estatisticas', autenticar, async (req, res) => {
  try {
    const [[usuarioRow]] = await db.query(
      'SELECT saldo FROM usuarios WHERE id = ?',
      [req.usuario.id]
    );

    const [[totais]] = await db.query(
      `SELECT
        COUNT(*) AS total_links,
        COALESCE(SUM(cliques), 0) AS total_cliques,
        COALESCE(AVG(etapas), 0) AS media_etapas
       FROM links
       WHERE usuario_id = ?`,
      [req.usuario.id]
    );

    const [[logStats]] = await db.query(
      `SELECT
        COUNT(*) AS logs_totais,
        COALESCE(SUM(CASE WHEN c.concluido = 1 AND c.valido = 1 THEN 1 ELSE 0 END), 0) AS cliques_validos,
        COALESCE(SUM(c.ganho_gerado), 0) AS ganho_total_gerado
       FROM cliques_log c
       JOIN links l ON l.id = c.link_id
       WHERE l.usuario_id = ?`,
      [req.usuario.id]
    );

    const [topLinks] = await db.query(
      `SELECT l.id, l.slug, l.titulo, l.url_destino, l.cliques, l.etapas,
        COALESCE(SUM(CASE WHEN c.concluido = 1 AND c.valido = 1 THEN 1 ELSE 0 END), 0) AS cliques_validos
       FROM links l
       LEFT JOIN cliques_log c ON c.link_id = l.id
       WHERE l.usuario_id = ?
       GROUP BY l.id
       ORDER BY l.cliques DESC
       LIMIT 5`,
      [req.usuario.id]
    );

    const ecpmBase = obterEcpmBase();
    const mediaEtapas = Number(totais.media_etapas || 1);
    const cliquesValidos = Number(logStats.cliques_validos || 0);
    const ganhoTotal = Number(logStats.ganho_total_gerado || 0);
    const totalCliques = Number(totais.total_cliques || 0);

    // Se houver cliques válidos contabilizados, calcula eCPM real efetivo; caso contrário, mostra o eCPM da conta
    const ecpmReal = cliquesValidos > 0
      ? (ganhoTotal / cliquesValidos) * 1000
      : ecpmBase * (1 + (Math.max(1, mediaEtapas) - 1) * 0.25);

    const taxaConclusao = totalCliques > 0
      ? Math.min(100, Math.round((cliquesValidos / totalCliques) * 100))
      : 0;

    // Últimos 7 dias, com hoje e ontem para o painel
    const periodo = await serieDiaria(req.usuario.id, 7);
    const serie7Dias = periodo.serie;
    const diaHoje = serie7Dias[serie7Dias.length - 1];
    const diaOntem = serie7Dias[serie7Dias.length - 2];
    const cliquesHoje = diaHoje.total;

    res.json({
      total_links: Number(totais.total_links || 0),
      total_cliques: totalCliques,
      cliques_validos: cliquesValidos,
      cliques_hoje: cliquesHoje,
      cliques_ontem: diaOntem.total,
      ganho_hoje: diaHoje.ganho,
      ganho_ontem: diaOntem.ganho,
      media_etapas: Number(mediaEtapas.toFixed(1)),
      taxa_conclusao: taxaConclusao,
      ecpm_base: Number(ecpmBase.toFixed(2)),
      ecpm_real: Number(ecpmReal.toFixed(2)),
      saldo_disponivel: Number(usuarioRow ? usuarioRow.saldo : 0),
      ganho_total_gerado: Number(ganhoTotal.toFixed(4)),
      serie_7_dias: serie7Dias,
      top_links: topLinks
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar estatísticas.' });
  }
});

// Deletar link
router.delete('/:id', autenticar, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ erro: 'ID inválido.' });
  try {
    await db.query('DELETE FROM cliques_log WHERE link_id = ? AND link_id IN (SELECT id FROM links WHERE usuario_id = ?)', [id, req.usuario.id]);
    await db.query('DELETE FROM links WHERE id = ? AND usuario_id = ?', [id, req.usuario.id]);
    res.json({ sucesso: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao deletar link.' });
  }
});

module.exports = router;
