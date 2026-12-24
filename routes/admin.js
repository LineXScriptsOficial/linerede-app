const express = require('express');
const path = require('path');
const router = express.Router();
const db = require('../db');
const crypto = require('crypto');
const cfg = require('../config');
const { isAdmin } = require('../middleware/auth');

router.use('/api/admin', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

router.get('/admin', isAdmin, (req, res) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  res.sendFile(path.join(__dirname, '..', 'views', 'admin.html'));
});

router.get('/api/admin/resumo', isAdmin, async (req, res) => {
  try {
    const [[u]] = await db.query('SELECT COUNT(*) AS total, COALESCE(SUM(saldo),0) AS saldos FROM usuarios');
    const [[l]] = await db.query('SELECT COUNT(*) AS total FROM links WHERE ativo = 1');
    const [[c]] = await db.query('SELECT COUNT(*) AS total, COALESCE(SUM(ganho_gerado),0) AS ganhos FROM cliques_log WHERE concluido = 1 AND valido = 1');
    const [[f]] = await db.query('SELECT COUNT(*) AS total FROM cliques_log WHERE valido = 0');
    const [[s]] = await db.query("SELECT COUNT(*) AS qtd, COALESCE(SUM(valor),0) AS valor FROM saques WHERE status IN ('pendente','aprovado')");
    const [top] = await db.query(
      `SELECT l.id, l.slug, l.titulo, l.url_destino, l.cliques, l.ativo, u.nome AS usuario, u.email,
              (SELECT COUNT(*) FROM cliques_log c WHERE c.link_id = l.id AND c.valido = 0) AS invalidos
         FROM links l LEFT JOIN usuarios u ON u.id = l.usuario_id
        ORDER BY l.cliques DESC LIMIT 10`);
    res.json({
      total_usuarios: Number(u.total),
      links_ativos: Number(l.total),
      cliques_validos: Number(c.total),
      cliques_invalidos: Number(f.total),
      saldos_pendentes: Number(u.saldos),
      saques_aguardando_qtd: Number(s.qtd),
      saques_aguardando_valor: Number(s.valor),
      top_links: top
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar resumo.' });
  }
});

const MIG = { feito: false };
async function garantirTabelas() {
  if (MIG.feito) return;
  try {
    for (const [c, d] of [['saque_liberado', 'TINYINT(1) NOT NULL DEFAULT 0'], ['motivo_bloqueio', 'VARCHAR(500) NULL'], ['bloqueado_em', 'DATETIME NULL']]) {
      const [r] = await db.query('SHOW COLUMNS FROM usuarios LIKE ?', [c]);
      if (!r.length) await db.query(`ALTER TABLE usuarios ADD COLUMN ${c} ${d}`);
    }
    await db.query(`CREATE TABLE IF NOT EXISTS avisos_usuario (
      id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, titulo VARCHAR(120) NOT NULL,
      mensagem VARCHAR(1000) NOT NULL, tipo VARCHAR(20) NOT NULL DEFAULT 'aviso', lido TINYINT(1) NOT NULL DEFAULT 0,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX (usuario_id))`);
    await db.query(`CREATE TABLE IF NOT EXISTS saldo_historico (
      id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, tipo VARCHAR(20) NOT NULL, valor DECIMAL(10,4) NOT NULL,
      saldo_anterior DECIMAL(10,4) NOT NULL, saldo_novo DECIMAL(10,4) NOT NULL, motivo VARCHAR(255) NULL,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX (usuario_id))`);
    MIG.feito = true;
  } catch (e) { console.error('Migração admin:', e.message); }
}

// aceita "10", "10.5", "10,50", "1.000,50", "R$ 1.000,50"
function lerValor(v) {
  let s = String(v == null ? '' : v).replace(/[^\d,.\-]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.round(Math.abs(n) * 10000) / 10000 : NaN;
}

router.get('/api/admin/usuarios', isAdmin, async (req, res) => {
  try {
    await garantirTabelas();
    const q = String(req.query.q || '').trim().slice(0, 100);
    const params = [];
    let where = '';
    if (q) { where = 'WHERE u.nome LIKE ? OR u.email LIKE ?'; params.push(`%${q}%`, `%${q}%`); }
    const [rows] = await db.query(
      `SELECT u.id, u.nome, u.email, u.telefone, u.chave_pix, u.tipo_pix, u.saldo, u.status, u.is_admin, u.criado_em,
              u.motivo_bloqueio, u.bloqueado_em, u.saque_liberado,
              (SELECT COALESCE(SUM(s.valor),0) FROM saques s WHERE s.usuario_id = u.id AND s.status = 'pago') AS total_sacado,
              (SELECT COUNT(*) FROM links l WHERE l.usuario_id = u.id) AS links_criados
         FROM usuarios u ${where} ORDER BY u.id DESC LIMIT 500`, params);
    res.json({ usuarios: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar usuários.' });
  }
});

router.get('/api/admin/usuarios/:id/detalhes', isAdmin, async (req, res) => {
  try {
    await garantirTabelas();
    const id = parseInt(req.params.id, 10);
    const [u] = await db.query('SELECT id, nome, email, status, saldo, motivo_bloqueio, bloqueado_em FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    const [avisos] = await db.query('SELECT id, titulo, mensagem, tipo, lido, criado_em FROM avisos_usuario WHERE usuario_id = ? ORDER BY id DESC LIMIT 30', [id]);
    const [hist] = await db.query('SELECT tipo, valor, saldo_anterior, saldo_novo, motivo, criado_em FROM saldo_historico WHERE usuario_id = ? ORDER BY id DESC LIMIT 30', [id]);
    res.json({ usuario: u[0], avisos, historico_saldo: hist });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar detalhes.' });
  }
});

// Bloquear (motivo obrigatório) ou ativar
router.post('/api/admin/usuarios/:id/status', isAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const b = req.body || {};
  const status = String(b.status || '').toLowerCase();
  const motivo = String(b.motivo || '').trim().slice(0, 500);
  if (!id || !['ativo', 'bloqueado'].includes(status)) return res.status(400).json({ erro: 'Status inválido. Use "ativo" ou "bloqueado".' });
  if (status === 'bloqueado' && motivo.length < 5) return res.status(400).json({ erro: 'Informe o motivo do banimento (mínimo 5 caracteres).' });
  try {
    await garantirTabelas();
    const [r] = await db.query('SELECT id, email, is_admin FROM usuarios WHERE id = ?', [id]);
    if (!r.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    const admEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (status === 'bloqueado' && (Number(r[0].is_admin) === 1 || String(r[0].email).toLowerCase() === admEmail)) {
      return res.status(400).json({ erro: 'Não é possível bloquear um administrador.' });
    }
    let links = 0;
    if (status === 'bloqueado') {
      await db.query("UPDATE usuarios SET status = 'bloqueado', motivo_bloqueio = ?, bloqueado_em = NOW() WHERE id = ?", [motivo, id]);
      const [p] = await db.query('UPDATE links SET ativo = 0 WHERE usuario_id = ?', [id]);
      links = p.affectedRows || 0;
      await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, 'Conta bloqueada', ?, 'bloqueio')", [id, `Motivo: ${motivo}`]);
    } else {
      await db.query("UPDATE usuarios SET status = 'ativo', motivo_bloqueio = NULL, bloqueado_em = NULL WHERE id = ?", [id]);
      if (b.reativar_links) {
        const [p] = await db.query('UPDATE links SET ativo = 1 WHERE usuario_id = ?', [id]);
        links = p.affectedRows || 0;
      }
      const extra = motivo ? ` Observação: ${motivo}` : '';
      await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, 'Conta reativada', ?, 'desbloqueio')", [id, 'Sua conta foi reativada pela administração.' + extra]);
    }
    res.json({ sucesso: true, status, links_afetados: links });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar status.' });
  }
});

// Aviso ao usuário (aparece no painel dele)
router.post('/api/admin/usuarios/:id/aviso', isAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const titulo = String((req.body || {}).titulo || '').trim().slice(0, 120) || 'Aviso da administração';
  const mensagem = String((req.body || {}).mensagem || '').trim().slice(0, 1000);
  if (!id || mensagem.length < 3) return res.status(400).json({ erro: 'Escreva a mensagem do aviso.' });
  try {
    await garantirTabelas();
    const [u] = await db.query('SELECT id FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, ?, ?, 'aviso')", [id, titulo, mensagem]);
    res.json({ sucesso: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao enviar aviso.' });
  }
});

// Link de redefinição de senha para o suporte enviar ao usuário (vale 60 minutos, uso único)
router.post('/api/admin/usuarios/:id/link-senha', isAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'Usuário inválido.' });
  try {
    const [u] = await db.query('SELECT id, nome FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    const token = crypto.randomBytes(32).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await db.query('UPDATE usuarios SET reset_token_hash = ?, reset_expira = DATE_ADD(NOW(), INTERVAL 60 MINUTE) WHERE id = ?', [hash, id]);
    res.json({ sucesso: true, nome: u[0].nome, link: `${cfg.baseUrl(req)}/redefinir-senha.html?token=${token}`, validade_min: 60 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao gerar o link.' });
  }
});

// Ajuste de saldo: operacao = "adicionar" | "remover", valor sempre positivo
router.post('/api/admin/usuarios/:id/saldo', isAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const b = req.body || {};
  const operacao = String(b.operacao || '').toLowerCase();
  const valor = lerValor(b.valor);
  const motivo = String(b.motivo || '').trim().slice(0, 255) || null;
  if (!id || !['adicionar', 'remover'].includes(operacao)) return res.status(400).json({ erro: 'Escolha adicionar ou remover.' });
  if (!Number.isFinite(valor) || valor <= 0) return res.status(400).json({ erro: 'Informe um valor maior que zero (ex: 10,50).' });
  let conn;
  try {
    await garantirTabelas();
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [r] = await conn.query('SELECT saldo FROM usuarios WHERE id = ? FOR UPDATE', [id]);
    if (!r.length) { await conn.rollback(); return res.status(404).json({ erro: 'Usuário não encontrado.' });}
    const antes = Number(r[0].saldo);
    const novo = Math.round((operacao === 'adicionar' ? antes + valor : antes - valor) * 10000) / 10000;
    if (novo < 0) { await conn.rollback(); return res.status(400).json({ erro: `Saldo insuficiente. Saldo atual: R$ ${antes.toFixed(2).replace('.', ',')}.` }); }
    await conn.query('UPDATE usuarios SET saldo = ? WHERE id = ?', [novo.toFixed(4), id]);
    await conn.query('INSERT INTO saldo_historico (usuario_id, tipo, valor, saldo_anterior, saldo_novo, motivo) VALUES (?, ?, ?, ?, ?, ?)',
      [id, operacao, valor, antes.toFixed(4), novo.toFixed(4), motivo]);
    await conn.commit();
    res.json({ sucesso: true, saldo_anterior: antes, novo_saldo: novo });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao ajustar saldo.' });
  } finally {
    if (conn) conn.release();
  }
});

// Liberar saque manualmente (a qualquer hora) ou voltar para os dias definidos (1 a 6)
router.post('/api/admin/usuarios/:id/saque-liberado', isAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const liberado = (req.body || {}).liberado === true || (req.body || {}).liberado === 'true' || (req.body || {}).liberado === 1;
  if (!id) return res.status(400).json({ erro: 'Usuário inválido.' });
  try {
    await garantirTabelas();
    const [u] = await db.query('SELECT id FROM usuarios WHERE id = ?', [id]);
    if (!u.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    await db.query('UPDATE usuarios SET saque_liberado = ? WHERE id = ?', [liberado ? 1 : 0, id]);
    await db.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, ?, ?, 'saque')",
      [id, liberado ? 'Saque liberado' : 'Saque nos dias definidos',
       liberado ? 'Seu saque foi liberado pela administração. Você já pode solicitar.' : 'Seus dias de saques são: 1 á 6']);
    res.json({ sucesso: true, saque_liberado: liberado });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar liberação de saque.' });
  }
});

router.get('/api/admin/saques', isAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, s.usuario_id, u.nome AS usuario, u.email, s.valor, s.tipo_pix, s.chave_pix, s.titular,
              s.status, s.observacao, s.criado_em, s.atualizado_em
         FROM saques s LEFT JOIN usuarios u ON u.id = s.usuario_id
        ORDER BY FIELD(s.status,'pendente','aprovado','pago','recusado'), s.criado_em DESC LIMIT 500`);
    res.json({ saques: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar saques.' });
  }
});

router.post('/api/admin/saques/:id', isAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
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
      await garantirTabelas();
      await conn.query('UPDATE usuarios SET saldo = saldo + ? WHERE id = ?', [r[0].valor, r[0].usuario_id]);
      await conn.query("INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, 'Saque recusado', ?, 'saque')", [r[0].usuario_id, `Seu saque de R$ ${Number(r[0].valor).toFixed(2).replace('.', ',')} foi recusado e o valor voltou ao seu saldo.` + (obs ? ` Motivo: ${obs}` : '')]);
    }
    await conn.commit();
    res.json({ sucesso: true, status });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar saque.' });
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;
