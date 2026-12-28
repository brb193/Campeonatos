const { Equipe, Usuario } = require('../models');
const criarServico = require('./crudService');

module.exports = criarServico(Equipe, {
  include: () => [{ model: Usuario, as: 'capitao', attributes: ['id', 'nome'] }],
  filtrarCampos: (usuario, dados) =>
    usuario.perfil === 'CAPITAO' ? { ...dados, capitao_id: usuario.id } : dados,
});
