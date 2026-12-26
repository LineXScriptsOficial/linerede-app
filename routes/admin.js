// Painel administrativo da Line Rede. O mesmo arquivo roda no encurtador (/admin) e no painel separado.
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const router = express.Router();
const db = require('../db');
const conta = require('../conta');
const cfgSite = require('../configuracoes');
const contaServico = require('../contaServico');
const { garantirEsquema } = require('../esquema');
const { isAdmin } = require('../middleware/auth');

async function garantirTabelas() { await garantirEsquema(); }
router.garantirTabelas = garantirTabelas;

router.use('/api/admin', async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  try { await garantirEsquema(); await cfgSite.atualizar(); } catch (e) { console.error('Admin (banco):', e.message); }
  next();
});

// Endereço público do encurtador (para montar links curtos e links de senha)
function baseEncurtador(req) {
  const d = String(process.env.ENCURTADOR_URL || process.env.DOMINIO || '').trim();
  return d ? d.replace(/\/+$/, '') : `${req.protocol}://${req.get('host')}`;
}

// aceita "10", "10.5", "10,50", "1.000,50", "R$ 1.000,50"
function lerValor(v) {
  let s = String(v == null ? '' : v).replace(/[^\d,.\-]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.round(Math.abs(n) * 10000) / 10000 : NaN;
}
const erro = (res, err, msg) => { console.error(err); res.status(500).json({ erro: msg }); };
const brl = (n) => 'R$ ' + Number(n || 0).toFixed(2).replace('.', ',');
const idDe = (req) => { const n = parseInt(req.params.id, 10); return Number.isInteger(n) && n > 0 ? n : 0; };

async function registrar(req, acao, alvo, detalhe) {
  try {
    await db.query('INSERT INTO admin_log (admin, acao, alvo, detalhe) VALUES (?, ?, ?, ?)',
      [String((req.usuario && req.usuario.email) || 'admin').slice(0, 150), acao, alvo ? String(alvo).slice(0, 120) : null, detalhe ? String(detalhe).slice(0, 500) : null]);
  } catch (e) { console.error('Registro admin:', e.message); }
}

router.get('/admin', isAdmin, (req, res) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  res.set('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, '..', 'views', 'admin.html'));
});

// ---------- Visão geral ----------
router.get('/api/admin/resumo', isAdmin, async (req, res) => {
  try {
    const [[u]] = await db.query(
      `SELECT COUNT(*) AS total, COALESCE(SUM(saldo),0) AS saldos, COALESCE(SUM(status = 'bloqueado'),0) AS banidos,
              COALESCE(SUM(verificado = 1),0) AS verificados,
              COALESCE(SUM(criado_em >= DATE_SUB(NOW(), INTERVAL 7 DAY)),0) AS novos_7d FROM usuarios`);
    const [[l]] = await db.query('SELECT COUNT(*) AS total, COALESCE(SUM(ativo = 1 AND bloqueado = 0),0) AS ativos FROM links');
    const [[c]] = await db.query('SELECT COUNT(*) AS total, COALESCE(SUM(ganho_gerado),0) AS ganhos FROM cliques_log WHERE concluido = 1 AND valido = 1');
    const [[h]] = await db.query('SELECT COUNT(*) AS total, COALESCE(SUM(concluido = 1 AND valido = 1),0) AS validos FROM cliques_log WHERE criado_em >= CURDATE()');
    const [[f]] = await db.query('SELECT COUNT(*) AS total FROM cliques_log WHERE valido = 0');
    const [[s]] = await db.query("SELECT COUNT(*) AS qtd, COALESCE(SUM(valor),0) AS valor FROM saques WHERE status IN ('pendente','aprovado')");
    const [[sp]] = await db.query("SELECT COALESCE(SUM(valor),0) AS valor FROM saques WHERE status = 'pago'");
    const [[v]] = await db.query("SELECT COUNT(*) AS total FROM verificacao_pedidos WHERE status = 'pendente'");
    const [[d]] = await db.query('SELECT COUNT(*) AS total FROM denuncias');
    const [top] = await db.query(
      `SELECT l.id, l.slug, l.titulo, l.cliques, l.ativo, l.bloqueado, u.nome AS usuario, u.email,
              (SELECT COUNT(*) FROM cliques_log c WHERE c.link_id = l.id AND c.valido = 0) AS invalidos
         FROM links l LEFT JOIN usuarios u ON u.id = l.usuario_id ORDER BY l.cliques DESC LIMIT 10`);
    res.json({
      total_usuarios: Number(u.total), usuarios_banidos: Number(u.banidos), usuarios_verificados: Number(u.verificados), usuarios_novos_7d: Number(u.novos_7d),
      links_total: Number(l.total), links_ativos: Number(l.ativos),
      cliques_validos: Number(c.total), ganhos_gerados: Number(c.ganhos), cliques_invalidos: Number(f.total),
      cliques_hoje: Number(h.total), cliques_validos_hoje: Number(h.validos),
      saldos_pendentes: Number(u.saldos), saques_aguardando_qtd: Number(s.qtd), saques_aguardando_valor: Number(s.valor), saques_pagos_valor: Number(sp.valor),
      verificacoes_pendentes: Number(v.total), denuncias: Number(d.total),
      manutencao: cfgSite.ligado('manutencao'),
      travas: { cadastros: !cfgSite.ligado('cadastros_abertos'), links: !cfgSite.ligado('criacao_links_aberta'), saques: !cfgSite.ligado('saques_abertos'), redirecionamento: !cfgSite.ligado('links_ativos') },
      encurtador: baseEncurtador(req),
      top_links: top
    });
  } catch (err) { erro(res, err, 'Erro ao carregar resumo.'); }
});

// ---------- Usuários ----------
function vestir(u, regras, niveis) {
  const selo = conta.selo(u.criado_em, regras, Date.now(), u.selo_manual);
  const nivel = conta.nivel(u.cliques_validos, niveis, u.nivel_manual);
  return {
    ...u,
    cliques_validos: Number(u.cliques_validos || 0),
    selo: { chave: selo.chave, nome: selo.nome, manual: selo.manual, dias: selo.dias },
    nivel: { nome: nivel.nome, numero: nivel.numero, manual: nivel.manual, bonus: nivel.bonus }
  };
}

router.get('/api/admin/usuarios', isAdmin, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 100);
    const filtro = String(req.query.filtro || '');
    const cond = [], params = [];
    if (q) {
      if (/^\d+$/.test(q)) { cond.push('(u.id = ? OR u.nome LIKE ? OR u.email LIKE ? OR u.telefone LIKE ?)'); params.push(parseInt(q, 10), `%${q}%`, `%${q}%`, `%${q}%`); }
      else { cond.push('(u.nome LIKE ? OR u.email LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
    }
    if (filtro === 'banidos') cond.push("u.status = 'bloqueado'");
    if (filtro === 'verificados') cond.push('u.verificado = 1');
    if (filtro === 'nao_verificados') cond.push('u.verificado = 0');
    if (filtro === 'admins') cond.push('u.is_admin = 1');
    if (filtro === 'novos') cond.push('u.criado_em >= DATE_SUB(NOW(), INTERVAL 7 DAY)');
    const [rows] = await db.query(
      `SELECT u.id, u.nome, u.email, u.telefone, u.fonte_trafego, u.chave_pix, u.tipo_pix, u.saldo, u.status, u.is_admin, u.criado_em,
              u.motivo_bloqueio, u.bloqueado_em, u.saque_liberado, u.verificado, u.verificado_em, u.nivel_manual, u.selo_manual,
              (SELECT COALESCE(SUM(s.valor),0) FROM saques s WHERE s.usuario_id = u.id AND s.status = 'pago') AS total_sacado,
              (SELECT COUNT(*) FROM links l WHERE l.usuario_id = u.id) AS links_criados,
              (SELECT COUNT(*) FROM cliques_log c JOIN links l2 ON l2.id = c.link_id
                WHERE l2.usuario_id = u.id AND c.concluido = 1 AND c.valido = 1) AS cliques_validos
         FROM usuarios u ${cond.length ? 'WHERE ' + cond.join(' AND ') : ''} ORDER BY u.id DESC LIMIT 500`, params);
    const regras = cfgSite.regras(), niveis = cfgSite.niveis();
    res.json({ usuarios: rows.map((u) => vestir(u, regras, niveis)), niveis: niveis.map((n) => n.nome) });
  } catch (err) { erro(res, err, 'Erro ao listar usuários.'); }
});

