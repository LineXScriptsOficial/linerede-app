const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const crypto = require('crypto');
const autenticar = require('../middleware/auth');
const cfg = require('../config');
const mailer = require('../mailer');
const seguranca = require('../security');

const RESET_VALIDADE_MIN = 60;
const AVATAR_MAX_CHARS = 300000;
const AVATAR_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function escaparHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}

function limparTelefone(tel) {
  return String(tel || '').replace(/\D/g, '');
}

function normalizarUrlTrafego(url) {
  const txt = String(url || '').trim();
  if (!txt) return '';
  if (/^https?:\/\//i.test(txt)) return txt;
  return 'https://' + txt;
}

// Dados do usuário logado
router.get('/me', autenticar, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, nome, email, telefone, fonte_trafego, tipo_pix, chave_pix, saldo, avatar, criado_em FROM usuarios WHERE id = ?',
      [req.usuario.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }
    res.json({ usuario: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar perfil.' });
  }
});

// Cadastro com telefone e fonte de tráfego obrigatórios
router.post('/cadastro', async (req, res) => {
  const nome = (req.body.nome || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const senha = req.body.senha || '';
  const telefoneDigitos = limparTelefone(req.body.telefone);
  const fonteTrafego = normalizarUrlTrafego(req.body.fonte_trafego);

  if (!nome || !email || !senha || !telefoneDigitos || !fonteTrafego) {
    return res.status(400).json({
      erro: 'Preencha nome, e-mail, WhatsApp/telefone, link da fonte de tráfego e senha.'
    });
  }

  // Aceite da Política de Privacidade e dos Termos é obrigatório
  if (req.body.aceite_privacidade !== true) {
    return res.status(400).json({
      erro: 'Para criar a conta é preciso aceitar a Política de Privacidade e os Termos de Uso.'
    });
  }

  if (telefoneDigitos.length < 10 || telefoneDigitos.length > 15) {
    return res.status(400).json({
      erro: 'Informe um número de telefone/WhatsApp válido com DDD (ex: 71982163932).'
    });
  }

  try {
    const parsed = new URL(fonteTrafego);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return res.status(400).json({ erro: 'Informe uma URL válida para sua fonte de tráfego.' });
    }
  } catch {
    return res.status(400).json({
      erro: 'URL da fonte de tráfego inválida. Ex.: https://youtube.com/@seucanal ou https://seusite.com'
    });
  }

  if (senha.length < 6) {
    return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });
  }

  try {
    const [existe] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existe.length > 0) {
      return res.status(400).json({ erro: 'Este e-mail já está cadastrado.' });
    }

    const hash = await bcrypt.hash(senha, 10);
    const [resultado] = await db.query(
      'INSERT INTO usuarios (nome, email, senha_hash, telefone, fonte_trafego) VALUES (?, ?, ?, ?, ?)',
      [nome, email, hash, telefoneDigitos, fonteTrafego]
    );

    const token = jwt.sign(
      { id: resultado.insertId, nome, email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.cookie('token', token, cookieOptions());
    res.json({ sucesso: true, redirect: '/dashboard.html' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro no servidor ao criar conta.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const senha = req.body.senha || '';

  if (!email || !senha) {
    return res.status(400).json({ erro: 'Informe e-mail e senha.' });
  }

  try {
    const [usuarios] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    if (usuarios.length === 0) {
      return res.status(400).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const usuario = usuarios[0];
    const senhaOk = await bcrypt.compare(senha, usuario.senha_hash);
    if (!senhaOk) {
      return res.status(400).json({ erro: 'E-mail ou senha incorretos.' });
    }
    if (usuario.status === 'bloqueado') {
      return res.status(403).json({ erro: 'Conta bloqueada.' + (usuario.motivo_bloqueio ? ' Motivo: ' + usuario.motivo_bloqueio : '') + ' Entre em contato com o suporte.' });
    }

    const token = jwt.sign(
      { id: usuario.id, nome: usuario.nome, email: usuario.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.cookie('token', token, cookieOptions());
    res.json({ sucesso: true, redirect: '/dashboard.html' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro no servidor.' });
  }
});

// Atualizar perfil, telefone, origem de tráfego e PIX padrão
router.put('/perfil', autenticar, async (req, res) => {
  const nome = (req.body.nome || '').trim();
  const telefoneDigitos = limparTelefone(req.body.telefone);
  const fonteTrafego = req.body.fonte_trafego ? normalizarUrlTrafego(req.body.fonte_trafego) : null;
  const tipoPix = (req.body.tipo_pix || '').trim() || null;
  const chavePix = (req.body.chave_pix || '').trim() || null;

  if (!nome || nome.length < 2) {
    return res.status(400).json({ erro: 'Informe um nome válido.' });
  }
  if (telefoneDigitos && (telefoneDigitos.length < 10 || telefoneDigitos.length > 15)) {
    return res.status(400).json({ erro: 'Número de telefone inválido.' });
  }
  if (fonteTrafego) {
    try {
      const parsed = new URL(fonteTrafego);
      if (!parsed.hostname || !parsed.hostname.includes('.')) {
        return res.status(400).json({ erro: 'URL de tráfego inválida.' });
      }
    } catch {
      return res.status(400).json({ erro: 'URL de tráfego inválida.' });
    }
  }

  try {
    await db.query(
      `UPDATE usuarios
       SET nome = ?,
           telefone = COALESCE(?, telefone),
           fonte_trafego = COALESCE(?, fonte_trafego),
           tipo_pix = COALESCE(?, tipo_pix),
           chave_pix = COALESCE(?, chave_pix)
       WHERE id = ?`,
      [nome, telefoneDigitos || null, fonteTrafego, tipoPix, chavePix, req.usuario.id]
    );
    res.json({ sucesso: true, nome });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar perfil.' });
  }
});

// Foto de perfil: recebe a imagem já reduzida pelo navegador (data URL) ou null para remover
router.put('/avatar', autenticar, async (req, res) => {
  const avatar = req.body ? req.body.avatar : undefined;

  if (avatar !== null) {
    if (typeof avatar !== 'string' || avatar.length > AVATAR_MAX_CHARS || !AVATAR_REGEX.test(avatar)) {
      return res.status(400).json({ erro: 'Imagem inválida. Envie uma foto JPG, PNG ou WEBP.' });
    }
  }

  try {
    await db.query('UPDATE usuarios SET avatar = ? WHERE id = ?', [avatar, req.usuario.id]);
    res.json({ sucesso: true, avatar });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao salvar a foto de perfil.' });
  }
});

// Esqueci a senha: envia um link de redefinição para o e-mail da conta
router.post('/esqueci-senha', async (req, res) => {
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  const RESPOSTA = {
    sucesso: true,
    mensagem: 'Se este e-mail tiver uma conta, enviamos um link para redefinir a senha. Confira também a caixa de spam.'
  };

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ erro: 'Informe um e-mail válido.' });
  }
  if (!seguranca.limitar('reset-ip:' + (req.ip || ''), 8, 60 * 60 * 1000) ||
      !seguranca.limitar('reset-email:' + email, 3, 60 * 60 * 1000)) {
    return res.status(429).json({ erro: 'Muitas tentativas. Aguarde um pouco e tente de novo.' });
  }
  if (!mailer.configurado()) {
    console.error('Recuperação de senha: SMTP_USER e SMTP_PASS não estão configurados no .env');
    return res.status(503).json({ erro: 'A recuperação por e-mail está indisponível no momento. Fale com o suporte.' });
  }

  try {
    const [rows] = await db.query('SELECT id, nome, status FROM usuarios WHERE email = ?', [email]);
    // A resposta é a mesma exista ou não a conta, para não revelar quais e-mails estão cadastrados
    if (rows.length === 0 || rows[0].status === 'bloqueado') return res.json(RESPOSTA);

    const usuario = rows[0];
    const token = crypto.randomBytes(32).toString('hex');
    await db.query(
      'UPDATE usuarios SET reset_token_hash = ?, reset_expira = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE id = ?',
      [hashToken(token), RESET_VALIDADE_MIN, usuario.id]
    );

    const link = `${cfg.baseUrl(req)}/redefinir-senha.html?token=${token}`;
    const nome = escaparHtml(String(usuario.nome || '').split(' ')[0]);
    await mailer.enviar({
      para: email,
      assunto: 'Redefinir sua senha - Line Rede',
      texto: `Olá, ${usuario.nome || ''}!\n\nRecebemos um pedido para redefinir a senha da sua conta na Line Rede.\nAbra o link abaixo para criar uma nova senha (válido por ${RESET_VALIDADE_MIN} minutos):\n\n${link}\n\nSe não foi você, ignore este e-mail. Sua senha continua a mesma.`,
      html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111;">
  <h2 style="margin:0 0 12px;">Redefinir senha</h2>
  <p>Olá, ${nome}!</p>
  <p>Recebemos um pedido para redefinir a senha da sua conta na <strong>Line Rede</strong>. Clique no botão abaixo para criar uma nova senha.</p>
  <p style="margin:24px 0;"><a href="${link}" style="background:#000;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold;display:inline-block;">Redefinir minha senha</a></p>
  <p style="font-size:13px;color:#555;">O link vale por ${RESET_VALIDADE_MIN} minutos. Se o botão não abrir, copie este endereço no navegador:<br><span style="word-break:break-all;">${link}</span></p>
  <p style="font-size:13px;color:#555;">Se não foi você, ignore este e-mail. Sua senha continua a mesma.</p>
</div>`
    });

    res.json(RESPOSTA);
  } catch (err) {
    console.error('Recuperação de senha:', err.message);
    res.status(500).json({ erro: 'Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos.' });
  }
});

// Confere se o link de redefinição ainda vale (usado ao abrir a página)
router.get('/redefinir-senha/validar', async (req, res) => {
  const token = String(req.query.token || '');
  if (!/^[a-f0-9]{64}$/.test(token)) return res.json({ valido: false });
  try {
    const [rows] = await db.query(
      'SELECT id FROM usuarios WHERE reset_token_hash = ? AND reset_expira > NOW()',
      [hashToken(token)]
    );
    res.json({ valido: rows.length > 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro no servidor.' });
  }
});

// Grava a nova senha. O link só funciona uma vez.
router.post('/redefinir-senha', async (req, res) => {
  const token = String((req.body && req.body.token) || '');
  const senha = String((req.body && req.body.senha) || '');
  const LINK_INVALIDO = 'Este link é inválido ou já expirou. Peça um novo em "Esqueci minha senha".';

  if (!seguranca.limitar('reset-novo:' + (req.ip || ''), 15, 60 * 60 * 1000)) {
    return res.status(429).json({ erro: 'Muitas tentativas. Aguarde um pouco e tente de novo.' });
  }
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ erro: LINK_INVALIDO });
  if (senha.length < 6) return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });

  try {
    const hash = await bcrypt.hash(senha, 10);
    const [resultado] = await db.query(
      `UPDATE usuarios
       SET senha_hash = ?, reset_token_hash = NULL, reset_expira = NULL
       WHERE reset_token_hash = ? AND reset_expira > NOW()`,
      [hash, hashToken(token)]
    );
    if (resultado.affectedRows === 0) return res.status(400).json({ erro: LINK_INVALIDO });
    res.clearCookie('token');
    res.json({ sucesso: true, redirect: '/login.html' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro no servidor ao redefinir a senha.' });
  }
});

// Logout
router.get('/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/login.html');
});

module.exports = router;
