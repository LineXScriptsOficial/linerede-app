// Situação da conta do usuário: selo por tempo de casa, nível e verificação.
const express = require('express');
const router = express.Router();
const autenticar = require('../middleware/auth');
const seguranca = require('../security');
const contaServico = require('../contaServico');

router.get('/status', autenticar, async (req, res) => {
  try {
    await contaServico.pagarPremios(req.usuario.id);
    let estado = await contaServico.estado(req.usuario.id);
    if (!estado) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    if (await contaServico.verificarAutomatico(req.usuario.id, estado)) estado = await contaServico.estado(req.usuario.id);
    res.json(estado);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar os dados da conta.' });
  }
});

router.post('/verificacao', autenticar, async (req, res) => {
  if (!seguranca.limitar('verif:' + req.usuario.id, 5, 60 * 60 * 1000)) {
    return res.status(429).json({ erro: 'Muitas tentativas. Aguarde um pouco e tente de novo.' });
  }
  try {
    const r = await contaServico.solicitarVerificacao(req.usuario.id);
    if (!r.ok) return res.status(r.codigo).json({ erro: r.erro });
    res.json({
      sucesso: true,
      verificado: r.verificado,
      mensagem: r.verificado ? 'Sua conta foi verificada!' : 'Pedido enviado. A administração vai analisar sua conta.'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao enviar o pedido de verificação.' });
  }
});

module.exports = router;
