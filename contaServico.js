// Situação da conta (selo, nível e verificação) lida do banco.
const db = require('./db');
const conta = require('./conta');
const cfgSite = require('./configuracoes');

const DIAS_PARA_PEDIR_DE_NOVO = 7;

async function numerosDaConta(usuarioId) {
  const [[c]] = await db.query(
    `SELECT COALESCE(SUM(CASE WHEN c.concluido = 1 AND c.valido = 1 THEN 1 ELSE 0 END), 0) AS validos
       FROM cliques_log c JOIN links l ON l.id = c.link_id WHERE l.usuario_id = ?`, [usuarioId]);
  const [[l]] = await db.query('SELECT COUNT(*) AS total FROM links WHERE usuario_id = ?', [usuarioId]);
  const [[s]] = await db.query("SELECT COUNT(*) AS total FROM saques WHERE usuario_id = ? AND status = 'pago'", [usuarioId]);
  return { cliques_validos: Number(c.validos || 0), links: Number(l.total || 0), saques_pagos: Number(s.total || 0) };
}

// Tudo o que o painel mostra sobre a conta. null quando o usuário não existe.
async function estado(usuarioId) {
  const [us] = await db.query(
    `SELECT id, nome, email, status, criado_em, verificado, verificado_em, nivel_manual, selo_manual,
            (chave_pix IS NOT NULL AND chave_pix <> '') AS tem_pix,
            (avatar IS NOT NULL AND avatar <> '') AS tem_foto
       FROM usuarios WHERE id = ?`, [usuarioId]);
  if (!us.length) return null;
  const u = us[0];
  const n = await numerosDaConta(usuarioId);
  const regras = cfgSite.regras();
  const niveis = cfgSite.niveis();
  const selo = conta.selo(u.criado_em, regras, Date.now(), u.selo_manual);
  const nivel = conta.nivel(n.cliques_validos, niveis, u.nivel_manual);
  const criterios = conta.criteriosVerificacao({
    dias: selo.dias, cliques_validos: n.cliques_validos, links: n.links, saques_pagos: n.saques_pagos,
    tem_pix: Number(u.tem_pix) === 1, tem_foto: Number(u.tem_foto) === 1, status: u.status
  }, regras);
  const apto = conta.aptoVerificacao(criterios);

  const [ped] = await db.query(
    `SELECT id, status, motivo, criado_em, resolvido_em,
            TIMESTAMPDIFF(DAY, COALESCE(resolvido_em, criado_em), NOW()) AS dias_desde
       FROM verificacao_pedidos WHERE usuario_id = ? ORDER BY id DESC LIMIT 1`, [usuarioId]);
  const pedido = ped.length ? ped[0] : null;
  const verificado = Number(u.verificado) === 1;
  let aguardeDias = 0;
  if (pedido && ['recusado', 'revogado'].includes(pedido.status)) {
    aguardeDias = Math.max(0, DIAS_PARA_PEDIR_DE_NOVO - Number(pedido.dias_desde || 0));
  }
  const pendente = !!(pedido && pedido.status === 'pendente');

  return {
    usuario_id: u.id,
    criado_em: u.criado_em,
    dias_de_conta: selo.dias,
    ...n,
    selo,
    nivel,
    beneficios_verificado: { bonus: cfgSite.numero('verif_bonus', 5), saque_minimo: Math.min(cfgSite.numero('saque_minimo', 6), cfgSite.numero('verif_saque_minimo', 10)) },
    niveis: niveis.map((x, i) => ({ ...x, atual: i === nivel.indice, alcancado: i <= nivel.indice })),
    verificacao: {
      verificado,
      verificado_em: u.verificado_em,
      automatica: cfgSite.ligado('verif_automatica'),
      criterios,
      apto,
      pedido: pedido ? { status: pedido.status, motivo: pedido.motivo, criado_em: pedido.criado_em } : null,
      pendente,
      aguarde_dias: aguardeDias,
      pode_solicitar: !verificado && apto && !pendente && aguardeDias === 0
    }
  };
}

async function avisar(usuarioId, titulo, mensagem, tipo = 'verificacao') {
  await db.query('INSERT INTO avisos_usuario (usuario_id, titulo, mensagem, tipo) VALUES (?, ?, ?, ?)', [usuarioId, titulo, String(mensagem).slice(0, 1000), tipo]);
}

