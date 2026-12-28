require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const SequelizeStore = require('connect-session-sequelize')(session.Store);
const swaggerUi = require('swagger-ui-express');
const webRoutes = require('./routes/web');
const apiRoutes = require('./routes/api');
const gerarEspecificacao = require('./docs/swagger');
const csrf = require('./middlewares/csrf');
const menu = require('./config/menu');
const visual = require('./utils/visual');
const salvarAntesDeRedirecionar = require('./middlewares/salvarAntesDeRedirecionar');
const { sequelize } = require('./models');
const { HttpError } = require('./utils/erros');

const PRODUCAO = process.env.NODE_ENV === 'production';
const DURACAO_SESSAO = 1000 * 60 * 60 * 8;

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
Object.assign(app.locals, visual, { menuDe: (perfil) => menu[perfil] ?? [] });

// Na hospedagem, a aplicação fica atrás de um proxy HTTPS.
if (PRODUCAO) app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'https:'],
        'upgrade-insecure-requests': PRODUCAO ? [] : null,
      },
    },
    strictTransportSecurity: PRODUCAO,
  })
);
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const especificacao = gerarEspecificacao();
app.get('/api-docs.json', (req, res) => res.json(especificacao));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(especificacao, { customSiteTitle: 'API Rodada' }));
app.use(apiRoutes);
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

const sessoes = new SequelizeStore({ db: sequelize, table: 'Sessao', expiration: DURACAO_SESSAO });
app.locals.sessoes = sessoes;

app.use(
  session({
    store: sessoes,
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: PRODUCAO, maxAge: DURACAO_SESSAO },
  })
);

app.use(salvarAntesDeRedirecionar);

app.use((req, res, next) => {
  res.locals.titulo = 'Rodada';
  res.locals.caminho = req.path;
  res.locals.usuarioLogado = req.session.usuario || null;
  res.locals.flash = req.session.flash;
  delete req.session.flash;
  next();
});

app.use(csrf);
app.use(webRoutes);

app.use((req, res) =>
  res.status(404).render('erro', { titulo: 'Não encontrado', mensagem: 'Página não encontrada.' })
);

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
