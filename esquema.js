// Estrutura do banco compartilhada pelo encurtador e pelo painel admin.
// Os dois chamam garantirEsquema() ao iniciar, então a ordem em que sobem não importa.
const db = require('./db');
const cfgSite = require('./configuracoes');

async function coluna(tabela, col, definicao) {
  const [r] = await db.query(`SHOW COLUMNS FROM ${tabela} LIKE ?`, [col]);
  if (!r.length) await db.query(`ALTER TABLE ${tabela} ADD COLUMN ${col} ${definicao}`);
}

let feito = false;
async function garantirEsquema() {
  if (feito) return;
  for (const [c, d] of [
    ['pais', "CHAR(2) NOT NULL DEFAULT 'BR'"],
    ['ranking_oculto', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['status', "VARCHAR(20) NOT NULL DEFAULT 'ativo'"],
    ['is_admin', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['pix_titular', 'VARCHAR(120) NULL'],
    ['saque_liberado', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['motivo_bloqueio', 'VARCHAR(500) NULL'],
    ['bloqueado_em', 'DATETIME NULL'],
    ['reset_token_hash', 'VARCHAR(64) NULL'],
    ['reset_expira', 'DATETIME NULL'],
    ['verificado', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['verificado_em', 'DATETIME NULL'],
    ['nivel_manual', 'VARCHAR(20) NULL'],
    ['selo_manual', 'VARCHAR(20) NULL']
  ]) await coluna('usuarios', c, d);
  await coluna('links', 'bloqueado', 'TINYINT(1) NOT NULL DEFAULT 0');

  // Avisos: usuario_id NULL = comunicado para todos (a leitura fica em avisos_lidos)
  await db.query(`CREATE TABLE IF NOT EXISTS avisos_usuario (
    id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NULL, titulo VARCHAR(120) NOT NULL,
    mensagem VARCHAR(1000) NOT NULL, tipo VARCHAR(20) NOT NULL DEFAULT 'aviso', lido TINYINT(1) NOT NULL DEFAULT 0,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX (usuario_id))`);
  await coluna('avisos_usuario', 'lido', 'TINYINT(1) NOT NULL DEFAULT 0');
  try { await db.query('ALTER TABLE avisos_usuario MODIFY COLUMN usuario_id INT NULL'); } catch (_) { /* já aceita NULL */ }
  await db.query(`CREATE TABLE IF NOT EXISTS avisos_lidos (
    aviso_id INT NOT NULL, usuario_id INT NOT NULL, lido_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (aviso_id, usuario_id))`);
  await db.query(`CREATE TABLE IF NOT EXISTS saldo_historico (
    id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, tipo VARCHAR(20) NOT NULL, valor DECIMAL(10,4) NOT NULL,
    saldo_anterior DECIMAL(10,4) NOT NULL, saldo_novo DECIMAL(10,4) NOT NULL, motivo VARCHAR(255) NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX (usuario_id))`);

  // Pedidos de verificação: pendente, aprovado, recusado ou revogado
  await db.query(`CREATE TABLE IF NOT EXISTS verificacao_pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'pendente',
    motivo VARCHAR(500) NULL, criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, resolvido_em DATETIME NULL,
    INDEX (usuario_id), INDEX (status))`);

  // Registro do que foi feito no painel admin
  await db.query(`CREATE TABLE IF NOT EXISTS admin_log (
    id INT AUTO_INCREMENT PRIMARY KEY, admin VARCHAR(150) NOT NULL, acao VARCHAR(60) NOT NULL,
    alvo VARCHAR(120) NULL, detalhe VARCHAR(500) NULL, criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);

  // Prêmio de cada nível: pago uma única vez por conta
  await db.query(`CREATE TABLE IF NOT EXISTS premios_nivel (
    usuario_id INT NOT NULL, nivel INT NOT NULL, valor DECIMAL(10,2) NOT NULL,
    pago_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (usuario_id, nivel))`);

  await cfgSite.garantir();
  feito = true;
}

module.exports = { garantirEsquema };
