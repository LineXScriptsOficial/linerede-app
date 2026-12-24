const express = require('express');
const router = express.Router();
const db = require('../db');
const autenticar = require('../middleware/auth');

// ?todos=1 devolve as últimas 20 (lidas e não lidas) para o sino de notificações
router.get('/', autenticar, async (req, res) => {
  try {
    const todos = req.query.todos === '1';
    const [rows] = await db.query(
      `SELECT id, titulo, mensagem, tipo, lido, criado_em FROM avisos_usuario WHERE usuario_id = ?${todos ? '' : ' AND lido = 0'} ORDER BY id DESC LIMIT ${todos ? 20 : 10}`,
      [req.usuario.id]
    );
    res.json({ avisos: rows });
  } catch (_) { res.json({ avisos: [] }); }
});

router.post('/lido-todos', autenticar, async (req, res) => {
  try {
    await db.query('UPDATE avisos_usuario SET lido = 1 WHERE usuario_id = ?', [req.usuario.id]);
    res.json({ sucesso: true });
  } catch (_) { res.json({ sucesso: false }); }
});

router.post('/:id/lido', autenticar, async (req, res) => {
  try {
    await db.query('UPDATE avisos_usuario SET lido = 1 WHERE id = ? AND usuario_id = ?', [parseInt(req.params.id, 10), req.usuario.id]);
    res.json({ sucesso: true });
  } catch (_) { res.json({ sucesso: false }); }
});

module.exports = router;