router.get('/api/admin/usuarios/:id/detalhes', isAdmin, async (req, res) => {
  try {
    const id = idDe(req);
    const [u] = await db.query(
      `SELECT id, nome, email, telefone, fonte_trafego, tipo_pix, chave_pix, status, saldo, is_admin, saque_liberado, criado_em,
              motivo_bloqueio, bloqueado_em, ganhos_convites, indicado_por FROM usuarios WHERE id = ?`, [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    const [avisos] = await db.query('SELECT id, titulo, mensagem, tipo, lido, criado_em FROM avisos_usuario WHERE usuario_id = ? ORDER BY id DESC LIMIT 30', [id]);
    const [hist] = await db.query('SELECT tipo, valor, saldo_anterior, saldo_novo, motivo, criado_em FROM saldo_historico WHERE usuario_id = ? ORDER BY id DESC LIMIT 30', [id]);
    const [saques] = await db.query('SELECT id, valor, status, criado_em FROM saques WHERE usuario_id = ? ORDER BY id DESC LIMIT 15', [id]);
    const [links] = await db.query('SELECT id, slug, titulo, cliques, ativo, bloqueado FROM links WHERE usuario_id = ? ORDER BY cliques DESC LIMIT 15', [id]);
    res.json({ usuario: u[0], conta: await contaServico.estado(id), avisos, historico_saldo: hist, saques, links });
  } catch (err) { erro(res, err, 'Erro ao carregar detalhes.'); }
});

// Banir (motivo obrigatório) ou reativar
router.post('/api/admin/usuarios/:id/status', isAdmin, async (req, res) => {
  const id = idDe(req);
  const b = req.body || {};
  const status = String(b.status || '').toLowerCase();
  const motivo = String(b.motivo || '').trim().slice(0, 500);
  if (!id || !['ativo', 'bloqueado'].includes(status)) return res.status(400).json({ erro: 'Status inválido.' });
  if (status === 'bloqueado' && motivo.length < 5) return res.status(400).json({ erro: 'Informe o motivo do banimento (mínimo 5 caracteres).' });
  try {
    const [r] = await db.query('SELECT id, email, is_admin FROM usuarios WHERE id = ?', [id]);
    if (!r.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    const adm = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (status === 'bloqueado' && (Number(r[0].is_admin) === 1 || String(r[0].email).toLowerCase() === adm)) {
      return res.status(400).json({ erro: 'Não é possível banir um administrador.' });
    }
    let links = 0;
    if (status === 'bloqueado') {
      await db.query("UPDATE usuarios SET status = 'bloqueado', motivo_bloqueio = ?, bloqueado_em = NOW() WHERE id = ?", [motivo, id]);
      const [p] = await db.query('UPDATE links SET ativo = 0 WHERE usuario_id = ?', [id]);
      links = p.affectedRows || 0;
      await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, 'Conta banida', ?, 'bloqueio')", [id, `Motivo: ${motivo}`]);
    } else {
      await db.query("UPDATE usuarios SET status = 'ativo', motivo_bloqueio = NULL, bloqueado_em = NULL WHERE id = ?", [id]);
      if (b.reativar_links) {
        const [p] = await db.query('UPDATE links SET ativo = 1 WHERE usuario_id = ? AND (bloqueado IS NULL OR bloqueado = 0)', [id]);
        links = p.affectedRows || 0;
      }
      await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, 'Conta reativada', ?, 'desbloqueio')", [id, 'Sua conta foi reativada pela administração.' + (motivo ? ' Observação: ' + motivo : '')]);
    }
    await registrar(req, status === 'bloqueado' ? 'banir_usuario' : 'reativar_usuario', r[0].email, motivo);
    res.json({ sucesso: true, status, links_afetados: links });
  } catch (err) { erro(res, err, 'Erro ao atualizar status.'); }
});

// Ajuste de saldo: operacao = "adicionar" | "remover", valor sempre positivo
router.post('/api/admin/usuarios/:id/saldo', isAdmin, async (req, res) => {
  const id = idDe(req);
  const b = req.body || {};
  const operacao = String(b.operacao || '').toLowerCase();
  const valor = lerValor(b.valor);
  const motivo = String(b.motivo || '').trim().slice(0, 255) || null;
  if (!id || !['adicionar', 'remover'].includes(operacao)) return res.status(400).json({ erro: 'Escolha adicionar ou remover.' });
  if (!Number.isFinite(valor) || valor <= 0) return res.status(400).json({ erro: 'Informe um valor maior que zero (ex: 10,50).' });
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [r] = await conn.query('SELECT saldo, email FROM usuarios WHERE id = ? FOR UPDATE', [id]);
    if (!r.length) { await conn.rollback(); return res.status(404).json({ erro: 'Usuário não encontrado.' }); }
    const antes = Number(r[0].saldo);
    const novo = Math.round((operacao === 'adicionar' ? antes + valor : antes - valor) * 10000) / 10000;
    if (novo < 0) { await conn.rollback(); return res.status(400).json({ erro: `Saldo insuficiente. Saldo atual: ${brl(antes)}.` }); }
    await conn.query('UPDATE usuarios SET saldo = ? WHERE id = ?', [novo.toFixed(4), id]);
    await conn.query('INSERT INTO saldo_historico (usuario_id, tipo, valor, saldo_anterior, saldo_novo, motivo) VALUES (?, ?, ?, ?, ?, ?)', [id, operacao, valor, antes.toFixed(4), novo.toFixed(4), motivo]);
    await conn.commit();
    await registrar(req, 'ajustar_saldo', r[0].email, `${operacao} ${brl(valor)} (${brl(antes)} -> ${brl(novo)})${motivo ? ' · ' + motivo : ''}`);
    res.json({ sucesso: true, saldo_anterior: antes, novo_saldo: novo });
  } catch (err) {
    if (conn) await conn.rollback();
    erro(res, err, 'Erro ao ajustar saldo.');
  } finally { if (conn) conn.release(); }
});

