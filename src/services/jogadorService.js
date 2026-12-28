const { Jogador, Equipe } = require('../models');
const criarServico = require('./crudService');

const servico = criarServico(Jogador, {
  include: () => [{ model: Equipe, as: 'equipe', attributes: ['id', 'nome', 'escudo_url', 'capitao_id'] }],
  listarPara: async (usuario, where = {}) => {
    if (usuario.perfil !== 'CAPITAO') return servico.listar(where);
    const equipes = await Equipe.findAll({ where: { capitao_id: usuario.id }, attributes: ['id'] });
    return servico.listar({ ...where, equipe_id: equipes.map((e) => e.id) });
  },
});

module.exports = servico;
