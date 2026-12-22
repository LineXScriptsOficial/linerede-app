// Envio de e-mails (recuperação de senha). Configure SMTP_USER e SMTP_PASS no .env.
// Com Gmail: SMTP_USER = seu Gmail e SMTP_PASS = "senha de app" (não é a senha normal da conta).
const nodemailer = require('nodemailer');

let transporter = null;

function configurado() {
  return !!(String(process.env.SMTP_USER || '').trim() && String(process.env.SMTP_PASS || '').trim());
}

function obter() {
  if (!configurado()) return null;
  if (!transporter) {
    const host = String(process.env.SMTP_HOST || 'smtp.gmail.com').trim();
    const port = parseInt(process.env.SMTP_PORT || '465', 10);
    let pass = String(process.env.SMTP_PASS);
    // A senha de app do Gmail é exibida com espaços; eles não fazem parte da senha
    if (/gmail\.com$/i.test(host)) pass = pass.replace(/\s+/g, '');
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user: String(process.env.SMTP_USER).trim(), pass }
    });
  }
  return transporter;
}

async function enviar({ para, assunto, html, texto }) {
  const t = obter();
  if (!t) throw new Error('SMTP não configurado');
  const remetente = String(process.env.MAIL_FROM || '').trim() || `Line Rede <${String(process.env.SMTP_USER).trim()}>`;
  return t.sendMail({ from: remetente, to: para, subject: assunto, html, text: texto });
}

module.exports = { configurado, enviar };