async function marcarVerificado(usuarioId) {
  await db.query('UPDATE usuarios SET verificado = 1, verificado_em = NOW() WHERE id = ?', [usuarioId]);
  await db.query("UPDATE verificacao_pedidos SET status = 'aprovado', resolvido_em = NOW() WHERE usuario_id = ? AND status = 'pendente'", [usuarioId]);
  await avisar(usuarioId, 'Conta verificada', 'Parabéns! Sua conta recebeu o selo de verificado da Line Rede.');
}

// Verificação automática: só quando o admin ligou, a conta cumpre tudo e nunca teve pedido recusado ou selo retirado.
async function verificarAutomatico(usuarioId, est) {
  const e = est || await estado(usuarioId);
  if (!e || !cfgSite.ligado('verif_automatica') || e.verificacao.verificado || !e.verificacao.apto) return false;
  const [neg] = await db.query("SELECT id FROM verificacao_pedidos WHERE usuario_id = ? AND status IN ('recusado', 'revogado') LIMIT 1", [usuarioId]);
  if (neg.length) return false;
  await marcarVerificado(usuarioId);
  return true;
}

// Pedido de verificação feito pelo usuário
async function solicitarVerificacao(usuarioId) {
  const e = await estado(usuarioId);
  if (!e) return { ok: false, codigo: 404, erro: 'Usuário não encontrado.' };
  const v = e.verificacao;
  if (v.verificado) return { ok: false, codigo: 400, erro: 'Sua conta já é verificada.' };
  if (v.pendente) return { ok: false, codigo: 400, erro: 'Seu pedido já está em análise.' };
  if (!v.apto) return { ok: false, codigo: 400, erro: 'Sua conta ainda não cumpre todos os critérios de verificação.' };
  if (v.aguarde_dias > 0) return { ok: false, codigo: 400, erro: `Você poderá pedir de novo em ${v.aguarde_dias} dia(s).` };
  if (await verificarAutomatico(usuarioId, e)) return { ok: true, verificado: true };
  await db.query("INSERT INTO verificacao_pedidos (usuario_id, status) VALUES (?, 'pendente')", [usuarioId]);
  return { ok: true, verificado: false };
}

// Bônus (%) sobre o ganho de cada clique: nível da conta + extra de conta verificada
async function bonusNivel(usuarioId) {
  const niveis = cfgSite.niveis();
  const extra = cfgSite.numero('verif_bonus', 5);
  if (!extra && !niveis.some((n) => n.bonus > 0)) return 0;
  const [u] = await db.query('SELECT nivel_manual, verificado FROM usuarios WHERE id = ?', [usuarioId]);
  if (!u.length) return 0;
  const n = await numerosDaConta(usuarioId);
  return (conta.nivel(n.cliques_validos, niveis, u[0].nivel_manual).bonus || 0) + (Number(u[0].verificado) === 1 ? extra : 0);
}

// Credita no saldo o prêmio dos níveis já alcançados por cliques (nível definido à mão não paga)
async function pagarPremios(usuarioId) {
  const niveis = cfgSite.niveis();
  const { cliques_validos } = await numerosDaConta(usuarioId);
  for (let i = 1; i < niveis.length; i++) {
    const n = niveis[i];
    if (!(n.premio > 0) || cliques_validos < n.cliques) continue;
    const conn = await db.getConnection();
    let pago = false;
    try {
      await conn.beginTransaction();
      const [u] = await conn.query('SELECT saldo, status FROM usuarios WHERE id = ? FOR UPDATE', [usuarioId]);
      if (u.length && u[0].status !== 'bloqueado') {
        const [ins] = await conn.query('INSERT IGNORE INTO premios_nivel (usuario_id, nivel, valor) VALUES (?, ?, ?)', [usuarioId, i + 1, n.premio]);
        if (ins.affectedRows) {
          await conn.query('UPDATE usuarios SET saldo = saldo + ? WHERE id = ?', [n.premio, usuarioId]);
          await conn.query("INSERT INTO saldo_historico (usuario_id, tipo, valor, saldo_anterior, saldo_novo, motivo) VALUES (?, 'premio', ?, ?, ?, ?)",
            [usuarioId, n.premio, u[0].saldo, Number(u[0].saldo) + n.premio, `Prêmio do nível ${n.nome}`]);
          pago = true;
        }
      }
      await conn.commit();
    } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
    if (pago) await avisar(usuarioId, `Prêmio do nível ${n.nome}`, `Você ganhou R$ ${n.premio.toFixed(2).replace('.', ',')} no saldo.`, 'aviso');
  }
}

module.exports = { estado, numerosDaConta, avisar, marcarVerificado, verificarAutomatico, solicitarVerificacao, bonusNivel, pagarPremios, DIAS_PARA_PEDIR_DE_NOVO };
