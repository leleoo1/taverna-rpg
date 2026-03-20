// routes/auth.js — Cadastro, login e verificação de sessão
const express = require('express');
const router  = express.Router();
const crypto  = require('crypto');
const { pool } = require('../db');

function hashSenha(senha) {
  return crypto.createHash('sha256').update(senha + 'taverna_salt_2024').digest('hex');
}

function gerarToken() {
  return crypto.randomBytes(48).toString('hex');
}

// POST /auth/cadastro
router.post('/cadastro', async (req, res) => {
  const { username, senha } = req.body;
  if (!username || !senha) return res.status(400).json({ erro: 'Usuário e senha obrigatórios.' });
  if (username.length < 3) return res.status(400).json({ erro: 'Usuário deve ter ao menos 3 caracteres.' });
  if (senha.length < 4)    return res.status(400).json({ erro: 'Senha deve ter ao menos 4 caracteres.' });

  try {
    await pool.query(
      'INSERT INTO usuarios (username, senha_hash) VALUES ($1, $2)',
      [username.trim(), hashSenha(senha)]
    );
    // Já loga após cadastro
    const token = gerarToken();
    await pool.query(
      'INSERT INTO sessoes_login (token, username) VALUES ($1, $2)',
      [token, username.trim()]
    );
    res.json({ mensagem: 'Conta criada!', token, username: username.trim() });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ erro: 'Este usuário já existe.' });
    console.error(err);
    res.status(500).json({ erro: 'Erro ao criar conta.' });
  }
});

// POST /auth/login
router.post('/login', async (req, res) => {
  const { username, senha } = req.body;
  if (!username || !senha) return res.status(400).json({ erro: 'Usuário e senha obrigatórios.' });

  try {
    const { rows } = await pool.query(
      'SELECT * FROM usuarios WHERE username = $1 AND senha_hash = $2',
      [username.trim(), hashSenha(senha)]
    );
    if (rows.length === 0) return res.status(401).json({ erro: 'Usuário ou senha incorretos.' });

    const token = gerarToken();
    await pool.query(
      'INSERT INTO sessoes_login (token, username) VALUES ($1, $2)',
      [token, username.trim()]
    );
    res.json({ mensagem: 'Login realizado!', token, username: username.trim() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao fazer login.' });
  }
});

// POST /auth/verificar — verifica token e retorna username
router.post('/verificar', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ erro: 'Token obrigatório.' });

  try {
    const { rows } = await pool.query(
      'SELECT username FROM sessoes_login WHERE token = $1 AND expira_em > NOW()',
      [token]
    );
    if (rows.length === 0) return res.status(401).json({ erro: 'Sessão expirada.' });
    res.json({ username: rows[0].username });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao verificar sessão.' });
  }
});

// POST /auth/logout
router.post('/logout', async (req, res) => {
  const { token } = req.body;
  if (token) await pool.query('DELETE FROM sessoes_login WHERE token = $1', [token]).catch(()=>{});
  res.json({ mensagem: 'Logout realizado.' });
});

module.exports = router;
