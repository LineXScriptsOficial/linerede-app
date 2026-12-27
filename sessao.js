// Sessão: cookie criptografado (AES-256-GCM) e derrubado quando a senha muda.
const crypto = require('crypto');
const db = require('./db');

const chave = () => crypto.createHash('sha256').update('sessao:' + process.env.JWT_SECRET).digest();
const versao = (hash) => crypto.createHmac('sha256', chave()).update(String(hash)).digest('hex').slice(0, 24);

function criar(usuario, senhaHash, dias) {
  const dados = { id: usuario.id, nome: usuario.nome, email: usuario.email, v: versao(senhaHash), exp: Date.now() + dias * 864e5 };
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', chave(), iv);
  const texto = Buffer.concat([c.update(JSON.stringify(dados), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), texto]).toString('base64url');
}

// Abre o cookie sem consultar o banco. Devolve null se foi alterado ou expirou.
function ler(token) {
  try {
    const b = Buffer.from(String(token || ''), 'base64url');
    if (b.length < 29) return null;
    const d = crypto.createDecipheriv('aes-256-gcm', chave(), b.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(b.subarray(12, 28));
    const dados = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
    return dados.exp > Date.now() ? dados : null;
  } catch (_) { return null; }
}

// Confere também no banco: o usuário existe e a senha é a mesma de quando entrou.
async function validar(token) {
  const dados = ler(token);
  if (!dados) return null;
  const [r] = await db.query('SELECT * FROM usuarios WHERE id = ?', [dados.id]);
  if (!r.length || versao(r[0].senha_hash) !== dados.v) return null;
  return { dados, usuario: r[0] };
}

module.exports = { criar, ler, validar };
