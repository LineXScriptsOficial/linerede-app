const db = require('./db');

async function colunaExiste(tableName, columnName) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return rows[0].total > 0;
}

async function tabelaExiste(tableName) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total
     FROM INFORMATION_SCHEMA.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?`,
    [tableName]
  );
  return rows[0].total > 0;
}

async function addColIfMissing(table, col, def) {
  if (!(await colunaExiste(table, col))) {
    await db.query(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }
}

async function inicializarBanco() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      senha_hash VARCHAR(255) NOT NULL,
      telefone VARCHAR(30) NULL,
      fonte_trafego VARCHAR(500) NULL,
      tipo_pix VARCHAR(30) NULL,
      chave_pix VARCHAR(160) NULL,
      saldo DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await addColIfMissing('usuarios', 'telefone', 'VARCHAR(30) NULL');
  await addColIfMissing('usuarios', 'fonte_trafego', 'VARCHAR(500) NULL');
  await addColIfMissing('usuarios', 'tipo_pix', 'VARCHAR(30) NULL');
  await addColIfMissing('usuarios', 'chave_pix', 'VARCHAR(160) NULL');
  await addColIfMissing('usuarios', 'saldo', 'DECIMAL(10,4) NOT NULL DEFAULT 0.0000');
  await addColIfMissing('usuarios', 'status', "VARCHAR(20) NOT NULL DEFAULT 'ativo'");
  await addColIfMissing('usuarios', 'is_admin', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColIfMissing('usuarios', 'saque_liberado', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColIfMissing('usuarios', 'motivo_bloqueio', 'VARCHAR(500) NULL');
  await addColIfMissing('usuarios', 'bloqueado_em', 'DATETIME NULL');
  await addColIfMissing('usuarios', 'avatar', 'MEDIUMTEXT NULL');
  await addColIfMissing('usuarios', 'reset_token_hash', 'VARCHAR(64) NULL');
  await addColIfMissing('usuarios', 'reset_expira', 'DATETIME NULL');
  // Convide e Ganhe
  await addColIfMissing('usuarios', 'codigo_convite', 'VARCHAR(12) NULL UNIQUE');
  await addColIfMissing('usuarios', 'indicado_por', 'INT NULL');
  await addColIfMissing('usuarios', 'ganhos_convites', 'DECIMAL(12,4) NOT NULL DEFAULT 0.0000');
  await addColIfMissing('usuarios', 'comissao_gerada', 'DECIMAL(12,4) NOT NULL DEFAULT 0.0000');
  await db.query(`CREATE TABLE IF NOT EXISTS avisos_usuario (
    id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, titulo VARCHAR(120) NOT NULL,
    mensagem VARCHAR(1000) NOT NULL, tipo VARCHAR(20) NOT NULL DEFAULT 'aviso', lido TINYINT(1) NOT NULL DEFAULT 0,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX (usuario_id))`);
  await db.query(`CREATE TABLE IF NOT EXISTS saldo_historico (
    id INT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, tipo VARCHAR(20) NOT NULL, valor DECIMAL(10,4) NOT NULL,
    saldo_anterior DECIMAL(10,4) NOT NULL, saldo_novo DECIMAL(10,4) NOT NULL, motivo VARCHAR(255) NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX (usuario_id))`);

  // Conta do administrador master (ADMIN_EMAIL / ADMIN_PASSWORD): cria ou promove sem alterar senha existente
  try {
    const admEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const admSenha = String(process.env.ADMIN_PASSWORD || '');
    if (admEmail) {
      const [ex] = await db.query('SELECT id FROM usuarios WHERE email = ?', [admEmail]);
      if (ex.length) {
        await db.query("UPDATE usuarios SET is_admin = 1, status = 'ativo' WHERE id = ?", [ex[0].id]);
      } else if (admSenha && !/troque/i.test(admSenha)) {
        const hash = await require('bcryptjs').hash(admSenha, 10);
        await db.query("INSERT INTO usuarios (nome, email, senha_hash, is_admin, status) VALUES (?, ?, ?, 1, 'ativo')", ['Administrador', admEmail, hash]);
      }
    }
  } catch (e) { console.error('Admin seed:', e.message); }

  try {
    await db.query('ALTER TABLE usuarios MODIFY COLUMN saldo DECIMAL(10,4) NOT NULL DEFAULT 0.0000');
  } catch (_) {}

  await db.query(`
    CREATE TABLE IF NOT EXISTS links (
      id INT AUTO_INCREMENT PRIMARY KEY,
      usuario_id INT NOT NULL,
      slug VARCHAR(50) NOT NULL UNIQUE,
      url_destino TEXT NOT NULL,
      etapas INT NOT NULL DEFAULT 1,
      titulo VARCHAR(150) NULL,
      cliques INT NOT NULL DEFAULT 0,
      artigo_id INT NULL,
      ativo TINYINT(1) NOT NULL DEFAULT 1,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  try {
    await db.query('ALTER TABLE links MODIFY COLUMN slug VARCHAR(50) NOT NULL');
  } catch (_) {}
  await addColIfMissing('links', 'ativo', 'TINYINT(1) NOT NULL DEFAULT 1');

  await db.query(`
    CREATE TABLE IF NOT EXISTS cliques_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      link_id INT NOT NULL,
      ip VARCHAR(45) NULL,
      user_agent VARCHAR(255) NULL,
      referer VARCHAR(500) NULL,
      etapa_atual INT NOT NULL DEFAULT 1,
      concluido TINYINT(1) NOT NULL DEFAULT 0,
      valido TINYINT(1) NOT NULL DEFAULT 1,
      ganho_gerado DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await addColIfMissing('cliques_log', 'user_agent', 'VARCHAR(255) NULL');
  await addColIfMissing('cliques_log', 'referer', 'VARCHAR(500) NULL');
  await addColIfMissing('cliques_log', 'concluido', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColIfMissing('cliques_log', 'valido', 'TINYINT(1) NOT NULL DEFAULT 1');
  await addColIfMissing('cliques_log', 'ganho_gerado', 'DECIMAL(10,4) NOT NULL DEFAULT 0.0000');
  await addColIfMissing('cliques_log', 'criado_em', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  await addColIfMissing('cliques_log', 'etapa_servida_em', 'DATETIME NULL');
  await addColIfMissing('cliques_log', 'imp_ok', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColIfMissing('cliques_log', 'motivo_invalido', 'VARCHAR(60) NULL');
  await addColIfMissing('cliques_log', 'fingerprint', 'VARCHAR(40) NULL');
  await addColIfMissing('links', 'bloqueado', 'TINYINT(1) NOT NULL DEFAULT 0');

  await db.query(`
    CREATE TABLE IF NOT EXISTS mensagens_contato (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL,
      assunto VARCHAR(80) NULL,
      mensagem TEXT NOT NULL,
      ip VARCHAR(45) NULL,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS denuncias (
      id INT AUTO_INCREMENT PRIMARY KEY,
      link_id INT NOT NULL,
      motivo VARCHAR(40) NOT NULL,
      ip VARCHAR(45) NULL,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_denuncias_link (link_id)
    )
  `);

  if (!(await tabelaExiste('saques'))) {
    await db.query(`
      CREATE TABLE saques (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT NOT NULL,
        valor DECIMAL(10,2) NOT NULL,
        tipo_pix VARCHAR(30) NOT NULL,
        chave_pix VARCHAR(160) NOT NULL,
        titular VARCHAR(120) NOT NULL,
        status ENUM('pendente', 'aprovado', 'pago', 'recusado') NOT NULL DEFAULT 'pendente',
        observacao VARCHAR(255) NULL,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_saques_usuario (usuario_id)
      )
    `);
  }

  // Estrutura compartilhada com o painel admin (verificado, níveis, selos, comunicados, configurações)
  await require('./esquema').garantirEsquema();
  // Publica os valores do .env nas configurações (só quando ainda estão vazias), para o painel admin poder ver e alterar
  await require('./configuracoes').semear({
    ecpm: process.env.ECPM_REAL || process.env.ECPM_BASE,
    saque_minimo: process.env.SAQUE_MINIMO,
    indicacao_percentual: process.env.INDICACAO_PERCENTUAL
  });
  // Aplica uma única vez o novo saque mínimo de R$ 6 (depois o painel admin continua mandando)
  const [marca] = await db.query("INSERT IGNORE INTO configuracoes (chave, valor) VALUES ('migracao_saque_6', '1')");
  if (marca.affectedRows) {
    await db.query("INSERT INTO configuracoes (chave, valor) VALUES ('saque_minimo', '6') ON DUPLICATE KEY UPDATE valor = '6'");
  }
}

module.exports = inicializarBanco;
