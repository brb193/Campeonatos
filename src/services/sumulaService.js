const { SumulaEstatistica, Partida, Jogador, Equipe } = require('../models');
const criarServico = require('./crudService');
const { HttpError } = require('../utils/erros');

const servico = criarServico(SumulaEstatistica, {
  include: () => [
    {
      model: Partida,
      as: 'partida',
      include: [
        { model: Equipe, as: 'mandante', attributes: ['id', 'nome', 'escudo_url'] },
        { model: Equipe, as: 'visitante', attributes: ['id', 'nome', 'escudo_url'] },
      ],
    },
    { model: Jogador, as: 'jogador', attributes: ['id', 'nome', 'numero_camisa'] },
  ],
  listarPara: async (usuario, where = {}) => {
    if (usuario.perfil !== 'ARBITRO') return servico.listar(where);
    const partidas = await Partida.findAll({ where: { arbitro_id: usuario.id }, attributes: ['id'] });
    return servico.listar({ ...where, partida_id: partidas.map((p) => p.id) });
  },
  validar: async (dados) => {
    const partida = await Partida.findByPk(dados.partida_id);
    const jogador = await Jogador.findByPk(dados.jogador_id);
    if (!partida || !jogador) {
      throw new HttpError(400, 'Partida ou jogador inválido.');
    }
    const equipesDaPartida = [partida.equipe_mandante_id, partida.equipe_visitante_id].map(String);
    if (!equipesDaPartida.includes(String(jogador.equipe_id))) {
      throw new HttpError(400, 'O jogador não pertence a nenhuma das equipes desta partida.');
    }
  },
});

module.exports = servico;
