// routes/salas.js
const express = require('express');
const router  = express.Router();
const { pool } = require('../db');

function gerarCodigo() {
  return Math.random().toString(36).substring(2,8).toUpperCase();
}

async function verificarToken(token) {
  if (!token) return null;
  const { rows } = await pool.query(
    'SELECT username FROM sessoes_login WHERE token=$1 AND expira_em>NOW()', [token]
  );
  return rows[0]?.username || null;
}

// POST /salas/criar
router.post('/criar', async (req, res) => {
  const { token, nome, senha } = req.body;
  const username = await verificarToken(token);
  if (!username) return res.status(401).json({ erro: 'Não autenticado.' });
  if (!nome||!senha) return res.status(400).json({ erro: 'Nome e senha obrigatórios.' });

  let codigo;
  for (let i=0;i<10;i++) {
    codigo = gerarCodigo();
    const ex = await pool.query('SELECT id FROM salas WHERE codigo=$1',[codigo]);
    if (!ex.rows.length) break;
  }

  try {
    const { rows } = await pool.query(
      'INSERT INTO salas (codigo,nome,senha,mestre) VALUES ($1,$2,$3,$4) RETURNING *',
      [codigo, nome, senha, username]
    );
    const sala = rows[0];
    await pool.query(
      "INSERT INTO jogadores (sala_id,username,role) VALUES ($1,$2,'mestre')",
      [sala.id, username]
    );
    res.json({ mensagem:'Sala criada!', sala });
  } catch(err) {
    console.error(err);
    res.status(500).json({ erro:'Erro ao criar sala.' });
  }
});

// POST /salas/entrar
router.post('/entrar', async (req, res) => {
  const { token, codigo, senha } = req.body;
  const username = await verificarToken(token);
  if (!username) return res.status(401).json({ erro: 'Não autenticado.' });
  if (!codigo||!senha) return res.status(400).json({ erro: 'Código e senha obrigatórios.' });

  try {
    const { rows } = await pool.query(
      'SELECT * FROM salas WHERE codigo=$1 AND ativa=TRUE', [codigo.toUpperCase()]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Sala não encontrada ou encerrada.' });
    const sala = rows[0];
    if (sala.senha !== senha) return res.status(401).json({ erro: 'Senha incorreta.' });

    const jaExiste = await pool.query(
      'SELECT role FROM jogadores WHERE sala_id=$1 AND username=$2', [sala.id, username]
    );
    let role = 'jogador';
    if (jaExiste.rows.length) {
      role = jaExiste.rows[0].role;
    } else {
      await pool.query(
        "INSERT INTO jogadores (sala_id,username,role) VALUES ($1,$2,'jogador')",
        [sala.id, username]
      );
    }
    res.json({ mensagem:'Entrou na sala!', sala, role });
  } catch(err) {
    console.error(err);
    res.status(500).json({ erro:'Erro ao entrar na sala.' });
  }
});

// GET /salas/minhas — salas que o usuário participa
router.get('/minhas', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  const username = await verificarToken(token);
  if (!username) return res.status(401).json({ erro: 'Não autenticado.' });

  try {
    const { rows } = await pool.query(`
      SELECT s.*, j.role FROM salas s
      JOIN jogadores j ON j.sala_id = s.id
      WHERE j.username = $1 AND s.ativa = TRUE
      ORDER BY s.criado_em DESC
    `, [username]);
    res.json(rows);
  } catch(err) {
    console.error(err);
    res.status(500).json({ erro:'Erro ao buscar salas.' });
  }
});

// GET /salas/:codigo
router.get('/:codigo', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM salas WHERE codigo=$1', [req.params.codigo.toUpperCase()]
    );
    if (!rows.length) return res.status(404).json({ erro:'Sala não encontrada.' });
    const sala = rows[0];
    const jogadores = await pool.query(
      'SELECT username, role, entrou_em FROM jogadores WHERE sala_id=$1 ORDER BY entrou_em',
      [sala.id]
    );
    res.json({ ...sala, jogadores: jogadores.rows });
  } catch(err) {
    console.error(err);
    res.status(500).json({ erro:'Erro ao buscar sala.' });
  }
});

// DELETE /salas/:codigo/expulsar/:username
router.delete('/:codigo/expulsar/:alvo', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  const username = await verificarToken(token);
  if (!username) return res.status(401).json({ erro:'Não autenticado.' });

  try {
    const { rows } = await pool.query('SELECT * FROM salas WHERE codigo=$1',[req.params.codigo.toUpperCase()]);
    if (!rows.length) return res.status(404).json({ erro:'Sala não encontrada.' });
    const sala = rows[0];
    if (sala.mestre !== username) return res.status(403).json({ erro:'Apenas o mestre pode expulsar.' });
    if (req.params.alvo === username) return res.status(400).json({ erro:'Mestre não pode se expulsar.' });

    await pool.query('DELETE FROM jogadores WHERE sala_id=$1 AND username=$2',[sala.id, req.params.alvo]);
    await pool.query('DELETE FROM personagens WHERE sala_id=$1 AND username=$2',[sala.id, req.params.alvo]);
    res.json({ mensagem:`${req.params.alvo} foi expulso.` });
  } catch(err) {
    console.error(err);
    res.status(500).json({ erro:'Erro ao expulsar.' });
  }
});

// PATCH /salas/:codigo/encerrar
router.patch('/:codigo/encerrar', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  const username = await verificarToken(token);
  if (!username) return res.status(401).json({ erro:'Não autenticado.' });

  try {
    const { rows } = await pool.query('SELECT * FROM salas WHERE codigo=$1',[req.params.codigo.toUpperCase()]);
    if (!rows.length) return res.status(404).json({ erro:'Sala não encontrada.' });
    if (rows[0].mestre !== username) return res.status(403).json({ erro:'Apenas o mestre pode encerrar.' });
    await pool.query('UPDATE salas SET ativa=FALSE WHERE id=$1',[rows[0].id]);
    res.json({ mensagem:'Sessão encerrada.' });
  } catch(err) {
    console.error(err);
    res.status(500).json({ erro:'Erro ao encerrar.' });
  }
});

module.exports = router;
