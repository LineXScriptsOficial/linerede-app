// Convide e Ganhe: comissão paga pela Line Rede a quem convidou, sem descontar nada do convidado.
const crypto = require('crypto');
const db = require('./db');
const cfgSite = require('./configuracoes');

// Percentual sobre os ganhos do convidado, de 0 a 50: vale o do painel admin; sem ele, INDICACAO_PERCENTUAL do .env
function percentual() {
  const doPainel = cfgSite.texto('indicacao_percentual');
  const n = parseFloat(String(doPainel !== '' ? doPainel : (process.env.INDICACAO_PERCENTUAL || '10')).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return 10;
  return Math.min(50, n);
}

function comissaoDe(ganho, pct = percentual()) {
  const v = Number(ganho) * (pct / 100);
  return Number.isFinite(v) && v > 0 ? Number(v.toFixed(4)) : 0;
}

function codigoValido(c) {
  return /^[A-Z0-9]{6,12}$/.test(String(c || ''));
}

function novoCodigo() {
  const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let s = '';
  for (let i = 0; i < 8; i++) s += ALFABETO[bytes[i] % ALFABETO.length];
  return s;
}

// Devolve o código do usuário, criando um na primeira vez
async function codigoDoUsuario(usuarioId) {
  const [r] = await db.query('SELECT codigo_convite FROM usuarios WHERE id = ?', [usuarioId]);
  if (!r.length) return null;
  if (r[0].codigo_convite) return r[0].codigo_convite;
  for (let i = 0; i < 6; i++) {
    const codigo = novoCodigo();
    try {
      const [u] = await db.query('UPDATE usuarios SET codigo_convite = ? WHERE id = ? AND codigo_convite IS NULL', [codigo, usuarioId]);
      if (u.affectedRows > 0) return codigo;
      const [d] = await db.query('SELECT codigo_convite FROM usuarios WHERE id = ?', [usuarioId]);
      if (d.length && d[0].codigo_convite) return d[0].codigo_convite;
    } catch (err) {
      if (err && err.code !== 'ER_DUP_ENTRY') throw err;
    }
  }
  return null;
}

// Quem é o dono do código (conta ativa). null quando o código não vale.
async function donoDoCodigo(codigo) {
  const c = String(codigo || '').trim().toUpperCase();
  if (!codigoValido(c)) return null;
  const [r] = await db.query("SELECT id FROM usuarios WHERE codigo_convite = ? AND status <> 'bloqueado'", [c]);
  return r.length ? r[0].id : null;
}

// Credita o ganho do clique ao dono do link e a comissão a quem o convidou
async function creditarGanho(usuarioId, ganho) {
  await db.query('UPDATE usuarios SET saldo = saldo + ? WHERE id = ?', [ganho, usuarioId]);
  try {
    const comissao = comissaoDe(ganho);
    if (comissao <= 0) return;
    const [r] = await db.query(
      `SELECT p.id FROM usuarios u JOIN usuarios p ON p.id = u.indicado_por
        WHERE u.id = ? AND p.id <> u.id AND p.status <> 'bloqueado'`, [usuarioId]);
    if (!r.length) return;
    await db.query('UPDATE usuarios SET saldo = saldo + ?, ganhos_convites = ganhos_convites + ? WHERE id = ?', [comissao, comissao, r[0].id]);
    await db.query('UPDATE usuarios SET comissao_gerada = comissao_gerada + ? WHERE id = ?', [comissao, usuarioId]);
  } catch (err) {
    console.error('Convide e Ganhe:', err.message);
  }
}

module.exports = { percentual, comissaoDe, codigoValido, novoCodigo, codigoDoUsuario, donoDoCodigo, creditarGanho };
