const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: process.env.ENV_FILE || path.join(__dirname, '.env') });

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  // MySQL 8 com sha256_password: prefira TLS. A recuperação da chave RSA
  // só é habilitada explicitamente para ambientes locais controlados.
  ...(String(process.env.DB_SSL || '').toLowerCase() === 'true'
    ? { ssl: { rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false' } }
    : {}),
  ...(String(process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL || '').toLowerCase() === 'true'
    ? { allowPublicKeyRetrieval: true }
    : {})
});

module.exports = pool;