// Aviso direto a um usuário (mantido por compatibilidade com o painel antigo)
router.post('/api/admin/usuarios/:id/aviso', isAdmin, async (req, res) => {
  const id = idDe(req);
  const a = lerAviso({ titulo: (req.body || {}).titulo || 'Aviso da administração', mensagem: (req.body || {}).mensagem });
  if (!id || !a.ok) return res.status(400).json({ erro: 'Escreva a mensagem do aviso.' });
  try {
    const [u] = await db.query('SELECT id FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, ?, ?, 'aviso')", [id, a.titulo, a.mensagem]);
    res.json({ sucesso: true });
  } catch (err) { erro(res, err, 'Erro ao enviar aviso.'); }
});

// Link de redefinição de senha para o suporte enviar ao usuário (vale 60 minutos, uso único)
router.post('/api/admin/usuarios/:id/link-senha', isAdmin, async (req, res) => {
  const id = idDe(req);
  if (!id) return res.status(400).json({ erro: 'Usuário inválido.' });
  try {
    const [u] = await db.query('SELECT id, nome, email FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    const token = crypto.randomBytes(32).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await db.query('UPDATE usuarios SET reset_token_hash = ?, reset_expira = DATE_ADD(NOW(), INTERVAL 60 MINUTE) WHERE id = ?', [hash, id]);
    await registrar(req, 'link_senha', u[0].email, null);
    res.json({ sucesso: true, nome: u[0].nome, link: `${baseEncurtador(req)}/redefinir-senha.html?token=${token}`, validade_min: 60 });
  } catch (err) { erro(res, err, 'Erro ao gerar o link.'); }
});

// Liberar saque fora dos dias definidos, ou voltar à regra normal
router.post('/api/admin/usuarios/:id/saque-liberado', isAdmin, async (req, res) => {
  const id = idDe(req);
  const x = (req.body || {}).liberado;
  const liberado = x === true || x === 'true' || x === 1;
  if (!id) return res.status(400).json({ erro: 'Usuário inválido.' });
  try {
    const [u] = await db.query('SELECT id, email FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await db.query('UPDATE usuarios SET saque_liberado = ? WHERE id = ?', [liberado ? 1 : 0, id]);
    const ini = cfgSite.numero('saque_dia_inicio', 1), fim = cfgSite.numero('saque_dia_fim', 6);
    await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, ?, ?, 'saque')",
      [id, liberado ? 'Saque liberado' : 'Saque nos dias definidos',
        liberado ? 'Seu saque foi liberado pela administração. Você já pode solicitar.' : `Seus saques voltaram aos dias normais: do dia ${ini} ao dia ${fim} de cada mês.`]);
    await registrar(req, liberado ? 'liberar_saque' : 'saque_dias_normais', u[0].email, null);
    res.json({ sucesso: true, saque_liberado: liberado });
  } catch (err) { erro(res, err, 'Erro ao atualizar liberação de saque.'); }
});

// Dar ou retirar o selo de verificado
router.post('/api/admin/usuarios/:id/verificado', isAdmin, async (req, res) => {
  const id = idDe(req);
  const x = (req.body || {}).verificado;
  const verificar = x === true || x === 'true' || x === 1;
  const motivo = String((req.body || {}).motivo || '').trim().slice(0, 500);
  if (!id) return res.status(400).json({ erro: 'Usuário inválido.' });
  try {
    const [u] = await db.query('SELECT id, email, verificado FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    if (verificar) {
      if (Number(u[0].verificado) === 1) return res.status(400).json({ erro: 'Esta conta já é verificada.' });
      await contaServico.marcarVerificado(id);
    } else {
      if (Number(u[0].verificado) !== 1) return res.status(400).json({ erro: 'Esta conta não é verificada.' });
      await db.query('UPDATE usuarios SET verificado = 0, verificado_em = NULL WHERE id = ?', [id]);
      await db.query("INSERT INTO verificacao_pedidos (usuario_id, status, motivo, resolvido_em) VALUES (?, 'revogado', ?, NOW())", [id, motivo || null]);
      await contaServico.avisar(id, 'Selo de verificado retirado', 'O selo de verificado da sua conta foi retirado pela administração.' + (motivo ? ' Motivo: ' + motivo : ''));
    }
    await registrar(req, verificar ? 'verificar_usuario' : 'retirar_verificado', u[0].email, motivo);
    res.json({ sucesso: true, verificado: verificar });
  } catch (err) { erro(res, err, 'Erro ao atualizar a verificação.'); }
});

// Nível definido à mão ("" volta ao nível automático por cliques)
router.post('/api/admin/usuarios/:id/nivel', isAdmin, async (req, res) => {
  const id = idDe(req);
  const pedido = String((req.body || {}).nivel || '').trim();
  if (!id) return res.status(400).json({ erro: 'Usuário inválido.' });
  try {
    const [u] = await db.query('SELECT id, email FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    let nome = null;
    if (pedido) {
      const achado = cfgSite.niveis().find((n) => n.nome.toLowerCase() === pedido.toLowerCase());
      if (!achado) return res.status(400).json({ erro: 'Esse nível não existe.' });
      nome = achado.nome;
    }
    await db.query('UPDATE usuarios SET nivel_manual = ? WHERE id = ?', [nome, id]);
    if (nome) await contaServico.avisar(id, 'Nível da conta atualizado', `Sua conta agora está no nível ${nome}.`, 'nivel');
    await registrar(req, 'definir_nivel', u[0].email, nome || 'automático');
    res.json({ sucesso: true, nivel_manual: nome });
  } catch (err) { erro(res, err, 'Erro ao definir o nível.'); }
});

// Selo definido à mão ("" volta ao selo automático por tempo de conta)
router.post('/api/admin/usuarios/:id/selo', isAdmin, async (req, res) => {
  const id = idDe(req);
  const pedido = String((req.body || {}).selo || '').trim().toLowerCase();
  if (!id || (pedido && !conta.SELOS[pedido])) return res.status(400).json({ erro: 'Selo inválido.' });
  try {
    const [u] = await db.query('SELECT id, email FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await db.query('UPDATE usuarios SET selo_manual = ? WHERE id = ?', [pedido || null, id]);
    await registrar(req, 'definir_selo', u[0].email, pedido || 'automático');
    res.json({ sucesso: true, selo_manual: pedido || null });
  } catch (err) { erro(res, err, 'Erro ao definir o selo.'); }
});

// ---------- Links ----------
router.get('/api/admin/links', isAdmin, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 100);
    const filtro = String(req.query.filtro || '');
    const cond = [], params = [];
    if (q) { cond.push('(l.slug LIKE ? OR l.titulo LIKE ? OR l.url_destino LIKE ? OR u.email LIKE ? OR u.nome LIKE ?)'); for (let i = 0; i < 5; i++) params.push(`%${q}%`); }
    if (filtro === 'ativos') cond.push('l.ativo = 1 AND l.bloqueado = 0');
    if (filtro === 'pausados') cond.push('l.ativo = 0 AND l.bloqueado = 0');
    if (filtro === 'bloqueados') cond.push('l.bloqueado = 1');
    if (filtro === 'denunciados') cond.push('EXISTS (SELECT 1 FROM denuncias d WHERE d.link_id = l.id)');
    const [rows] = await db.query(
      `SELECT l.id, l.slug, l.titulo, l.url_destino, l.etapas, l.cliques, l.ativo, l.bloqueado, l.criado_em, l.usuario_id,
              u.nome AS usuario, u.email,
              (SELECT COUNT(*) FROM cliques_log c WHERE c.link_id = l.id AND c.concluido = 1 AND c.valido = 1) AS validos,
              (SELECT COUNT(*) FROM cliques_log c WHERE c.link_id = l.id AND c.valido = 0) AS invalidos,
              (SELECT COUNT(*) FROM denuncias d WHERE d.link_id = l.id) AS denuncias
         FROM links l LEFT JOIN usuarios u ON u.id = l.usuario_id
        ${cond.length ? 'WHERE ' + cond.join(' AND ') : ''} ORDER BY l.id DESC LIMIT 300`, params);
    const base = baseEncurtador(req);
    res.json({ links: rows.map((l) => ({ ...l, link_curto: `${base}/r/${l.slug}` })) });
  } catch (err) { erro(res, err, 'Erro ao listar links.'); }
});

