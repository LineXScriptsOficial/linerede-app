const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const db = require('../db');
const autenticar = require('../middleware/auth');
const seguranca = require('../security');
const cfgSite = require('../configuracoes');

// Confere se a chave PIX tem o formato do tipo escolhido (evita pedido com chave digitada errado)
function chavePixValida(tipo, chave) {
  const digitos = chave.replace(/\D/g, '');
  if (tipo === 'cpf') return digitos.length === 11;
  if (tipo === 'cnpj') return digitos.length === 14;
  if (tipo === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(chave);
  if (tipo === 'telefone') return digitos.length >= 10 && digitos.length <= 13;
  if (tipo === 'aleatoria') return /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(chave);
  return false;
}

// Saque mínimo definido no painel admin; sem ele, vale o do .env
// Conta verificada tem um mínimo menor
async function obterSaqueMinimo(usuarioId) {
  const base = cfgSite.numero('saque_minimo', parseFloat(process.env.SAQUE_MINIMO || '6.00'));
  try {
    const [r] = await db.query('SELECT verificado FROM usuarios WHERE id = ?', [usuarioId]);
    if (r.length && Number(r[0].verificado) === 1) return Math.min(base, cfgSite.numero('verif_saque_minimo', 10));
  } catch (_) { /* segue com o mínimo normal */ }
  return base;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// Saques liberados nos dias definidos no painel admin (padrão: do dia 1 ao dia 6 de cada mês, horário de Brasília),
// ou a qualquer hora quando o administrador liberar o saque do usuário (usuarios.saque_liberado = 1).
// Com os saques pausados no painel admin, ninguém consegue pedir.
function janelaSaque(liberadoManual) {
  if (!cfgSite.ligado('saques_abertos')) {
    return { aberta: false, manual: false, pausado: true, mensagem: 'Os saques estão temporariamente pausados pela administração.' };
  }
  const inicio = Math.round(cfgSite.numero('saque_dia_inicio', 1));
  const fim = Math.round(cfgSite.numero('saque_dia_fim', 6));
  const agora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const dia = agora.getDate();
  const noPeriodo = dia >= inicio && dia <= fim;
  if (liberadoManual) {
    return { aberta: true, manual: true, mensagem: 'Seu saque está liberado pela administração.' };
  }
  return {
    aberta: noPeriodo,
    manual: false,
    mensagem: noPeriodo ? `Saques liberados até o dia ${fim} deste mês.` : `Seus dias de saques são: ${inicio} á ${fim}`
  };
}

async function saqueLiberado(conn, usuarioId) {
  try {
    const [r] = await conn.query('SELECT saque_liberado FROM usuarios WHERE id = ?', [usuarioId]);
    return !!(r.length && Number(r[0].saque_liberado) === 1);
  } catch (_) { return false; }
}

// Resumo financeiro e histórico de saques
router.get('/saques', autenticar, async (req, res) => {
  try {
    const [[usuario]] = await db.query(
      'SELECT saldo, tipo_pix, chave_pix, pix_titular FROM usuarios WHERE id = ?',
      [req.usuario.id]
    );

    const [[totais]] = await db.query(
      `SELECT
         COALESCE(SUM(CASE WHEN status = 'pago' THEN valor ELSE 0 END), 0) AS total_pago,
         COALESCE(SUM(CASE WHEN status IN ('pendente', 'aprovado') THEN valor ELSE 0 END), 0) AS total_pendente
       FROM saques
       WHERE usuario_id = ?`,
      [req.usuario.id]
    );

    const [historico] = await db.query(
      `SELECT id, valor, tipo_pix, chave_pix, titular, status, observacao, criado_em
       FROM saques
       WHERE usuario_id = ?
       ORDER BY criado_em DESC
       LIMIT 50`,
      [req.usuario.id]
    );

    res.json({
      saldo_disponivel: Number(usuario ? usuario.saldo : 0),
      saque_minimo: await obterSaqueMinimo(req.usuario.id),
      janela_saque: janelaSaque(await saqueLiberado(db, req.usuario.id)),
      total_pago: Number(totais.total_pago || 0),
      total_pendente: Number(totais.total_pendente || 0),
      pix_salvo: {
        tipo_pix: usuario?.tipo_pix || 'cpf',
        chave_pix: usuario?.chave_pix || '',
        titular: usuario?.pix_titular || ''
      },
      historico
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar dados de saque.' });
  }
});

const erroHttp = (status, msg) => Object.assign(new Error(msg), { status });

// Confere os dados PIX e grava na conta. Exige a senha sempre que algo muda, para que
// uma sessão roubada ou um aparelho esquecido aberto não consiga desviar o pagamento.
// Deve rodar dentro de uma transação: a linha do usuário fica travada até o fim.
async function conferirDadosPix(conn, usuarioId, body) {
  const texto = (v) => (typeof v === 'string' ? v.trim() : '');
  const tipo = texto(body.tipo_pix);
  const chave = texto(body.chave_pix);
  const titular = texto(body.titular).replace(/\s+/g, ' ');
  if (!chave || chave.length > 140 || !chavePixValida(tipo, chave)) throw erroHttp(400, 'A chave PIX não combina com o tipo escolhido.');
  if (titular.length < 5 || titular.length > 120 || !/^[\p{L}\p{M} .&'-]+$/u.test(titular) || !titular.includes(' ')) {
    throw erroHttp(400, 'Informe o nome completo do titular da conta bancária.');
  }
  const [[u]] = await conn.query('SELECT saldo, status, senha_hash, tipo_pix, chave_pix, pix_titular FROM usuarios WHERE id = ? FOR UPDATE', [usuarioId]);
  if (!u || u.status === 'bloqueado') throw erroHttp(403, 'Conta sem permissão para esta operação.');
  if (u.tipo_pix !== tipo || u.chave_pix !== chave || u.pix_titular !== titular) {
    const senha = typeof body.senha === 'string' ? body.senha : '';
    if (!senha) throw erroHttp(400, 'Digite a senha da conta para salvar novos dados de pagamento.');
    if (!seguranca.limitar('senha-pix:' + usuarioId, 5, 15 * 60 * 1000)) throw erroHttp(429, 'Muitas tentativas. Aguarde 15 minutos.');
    if (senha.length > 128 || !(await bcrypt.compare(senha, u.senha_hash))) throw erroHttp(400, 'Senha incorreta.');
    const [outros] = await conn.query('SELECT id FROM usuarios WHERE chave_pix = ? AND id <> ? LIMIT 1', [chave, usuarioId]);
    if (outros.length) throw erroHttp(400, 'Esta chave PIX já está em outra conta. Fale com o suporte.');
    await conn.query('UPDATE usuarios SET tipo_pix = ?, chave_pix = ?, pix_titular = ? WHERE id = ?', [tipo, chave, titular, usuarioId]);
  }
  return { saldo: Number(u.saldo || 0), tipo, chave, titular };
}

async function emTransacao(res, tarefa) {
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const resposta = await tarefa(conn);
    await conn.commit();
    res.json(resposta);
  } catch (err) {
    if (conn) await conn.rollback();
    if (!err.status) console.error(err);
    res.status(err.status || 500).json({ erro: err.status ? err.message : 'Erro ao processar. Tente novamente.' });
  } finally {
    if (conn) conn.release();
  }
}

// Salvar os dados de pagamento sem pedir saque
router.put('/dados-pix', autenticar, async (req, res) => {
  if (!seguranca.limitar('dados-pix:' + req.usuario.id, 10, 60 * 60 * 1000)) return res.status(429).json({ erro: 'Muitas alterações. Tente mais tarde.' });
  await emTransacao(res, async (conn) => {
    await conferirDadosPix(conn, req.usuario.id, req.body || {});
    return { sucesso: true };
  });
});

// Solicitar novo saque via PIX
router.post('/sacar', autenticar, async (req, res) => {
  if (!seguranca.limitar('sacar:' + req.usuario.id, 6, 60 * 60 * 1000)) {
    return res.status(429).json({ erro: 'Muitos pedidos de saque em pouco tempo. Tente de novo mais tarde.' });
  }
  await emTransacao(res, async (conn) => {
    const janela = janelaSaque(await saqueLiberado(conn, req.usuario.id));
    if (!janela.aberta) throw erroHttp(403, janela.mensagem);

    const bruto = String(req.body.valor).replace(',', '.').trim();
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(bruto)) throw erroHttp(400, 'Informe um valor válido, com até 2 casas decimais.');
    const valor = Number(bruto);
    const minimo = await obterSaqueMinimo(req.usuario.id);
    if (valor < minimo) throw erroHttp(400, `O valor mínimo para saque é R$ ${minimo.toFixed(2).replace('.', ',')}.`);

    const d = await conferirDadosPix(conn, req.usuario.id, req.body);
    // Um pedido em aberto por vez (a linha do usuário está travada, então não há corrida)
    const [abertos] = await conn.query("SELECT id FROM saques WHERE usuario_id = ? AND status IN ('pendente','aprovado') LIMIT 1", [req.usuario.id]);
    if (abertos.length) throw erroHttp(400, 'Você já tem um saque em análise. Aguarde o pagamento para pedir outro.');

    const [upd] = await conn.query('UPDATE usuarios SET saldo = saldo - ? WHERE id = ? AND saldo >= ?', [valor, req.usuario.id, valor]);
    if (!upd.affectedRows) throw erroHttp(400, 'Saldo insuficiente.');
    const [ins] = await conn.query(
      "INSERT INTO saques (usuario_id, valor, tipo_pix, chave_pix, titular, status) VALUES (?, ?, ?, ?, ?, 'pendente')",
      [req.usuario.id, valor, d.tipo, d.chave, d.titular]
    );
    return { sucesso: true, saque_id: ins.insertId, novo_saldo: Number((d.saldo - valor).toFixed(4)) };
  });
});

module.exports = router;
