const express = require('express');
const router = express.Router();
const db = require('../db');
const autenticar = require('../middleware/auth');

// Avisos do usuário + comunicados para todos (usuario_id NULL, enviados pelo painel admin).
// ?todos=1 devolve as últimas 20 (lidas e não lidas) para o sino de notificações.
// Comunicados antigos, de antes de a conta existir, não aparecem.
router.get('/', autenticar, async (req, res) => {
  try {
    const todos = req.query.todos === '1';
    const [rows] = await db.query(
      `SELECT * FROM (
         SELECT a.id, a.titulo, a.mensagem, a.tipo, a.criado_em,
                CASE WHEN a.usuario_id IS NULL
                     THEN (SELECT COUNT(*) FROM avisos_lidos l WHERE l.aviso_id = a.id AND l.usuario_id = ?)
                     ELSE a.lido END AS lido
           FROM avisos_usuario a
          WHERE a.usuario_id = ?
             OR (a.usuario_id IS NULL AND a.criado_em >= (SELECT u.criado_em FROM usuarios u WHERE u.id = ?))
       ) t ${todos ? '' : 'WHERE t.lido = 0'} ORDER BY t.id DESC LIMIT ${todos ? 20 : 10}`,
      [req.usuario.id, req.usuario.id, req.usuario.id]
    );
    res.json({ avisos: rows.map((a) => ({ ...a, lido: Number(a.lido) ? 1 : 0 })) });
  } catch (err) { console.error('Avisos:', err.message); res.json({ avisos: [] }); }
});

router.post('/lido-todos', autenticar, async (req, res) => {
  try {
    await db.query('UPDATE avisos_usuario SET lido = 1 WHERE usuario_id = ?', [req.usuario.id]);
    await db.query(
      'INSERT IGNORE INTO avisos_lidos (aviso_id, usuario_id) SELECT a.id, ? FROM avisos_usuario a WHERE a.usuario_id IS NULL',
      [req.usuario.id]
    );
    res.json({ sucesso: true });
  } catch (err) { console.error('Avisos:', err.message); res.json({ sucesso: false }); }
});

router.post('/:id/lido', autenticar, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.query('UPDATE avisos_usuario SET lido = 1 WHERE id = ? AND usuario_id = ?', [id, req.usuario.id]);
    await db.query(
      'INSERT IGNORE INTO avisos_lidos (aviso_id, usuario_id) SELECT a.id, ? FROM avisos_usuario a WHERE a.id = ? AND a.usuario_id IS NULL',
      [req.usuario.id, id]
    );
    res.json({ sucesso: true });
  } catch (_) { res.json({ sucesso: false }); }
});

module.exports = router;
