const express = require('express');
const authJwt = require('../middlewares/authJwt');
const checkRole = require('../middlewares/checkRole');
const checkDono = require('../middlewares/checkDono');
const limiteLogin = require('../middlewares/limiteLogin');
const entidades = require('../config/entidades');
const criarApiController = require('../controllers/apiController');
const authApiController = require('../controllers/authApiController');

const router = express.Router();
const T = ['ADMIN', 'CAPITAO', 'ARBITRO'];

const acesso = (perfis) => [authJwt, checkRole(perfis)];

router.post('/api/v1/auth/login', limiteLogin, authApiController.login);

Object.values(entidades).forEach((config) => {
  const ctrl = criarApiController(config, entidades);
  const base = `/api/v1${config.rota}`;

  router.get(base, acesso(config.perfisLeitura), ctrl.listar);
  router.post(base, acesso(config.perfisCriacao), checkDono(config, 'criar'), ctrl.criar);
  router.get(`${base}/:id(\\d+)`, acesso(config.perfisLeitura), checkDono(config, 'ler'), ctrl.buscar);
  router.put(`${base}/:id(\\d+)`, acesso(config.perfisEdicao), checkDono(config, 'editar'), ctrl.atualizar);
  router.delete(`${base}/:id(\\d+)`, acesso(config.perfisExclusao), checkDono(config, 'excluir'), ctrl.remover);
});

const ctrlJogadores = criarApiController(entidades.jogadores, entidades);
router.get('/api/v1/equipes/:id(\\d+)/jogadores', acesso(T), ctrlJogadores.elenco);

module.exports = router;
