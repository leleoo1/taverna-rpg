# ⚔ Taverna RPG — Backend

Sistema de RPG de mesa com backend próprio em Node.js + PostgreSQL.

---

## Pré-requisitos

- [Node.js](https://nodejs.org) v18 ou superior
- [PostgreSQL](https://www.postgresql.org/download/) instalado e rodando

---

## Instalação

### 1. Instalar dependências
```bash
npm install
```

### 2. Criar o banco de dados no PostgreSQL
Abra o terminal do PostgreSQL (`psql`) e rode:
```sql
CREATE DATABASE taverna_rpg;
```

### 3. Configurar as credenciais
Copie o arquivo de exemplo e edite com seus dados:
```bash
cp .env.example .env
```
Edite o `.env`:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=taverna_rpg
DB_USER=postgres
DB_PASSWORD=sua_senha
PORT=3000
```

> **Dica:** para usar o `.env` automaticamente, instale o pacote `dotenv`:
> ```bash
> npm install dotenv
> ```
> E adicione `require('dotenv').config();` no topo do `server.js`.

### 4. Iniciar o servidor
```bash
# Produção
npm start

# Desenvolvimento (reinicia automático ao salvar)
npm run dev
```

### 5. Abrir no navegador
Acesse: **http://localhost:3000**

---

## Estrutura de arquivos

```
taverna-rpg/
├── server.js          ← Servidor Express principal
├── db.js              ← Conexão PostgreSQL + criação das tabelas
├── routes/
│   ├── personagem.js  ← CRUD de personagens
│   └── notas.js       ← Salvar/carregar notas de sessão
├── public/
│   └── rpg-helper.html ← Frontend (servido pelo Express)
├── package.json
├── .env.example
└── README.md
```

---

## Endpoints da API

| Método | Rota                      | Descrição                        |
|--------|---------------------------|----------------------------------|
| GET    | `/personagem`             | Lista todos os personagens       |
| GET    | `/personagem/:jogador`    | Busca personagem de um jogador   |
| POST   | `/personagem`             | Cria ou atualiza personagem      |
| DELETE | `/personagem/:jogador`    | Remove personagem                |
| GET    | `/notas/:jogador`         | Busca notas de um jogador        |
| POST   | `/notas/:jogador`         | Salva notas de um jogador        |

---

## Hospedagem (opcional)

Para jogar com amigos de dispositivos diferentes, você precisa hospedar o servidor em algum lugar acessível. Opções gratuitas:

- **[Render.com](https://render.com)** — sobe o Node.js e tem PostgreSQL gratuito
- **[Railway.app](https://railway.app)** — simples, PostgreSQL incluso
- **[Fly.io](https://fly.io)** — mais técnico, mas muito poderoso

Basta fazer upload dos arquivos e configurar as variáveis de ambiente no painel da plataforma.