// Pausar/ativar ou bloquear/desbloquear um link. Link bloqueado não pode ser reativado pelo dono.
router.post('/api/admin/links/:id', isAdmin, async (req, res) => {
  const id = idDe(req);
  const b = req.body || {};
  if (!id || (b.ativo === undefined && b.bloqueado === undefined)) return res.status(400).json({ erro: 'Nada para alterar.' });
  try {
    const [l] = await db.query('SELECT id, slug, usuario_id FROM links WHERE id = ?', [id]);
    if (!l.length) return res.status(404).json({ erro: 'Link não encontrado.' });
    if (b.bloqueado !== undefined) {
      const bloq = b.bloqueado === true || b.bloqueado === 1 || b.bloqueado === '1';
      const motivo = String(b.motivo || '').trim().slice(0, 300);
      await db.query('UPDATE links SET bloqueado = ?, ativo = ? WHERE id = ?', [bloq ? 1 : 0, bloq ? 0 : 1, id]);
      await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, ?, ?, 'link')",
        [l[0].usuario_id, bloq ? 'Link bloqueado' : 'Link liberado',
          bloq ? `Seu link /r/${l[0].slug} foi bloqueado pela administração.${motivo ? ' Motivo: ' + motivo : ''}` : `Seu link /r/${l[0].slug} foi liberado e voltou a funcionar.`]);
      await registrar(req, bloq ? 'bloquear_link' : 'desbloquear_link', '/r/' + l[0].slug, motivo);
    } else {
      const ativo = b.ativo === true || b.ativo === 1 || b.ativo === '1';
      await db.query('UPDATE links SET ativo = ? WHERE id = ?', [ativo ? 1 : 0, id]);
      await registrar(req, ativo ? 'ativar_link' : 'pausar_link', '/r/' + l[0].slug, null);
    }
    res.json({ sucesso: true });
  } catch (err) { erro(res, err, 'Erro ao atualizar o link.'); }
});

