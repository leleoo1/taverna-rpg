// routes/notas.js
const express = require('express');
const router  = express.Router();
const { pool } = require('../db');

async function verificarToken(token) {
  if (!token) return null;
  const { rows } = await pool.query(
    'SELECT username FROM sessoes_login WHERE token=$1 AND expira_em>NOW()', [token]
  );
  return rows[0]?.username || null;
}

async function getSala(codigo) {
  const { rows } = await pool.query('SELECT * FROM salas WHERE codigo=$1',[codigo.toUpperCase()]);
  return rows[0]||null;
}

router.get('/:codigo/:username', async (req, res) => {
  try {
    const sala = await getSala(req.params.codigo);
    if (!sala) return res.status(404).json({ erro:'Sala não encontrada.' });
    const { rows } = await pool.query(
      'SELECT * FROM notas WHERE sala_id=$1 AND username=$2',[sala.id, req.params.username]
    );
    res.json(rows[0]||{ texto:'' });
  } catch(err) { res.status(500).json({ erro:'Erro ao buscar notas.' }); }
});

router.post('/:codigo/:username', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  const username = await verificarToken(token);
  if (!username) return res.status(401).json({ erro:'Não autenticado.' });

  try {
    const sala = await getSala(req.params.codigo);
    if (!sala) return res.status(404).json({ erro:'Sala não encontrada.' });
    await pool.query(`
      INSERT INTO notas (sala_id,username,texto,atualizado_em) VALUES ($1,$2,$3,NOW())
      ON CONFLICT (sala_id,username) DO UPDATE SET texto=EXCLUDED.texto,atualizado_em=NOW()
    `,[sala.id, req.params.username, req.body.texto||'']);
    res.json({ mensagem:'Notas salvas!' });
  } catch(err) { res.status(500).json({ erro:'Erro ao salvar notas.' }); }
});

module.exports = router;
