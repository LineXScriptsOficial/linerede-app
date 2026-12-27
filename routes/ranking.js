const router = require('express').Router();
const db = require('../db');
const autenticar = require('../middleware/auth');
const PAISES = require('../paises');
const conta = require('../conta');
const cfgSite = require('../configuracoes');

router.get('/paises', (req, res) => res.json(PAISES));

let cache = { em: 0, lista: [] };
async function todos() {
  if (Date.now() - cache.em < 60000) return cache.lista;
  const [r] = await db.query(`SELECT u.id, u.nome, u.pais, u.verificado, u.saldo, u.nivel_manual,
      (SELECT COUNT(*) FROM cliques_log c JOIN links lk ON lk.id = c.link_id
        WHERE lk.usuario_id = u.id AND c.concluido = 1 AND c.valido = 1) AS validos,
      COALESCE(SUM(l.cliques),0) AS cliques, COUNT(l.id) AS links
    FROM usuarios u
    LEFT JOIN links l ON l.usuario_id = u.id
    WHERE u.ranking_oculto = 0 AND u.status <> 'bloqueado' AND u.is_admin = 0 AND LOWER(u.email) <> ?
    GROUP BY u.id`,
    [String(process.env.ADMIN_EMAIL || '').trim().toLowerCase()]);
  cache = { em: Date.now(), lista: r };
  return r;
}
const curto = (n) => { const p = String(n).trim().split(/\s+/); return p[0] + (p[1] ? ' ' + p[p.length - 1][0] + '.' : ''); };

router.get('/eu', autenticar, async (req, res) => {
  try {
    const [r] = await db.query('SELECT pais FROM usuarios WHERE id = ?', [req.usuario.id]);
    res.json({ pais: r[0].pais });
  } catch (e) { console.error(e); res.status(500).json({ erro: 'Erro ao carregar o país.' }); }
});

router.put('/pais', autenticar, async (req, res) => {
  const pais = String(req.body.pais || '');
  if (!PAISES[pais]) return res.status(400).json({ erro: 'País inválido.' });
  try {
    await db.query('UPDATE usuarios SET pais = ? WHERE id = ?', [pais, req.usuario.id]);
    cache.em = 0;
    res.json({ sucesso: true });
  } catch (e) { console.error(e); res.status(500).json({ erro: 'Erro ao salvar o país.' }); }
});

// escopo=local: só o país do usuário; escopo=universal: todos
router.get('/lista', autenticar, async (req, res) => {
  try {
    const [me] = await db.query('SELECT pais FROM usuarios WHERE id = ?', [req.usuario.id]);
    let l = await todos();
    if (req.query.escopo !== 'universal') l = l.filter((u) => u.pais === me[0].pais);
    const por = ['saldo', 'cliques', 'links'].includes(req.query.por) ? req.query.por : 'saldo';
    l = [...l].sort((a, b) => Number(b[por]) - Number(a[por]) || a.id - b.id);
    const linha = (u, i) => ({ pos: i + 1, nome: curto(u.nome), pais: u.pais, verificado: !!u.verificado, saldo: Number(u.saldo), nivel: conta.nivel(Number(u.validos), cfgSite.niveis(), u.nivel_manual).nome, cliques: Number(u.cliques), links: Number(u.links), eu: u.id === req.usuario.id });
    const linhas = l.map(linha);
    res.json({ pais: me[0].pais, top: linhas.slice(0, 50), eu: linhas.find((x) => x.eu) || null });
  } catch (e) { console.error(e); res.status(500).json({ erro: 'Erro ao carregar o ranking.' }); }
});
module.exports = router;
