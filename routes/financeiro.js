const express = require('express');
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
function obterSaqueMinimo() {
  return cfgSite.numero('saque_minimo', parseFloat(process.env.SAQUE_MINIMO || '20.00'));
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
      'SELECT nome, saldo, tipo_pix, chave_pix FROM usuarios WHERE id = ?',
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
      saque_minimo: obterSaqueMinimo(),
      janela_saque: janelaSaque(await saqueLiberado(db, req.usuario.id)),
      total_pago: Number(totais.total_pago || 0),
      total_pendente: Number(totais.total_pendente || 0),
      pix_salvo: {
        tipo_pix: usuario?.tipo_pix || 'cpf',
        chave_pix: usuario?.chave_pix || '',
        titular: usuario?.nome || ''
      },
      historico
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar dados de saque.' });
  }
});

// Solicitar novo saque via PIX
router.post('/sacar', autenticar, async (req, res) => {
  const valor = Number(parseFloat(req.body.valor).toFixed(2));
  const tipoPix = String(req.body.tipo_pix || '').trim();
  const chavePix = String(req.body.chave_pix || '').trim();
  const titular = String(req.body.titular || '').trim();
  const minimo = obterSaqueMinimo();

  if (!seguranca.limitar('sacar:' + req.usuario.id, 6, 60 * 60 * 1000)) {
    return res.status(429).json({ erro: 'Muitos pedidos de saque em pouco tempo. Tente de novo mais tarde.' });
  }

  const janela = janelaSaque(await saqueLiberado(db, req.usuario.id));
  if (!janela.aberta) {
    return res.status(403).json({ erro: janela.mensagem });
  }

  const tiposPermitidos = ['cpf', 'cnpj', 'email', 'telefone', 'aleatoria'];
  if (!tiposPermitidos.includes(tipoPix)) {
    return res.status(400).json({ erro: 'Selecione um tipo de chave PIX válido.' });
  }
  if (!chavePix || chavePix.length < 4 || chavePix.length > 140) {
    return res.status(400).json({ erro: 'Informe a chave PIX corretamente.' });
  }
  if (!chavePixValida(tipoPix, chavePix)) {
    return res.status(400).json({ erro: 'A chave PIX não combina com o tipo escolhido. Confira e tente de novo.' });
  }
  if (!titular || titular.length < 3 || titular.length > 120) {
    return res.status(400).json({ erro: 'Informe o nome do titular da conta PIX.' });
  }
  if (!Number.isFinite(valor) || valor < minimo) {
    return res.status(400).json({
      erro: `O valor mínimo para saque é R$ ${minimo.toFixed(2).replace('.', ',')}.`
    });
  }

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [rows] = await conn.query(
      'SELECT saldo FROM usuarios WHERE id = ? FOR UPDATE',
      [req.usuario.id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }

    const saldoAtual = Number(rows[0].saldo || 0);
    if (saldoAtual < valor) {
      await conn.rollback();
      return res.status(400).json({
        erro: `Saldo insuficiente. Disponível: R$ ${saldoAtual.toFixed(2).replace('.', ',')}.`
      });
    }

    await conn.query(
      'UPDATE usuarios SET saldo = saldo - ?, tipo_pix = ?, chave_pix = ? WHERE id = ?',
      [valor, tipoPix, chavePix, req.usuario.id]
    );

    const [insertRes] = await conn.query(
      `INSERT INTO saques (usuario_id, valor, tipo_pix, chave_pix, titular, status)
       VALUES (?, ?, ?, ?, ?, 'pendente')`,
      [req.usuario.id, valor, tipoPix, chavePix, titular]
    );

    await conn.commit();

    res.json({
      sucesso: true,
      saque_id: insertRes.insertId,
      novo_saldo: Number((saldoAtual - valor).toFixed(4))
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao processar solicitação de saque.' });
  } finally {
    if (conn) conn.release();
  }
});

// Dados para a aba de Premiações (estrutura pronta para ativação)
router.get('/premiacoes', autenticar, async (req, res) => {
  try {
    const [[stats]] = await db.query(
      `SELECT COALESCE(SUM(CASE WHEN c.concluido = 1 AND c.valido = 1 THEN 1 ELSE 0 END), 0) AS cliques_validos
       FROM cliques_log c
       JOIN links l ON l.id = c.link_id
       WHERE l.usuario_id = ?`,
      [req.usuario.id]
    );

    const cliquesValidos = Number(stats.cliques_validos || 0);

    const metas = [
      { id: 1, nivel: 'Bronze', meta_cliques: 1000, premio: 'Bônus R$ 5,00', descricao: 'Primeira marca de 1.000 cliques válidos concluídos.' },
      { id: 2, nivel: 'Prata', meta_cliques: 5000, premio: 'Bônus R$ 25,00', descricao: 'Volume consistente de 5.000 acessos verificados.' },
      { id: 3, nivel: 'Ouro', meta_cliques: 20000, premio: 'Bônus R$ 120,00', descricao: 'Criador destaque com 20.000 cliques válidos.' },
      { id: 4, nivel: 'Diamante', meta_cliques: 50000, premio: 'Bônus R$ 350,00 + eCPM VIP', descricao: 'Nível máximo com prioridade no suporte e taxa diferenciada.' }
    ];

    res.json({
      programa_ativo: false,
      aviso: 'O programa de premiações da Line Rede está em fase de configuração e será liberado em breve.',
      cliques_validos: cliquesValidos,
      metas
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar premiações.' });
  }
});

module.exports = router;
