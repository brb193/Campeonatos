const { InscricaoCampeonato, Campeonato, Equipe } = require('../models');
const criarServico = require('./crudService');

module.exports = criarServico(InscricaoCampeonato, {
  include: () => [
    { model: Campeonato, as: 'campeonato', attributes: ['id', 'nome', 'status'] },
    { model: Equipe, as: 'equipe', attributes: ['id', 'nome', 'capitao_id'] },
  ],
  filtrarCampos: (usuario, dados) =>
    usuario.perfil === 'CAPITAO'
      ? { campeonato_id: dados.campeonato_id, equipe_id: dados.equipe_id, status: 'PENDENTE', pontos: 0 }
      : dados,
});
