const express = require('express');
const authSession = require('../middlewares/authSession');
const checkRole = require('../middlewares/checkRole');
const checkDono = require('../middlewares/checkDono');
const limiteLogin = require('../middlewares/limiteLogin');
const entidades = require('../config/entidades');
const criarCrudController = require('../controllers/crudController');
const authController = require('../controllers/authController');

const router = express.Router();

router.get('/login', authController.formularioLogin);
router.post('/login', limiteLogin, authController.login);
router.post('/logout', authSession, authController.logout);
router.get('/', authSession, authController.inicio);

const acesso = (perfis) => [authSession, checkRole(perfis)];

const ctrlJogadores = criarCrudController(entidades.jogadores, entidades);
router.get('/equipes/:id/jogadores', acesso(entidades.equipes.perfisLeitura), ctrlJogadores.elenco);

Object.values(entidades).forEach((config) => {
  const ctrl = criarCrudController(config, entidades);
  const base = config.rota;

  router.get(base, acesso(config.perfisLeitura), ctrl.lista);
  router.get(`${base}/novo`, acesso(config.perfisCriacao), ctrl.formularioNovo);
  router.post(base, acesso(config.perfisCriacao), checkDono(config, 'criar'), ctrl.criar);
  router.get(`${base}/:id/editar`, acesso(config.perfisEdicao), checkDono(config, 'editar'), ctrl.formularioEdicao);
  router.post(`${base}/:id`, acesso(config.perfisEdicao), checkDono(config, 'editar'), ctrl.atualizar);
  router.post(`${base}/:id/excluir`, acesso(config.perfisExclusao), checkDono(config, 'excluir'), ctrl.excluir);
});

module.exports = router;
