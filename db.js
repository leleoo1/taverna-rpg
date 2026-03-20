require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'taverna_rpg',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '993405244',
});

async function inicializarBanco() {
  const client = await pool.connect();
  try {
    // Usuários — sistema de login
    await client.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id         SERIAL PRIMARY KEY,
        username   VARCHAR(64) NOT NULL UNIQUE,
        senha_hash VARCHAR(256) NOT NULL,
        criado_em  TIMESTAMP DEFAULT NOW()
      );
    `);

    // Sessões de login — token persistente
    await client.query(`
      CREATE TABLE IF NOT EXISTS sessoes_login (
        id         SERIAL PRIMARY KEY,
        token      VARCHAR(128) NOT NULL UNIQUE,
        username   VARCHAR(64) NOT NULL REFERENCES usuarios(username) ON DELETE CASCADE,
        criado_em  TIMESTAMP DEFAULT NOW(),
        expira_em  TIMESTAMP DEFAULT NOW() + INTERVAL '30 days'
      );
    `);

    // Salas de RPG
    await client.query(`
      CREATE TABLE IF NOT EXISTS salas (
        id        SERIAL PRIMARY KEY,
        codigo    VARCHAR(8) NOT NULL UNIQUE,
        nome      VARCHAR(128) NOT NULL,
        senha     VARCHAR(128) NOT NULL,
        mestre    VARCHAR(64) NOT NULL REFERENCES usuarios(username),
        ativa     BOOLEAN DEFAULT TRUE,
        criado_em TIMESTAMP DEFAULT NOW()
      );
    `);

    // Membros de uma sala
    await client.query(`
      CREATE TABLE IF NOT EXISTS jogadores (
        id        SERIAL PRIMARY KEY,
        sala_id   INTEGER NOT NULL REFERENCES salas(id) ON DELETE CASCADE,
        username  VARCHAR(64) NOT NULL REFERENCES usuarios(username) ON DELETE CASCADE,
        role      VARCHAR(16) DEFAULT 'jogador',
        entrou_em TIMESTAMP DEFAULT NOW(),
        UNIQUE(sala_id, username)
      );
    `);

    // Personagens
    await client.query(`
      CREATE TABLE IF NOT EXISTS personagens (
        id            SERIAL PRIMARY KEY,
        sala_id       INTEGER NOT NULL REFERENCES salas(id) ON DELETE CASCADE,
        username      VARCHAR(64) NOT NULL REFERENCES usuarios(username) ON DELETE CASCADE,
        nome          VARCHAR(128),
        raca          VARCHAR(64),
        classe        VARCHAR(64),
        nivel         INTEGER DEFAULT 1,
        background    VARCHAR(128),
        alinhamento   VARCHAR(64),
        idiomas       TEXT,
        tracos        TEXT,
        atributos     JSONB DEFAULT '{}',
        criado_em     TIMESTAMP DEFAULT NOW(),
        atualizado_em TIMESTAMP DEFAULT NOW(),
        UNIQUE(sala_id, username)
      );
    `);

    // Notas
    await client.query(`
      CREATE TABLE IF NOT EXISTS notas (
        id            SERIAL PRIMARY KEY,
        sala_id       INTEGER NOT NULL REFERENCES salas(id) ON DELETE CASCADE,
        username      VARCHAR(64) NOT NULL REFERENCES usuarios(username) ON DELETE CASCADE,
        texto         TEXT DEFAULT '',
        atualizado_em TIMESTAMP DEFAULT NOW(),
        UNIQUE(sala_id, username)
      );
    `);

    console.log('✔ Banco de dados pronto.');
  } finally {
    client.release();
  }
}

module.exports = { pool, inicializarBanco };
