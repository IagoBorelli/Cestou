require('dotenv').config();
const path = require('path');
const express = require('express');
const app = require('./app');

const PORT = process.env.PORT || 3001;
const frontendDir = path.resolve(__dirname, '../../frontend');

// Serve arquivos estáticos do frontend em ambiente local
app.use(express.static(frontendDir));

// Fallback SPA para rotas do frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`SmartBuy rodando em http://localhost:${PORT}`);
});