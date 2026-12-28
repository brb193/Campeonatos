const { Campeonato, Modalidade } = require('../models');
const criarServico = require('./crudService');
const { HttpError } = require('../utils/erros');

module.exports = criarServico(Campeonato, {
  include: () => [{ model: Modalidade, as: 'modalidade', attributes: ['id', 'nome'] }],
  validar: async (dados) => {
    if (dados.data_inicio && dados.data_fim && dados.data_fim < dados.data_inicio) {
      throw new HttpError(400, 'A data de fim não pode ser anterior à data de início.');
    }
  },
});
