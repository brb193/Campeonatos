require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const swaggerUi = require('swagger-ui-express');
const webRoutes = require('./routes/web');
const apiRoutes = require('./routes/api');
const gerarEspecificacao = require('./docs/swagger');
const { HttpError } = require('./utils/erros');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const especificacao = gerarEspecificacao();
app.get('/api-docs.json', (req, res) => res.json(especificacao));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(especificacao, { customSiteTitle: 'API Campeonatos' }));
app.use(apiRoutes);

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 8 },
  })
);

app.use((req, res, next) => {
  res.locals.titulo = 'Plataforma de Campeonatos';
  res.locals.usuarioLogado = req.session.usuario || null;
  res.locals.flash = req.session.flash;
  delete req.session.flash;
  next();
});

app.use(webRoutes);

app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ erro: 'Rota não encontrada.' });
  }
  return res.status(404).render('erro', { titulo: 'Não encontrado', mensagem: 'Página não encontrada.' });
});

app.use((err, req, res, next) => {
  let status = 500;
  if (err instanceof HttpError) status = err.status;
  else if (err.type === 'entity.parse.failed') status = 400;
  const mensagem = status === 500 ? 'Erro interno do servidor.' : err.message;
  if (req.originalUrl.startsWith('/api')) {
    return res.status(status).json({ erro: mensagem });
  }
  return res.status(status).render('erro', { titulo: 'Erro', mensagem });
});

module.exports = app;
