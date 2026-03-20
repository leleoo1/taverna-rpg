require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { inicializarBanco } = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/auth',       require('./routes/auth'));
app.use('/salas',      require('./routes/salas'));
app.use('/personagem', require('./routes/personagem'));
app.use('/notas',      require('./routes/notas'));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'rpg-helper.html'));
});

inicializarBanco()
  .then(() => app.listen(PORT, () => console.log(`\n⚔  Taverna RPG em http://localhost:${PORT}\n`)))
  .catch(err => { console.error('Falha no banco:', err.message); process.exit(1); });
