const { Op } = require('sequelize');
const { InscricaoCampeonato, Campeonato, Equipe, Partida } = require('../models');
const criarServico = require('./crudService');
const { HttpError } = require('../utils/erros');

const exigirSemPartidas = async ({ campeonato_id, equipe_id }) => {
  const partidas = await Partida.count({
    where: { campeonato_id, [Op.or]: [{ equipe_mandante_id: equipe_id }, { equipe_visitante_id: equipe_id }] },
  });
  if (partidas) {
    throw new HttpError(400, 'Esta equipe já tem partidas neste campeonato. Exclua as partidas antes de alterar a inscrição.');
  }
};

module.exports = criarServico(InscricaoCampeonato, {
  include: () => [
    { model: Campeonato, as: 'campeonato', attributes: ['id', 'nome', 'status'] },
    { model: Equipe, as: 'equipe', attributes: ['id', 'nome', 'escudo_url', 'capitao_id'] },
  ],
  filtrarCampos: (usuario, dados) =>
    usuario.perfil === 'CAPITAO'
      ? { campeonato_id: dados.campeonato_id, equipe_id: dados.equipe_id, status: 'PENDENTE', pontos: 0 }
      : dados,
  validar: async (dados, registro) => {
    if (!registro || registro.status !== 'APROVADA') return;
    const mudou =
      dados.status !== 'APROVADA' ||
      ['campeonato_id', 'equipe_id'].some((c) => String(dados[c]) !== String(registro[c]));
    if (mudou) await exigirSemPartidas(registro);
  },
  antesRemover: exigirSemPartidas,
});
