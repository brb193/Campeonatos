const { Usuario } = require('../models');
const criarServico = require('./crudService');

module.exports = criarServico(Usuario);
