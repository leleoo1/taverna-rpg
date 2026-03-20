// routes/personagem.js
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

// GET /personagem/:codigo
router.get('/:codigo', async (req, res) => {
  try {
    const sala = await getSala(req.params.codigo);
    if (!sala) return res.status(404).json({ erro:'Sala não encontrada.' });
    const { rows } = await pool.query(
      'SELECT * FROM personagens WHERE sala_id=$1 ORDER BY atualizado_em DESC',[sala.id]
    );
    res.json(rows);
  } catch(err) { res.status(500).json({ erro:'Erro ao listar.' }); }
});

// GET /personagem/:codigo/:username
router.get('/:codigo/:username', async (req, res) => {
  try {
    const sala = await getSala(req.params.codigo);
    if (!sala) return res.status(404).json({ erro:'Sala não encontrada.' });
    const { rows } = await pool.query(
      'SELECT * FROM personagens WHERE sala_id=$1 AND username=$2',[sala.id, req.params.username]
    );
    if (!rows.length) return res.status(404).json({ erro:'Personagem não encontrado.' });
    res.json(rows[0]);
  } catch(err) { res.status(500).json({ erro:'Erro ao buscar.' }); }
});

// POST /personagem/:codigo
router.post('/:codigo', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  const username = await verificarToken(token);
  if (!username) return res.status(401).json({ erro:'Não autenticado.' });

  const { username_alvo, nome, raca, classe, nivel, background, alinhamento, idiomas, tracos, atributos } = req.body;

  try {
    const sala = await getSala(req.params.codigo);
    if (!sala) return res.status(404).json({ erro:'Sala não encontrada.' });

    const isMestre = sala.mestre === username;
    const alvo = isMestre && username_alvo ? username_alvo : username;

    if (!isMestre && username_alvo && username_alvo !== username)
      return res.status(403).json({ erro:'Apenas o mestre pode editar fichas alheias.' });

    const { rows } = await pool.query(`
      INSERT INTO personagens (sala_id,username,nome,raca,classe,nivel,background,alinhamento,idiomas,tracos,atributos,atualizado_em)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW())
      ON CONFLICT (sala_id,username) DO UPDATE SET
        nome=EXCLUDED.nome,raca=EXCLUDED.raca,classe=EXCLUDED.classe,
        nivel=EXCLUDED.nivel,background=EXCLUDED.background,
        alinhamento=EXCLUDED.alinhamento,idiomas=EXCLUDED.idiomas,
        tracos=EXCLUDED.tracos,atributos=EXCLUDED.atributos,atualizado_em=NOW()
      RETURNING *
    `,[sala.id,alvo,nome,raca,classe,nivel||1,background,alinhamento,idiomas,tracos,JSON.stringify(atributos||{})]);

    res.json({ mensagem:'Salvo!', personagem:rows[0] });
  } catch(err) {
    console.error(err);
    res.status(500).json({ erro:'Erro ao salvar.' });
  }
});

module.exports = router;