router.delete('/api/admin/links/:id', isAdmin, async (req, res) => {
  const id = idDe(req);
  if (!id) return res.status(400).json({ erro: 'Link inválido.' });
  try {
    const [l] = await db.query('SELECT slug FROM links WHERE id = ?', [id]);
    if (!l.length) return res.status(404).json({ erro: 'Link não encontrado.' });
    await db.query('DELETE FROM denuncias WHERE link_id = ?', [id]);
    await db.query('DELETE FROM cliques_log WHERE link_id = ?', [id]);
    await db.query('DELETE FROM links WHERE id = ?', [id]);
    await registrar(req, 'excluir_link', '/r/' + l[0].slug, null);
    res.json({ sucesso: true });
  } catch (err) { erro(res, err, 'Erro ao excluir o link.'); }
});

// ---------- Saques ----------
router.get('/api/admin/saques', isAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, s.usuario_id, u.nome AS usuario, u.email, u.verificado, s.valor, s.tipo_pix, s.chave_pix, s.titular,
              s.status, s.observacao, s.criado_em, s.atualizado_em
         FROM saques s LEFT JOIN usuarios u ON u.id = s.usuario_id
        ORDER BY FIELD(s.status,'pendente','aprovado','pago','recusado'), s.criado_em DESC LIMIT 500`);
    res.json({ saques: rows });
  } catch (err) { erro(res, err, 'Erro ao listar saques.'); }
});

router.post('/api/admin/saques/:id', isAdmin, async (req, res) => {
  const id = idDe(req);
  const status = String((req.body || {}).status || '').toLowerCase();
  const obs = String((req.body || {}).observacao || '').trim().slice(0, 255) || null;
  if (!id || !['pago', 'recusado'].includes(status)) return res.status(400).json({ erro: 'Status inválido. Use "pago" ou "recusado".' });
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [r] = await conn.query('SELECT usuario_id, valor, status FROM saques WHERE id = ? FOR UPDATE', [id]);
    if (!r.length) { await conn.rollback(); return res.status(404).json({ erro: 'Saque não encontrado.' }); }
    if (!['pendente', 'aprovado'].includes(r[0].status)) { await conn.rollback(); return res.status(400).json({ erro: `Este saque já está "${r[0].status}".` }); }
    await conn.query('UPDATE saques SET status = ?, observacao = COALESCE(?, observacao) WHERE id = ?', [status, obs, id]);
    if (status === 'recusado') {
      await conn.query('UPDATE usuarios SET saldo = saldo + ? WHERE id = ?', [r[0].valor, r[0].usuario_id]);
      await conn.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, 'Saque recusado', ?, 'saque')",
        [r[0].usuario_id, `Seu saque de ${brl(r[0].valor)} foi recusado e o valor voltou ao seu saldo.` + (obs ? ` Motivo: ${obs}` : '')]);
    }
    await conn.commit();
    await registrar(req, status === 'pago' ? 'pagar_saque' : 'recusar_saque', 'saque #' + id, `${brl(r[0].valor)}${obs ? ' · ' + obs : ''}`);
    res.json({ sucesso: true, status });
  } catch (err) {
    if (conn) await conn.rollback();
    erro(res, err, 'Erro ao atualizar saque.');
  } finally { if (conn) conn.release(); }
});

// ---------- Verificações ----------
router.get('/api/admin/verificacoes', isAdmin, async (req, res) => {
  try {
    const status = ['pendente', 'aprovado', 'recusado', 'revogado'].includes(String(req.query.status)) ? String(req.query.status) : 'pendente';
    const [rows] = await db.query(
      `SELECT p.id, p.usuario_id, p.status, p.motivo, p.criado_em, p.resolvido_em, u.nome, u.email, u.criado_em AS conta_criada_em
         FROM verificacao_pedidos p JOIN usuarios u ON u.id = p.usuario_id
        WHERE p.status = ? ORDER BY p.id DESC LIMIT 200`, [status]);
    const pedidos = [];
    for (const p of rows) {
      const e = status === 'pendente' ? await contaServico.estado(p.usuario_id) : null;
      pedidos.push({ ...p, criterios: e ? e.verificacao.criterios : null, apto: e ? e.verificacao.apto : null, nivel: e ? e.nivel.nome : null, selo: e ? e.selo.nome : null });
    }
    res.json({ pedidos });
  } catch (err) { erro(res, err, 'Erro ao listar pedidos de verificação.'); }
});

router.post('/api/admin/verificacoes/:id', isAdmin, async (req, res) => {
  const id = idDe(req);
  const acao = String((req.body || {}).acao || '');
  const motivo = String((req.body || {}).motivo || '').trim().slice(0, 500);
  if (!id || !['aprovar', 'recusar'].includes(acao)) return res.status(400).json({ erro: 'Ação inválida.' });
  if (acao === 'recusar' && motivo.length < 5) return res.status(400).json({ erro: 'Informe o motivo da recusa (mínimo 5 caracteres).' });
  try {
    const [p] = await db.query('SELECT p.usuario_id, p.status, u.email FROM verificacao_pedidos p JOIN usuarios u ON u.id = p.usuario_id WHERE p.id = ?', [id]);
    if (!p.length) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    if (p[0].status !== 'pendente') return res.status(400).json({ erro: 'Este pedido já foi resolvido.' });
    if (acao === 'aprovar') {
      await contaServico.marcarVerificado(p[0].usuario_id);
    } else {
      await db.query("UPDATE verificacao_pedidos SET status = 'recusado', motivo = ?, resolvido_em = NOW() WHERE id = ?", [motivo, id]);
      await contaServico.avisar(p[0].usuario_id, 'Pedido de verificação recusado', `Seu pedido de verificação não foi aprovado. Motivo: ${motivo}. Você pode pedir de novo em ${contaServico.DIAS_PARA_PEDIR_DE_NOVO} dias.`);
    }
    await registrar(req, acao === 'aprovar' ? 'aprovar_verificacao' : 'recusar_verificacao', p[0].email, motivo);
    res.json({ sucesso: true });
  } catch (err) { erro(res, err, 'Erro ao resolver o pedido.'); }
});

// ---------- Configurações (manutenção, travas, financeiro, selos, níveis, verificação) ----------
router.get('/api/admin/config', isAdmin, async (req, res) => {
  try {
    await cfgSite.recarregar();
    res.json({ config: cfgSite.todas(), selos: conta.SELOS, encurtador: baseEncurtador(req) });
  } catch (err) { erro(res, err, 'Erro ao carregar configurações.'); }
});

router.post('/api/admin/config', isAdmin, async (req, res) => {
  try {
    await cfgSite.recarregar();
    const r = cfgSite.validar(req.body || {}, cfgSite.todas());
    if (!r.ok) return res.status(400).json({ erro: r.erro });
    if (!Object.keys(r.valores).length) return res.status(400).json({ erro: 'Nada para salvar.' });
    await cfgSite.salvar(r.valores);
    const resumo = Object.entries(r.valores).map(([k, v]) => `${k}=${k === 'niveis' ? '(lista)' : String(v).slice(0, 40)}`).join(', ');
    await registrar(req, 'configuracoes', null, resumo);
    res.json({ sucesso: true, config: cfgSite.todas() });
  } catch (err) { erro(res, err, 'Erro ao salvar configurações.'); }
});

// ---------- Comunicados (para todos) e avisos (para um usuário) ----------
router.get('/api/admin/avisos', isAdmin, async (req, res) => {
  try {
    const universal = String(req.query.tipo) === 'universal';
    const [rows] = await db.query(
      `SELECT a.id, a.usuario_id, a.titulo, a.mensagem, a.tipo, a.criado_em, u.nome AS usuario, u.email,
              (a.lido + (SELECT COUNT(*) FROM avisos_lidos l WHERE l.aviso_id = a.id)) AS lidos
         FROM avisos_usuario a LEFT JOIN usuarios u ON u.id = a.usuario_id
        WHERE ${universal ? 'a.usuario_id IS NULL' : "a.usuario_id IS NOT NULL AND a.tipo = 'aviso'"}
        ORDER BY a.id DESC LIMIT 100`);
    res.json({ avisos: rows });
  } catch (err) { erro(res, err, 'Erro ao listar avisos.'); }
});

function lerAviso(b) {
  const titulo = String((b || {}).titulo || '').trim().slice(0, 120);
  const mensagem = String((b || {}).mensagem || '').trim().slice(0, 1000);
  return { titulo, mensagem, ok: titulo.length >= 2 && mensagem.length >= 3 };
}

router.post('/api/admin/avisos/universal', isAdmin, async (req, res) => {
  const a = lerAviso(req.body);
  if (!a.ok) return res.status(400).json({ erro: 'Preencha título e mensagem.' });
  try {
    await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (NULL, ?, ?, 'comunicado')", [a.titulo, a.mensagem]);
    await registrar(req, 'comunicado', null, a.titulo);
    res.json({ sucesso: true });
  } catch (err) { erro(res, err, 'Erro ao enviar comunicado.'); }
});

router.post('/api/admin/avisos/especifico', isAdmin, async (req, res) => {
  const a = lerAviso(req.body);
  const alvo = String((req.body || {}).usuario || '').trim();
  if (!alvo) return res.status(400).json({ erro: 'Informe o ID ou e-mail do usuário.' });
  if (!a.ok) return res.status(400).json({ erro: 'Preencha título e mensagem.' });
  try {
    const [u] = /^\d+$/.test(alvo)
      ? await db.query('SELECT id, nome FROM usuarios WHERE id = ?', [parseInt(alvo, 10)])
      : await db.query('SELECT id, nome FROM usuarios WHERE email = ?', [alvo.toLowerCase()]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, ?, ?, 'aviso')", [u[0].id, a.titulo, a.mensagem]);
    res.json({ sucesso: true, usuario: u[0].nome });
  } catch (err) { erro(res, err, 'Erro ao enviar aviso.'); }
});

router.delete('/api/admin/avisos/:id', isAdmin, async (req, res) => {
  try {
    const id = idDe(req);
    await db.query('DELETE FROM avisos_lidos WHERE aviso_id = ?', [id]);
    await db.query('DELETE FROM avisos_usuario WHERE id = ?', [id]);
    res.json({ sucesso: true });
  } catch (err) { erro(res, err, 'Erro ao apagar.'); }
});

// ---------- Denúncias de links e mensagens do formulário de contato ----------
router.get('/api/admin/denuncias', isAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.id, d.link_id, d.motivo, d.criado_em, l.slug, l.url_destino, l.ativo, l.bloqueado, u.nome AS usuario, u.email
         FROM denuncias d LEFT JOIN links l ON l.id = d.link_id LEFT JOIN usuarios u ON u.id = l.usuario_id
        ORDER BY d.id DESC LIMIT 200`);
    res.json({ denuncias: rows });
  } catch (err) { erro(res, err, 'Erro ao listar denúncias.'); }
});
router.delete('/api/admin/denuncias/:id', isAdmin, async (req, res) => {
  try { await db.query('DELETE FROM denuncias WHERE id = ?', [idDe(req)]); res.json({ sucesso: true }); }
  catch (err) { erro(res, err, 'Erro ao apagar.'); }
});

router.get('/api/admin/mensagens', isAdmin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, nome, email, assunto, mensagem, criado_em FROM mensagens_contato ORDER BY id DESC LIMIT 200');
    res.json({ mensagens: rows });
  } catch (err) { erro(res, err, 'Erro ao listar mensagens.'); }
});
router.delete('/api/admin/mensagens/:id', isAdmin, async (req, res) => {
  try { await db.query('DELETE FROM mensagens_contato WHERE id = ?', [idDe(req)]); res.json({ sucesso: true }); }
  catch (err) { erro(res, err, 'Erro ao apagar.'); }
});

// ---------- Registro de ações do admin ----------
router.get('/api/admin/registro', isAdmin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, admin, acao, alvo, detalhe, criado_em FROM admin_log ORDER BY id DESC LIMIT 200');
    res.json({ registro: rows });
  } catch (err) { erro(res, err, 'Erro ao carregar o registro.'); }
});

module.exports = router;
