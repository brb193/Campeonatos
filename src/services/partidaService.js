const { Partida, Campeonato, Equipe, Usuario, InscricaoCampeonato } = require('../models');
const criarServico = require('./crudService');
const { HttpError } = require('../utils/erros');

const CAMPOS_ARBITRO = ['placar_mandante', 'placar_visitante', 'status'];
const PONTOS_VITORIA = 3;
const PONTOS_EMPATE = 1;

const recalcularPontos = async (campeonatoId) => {
  if (!campeonatoId) return;
  const inscricoes = await InscricaoCampeonato.findAll({ where: { campeonato_id: campeonatoId } });
  const partidas = await Partida.findAll({ where: { campeonato_id: campeonatoId, status: 'FINALIZADA' } });

  for (const inscricao of inscricoes) {
    const equipeId = String(inscricao.equipe_id);
    let pontos = 0;
    for (const partida of partidas) {
      let pro;
      let contra;
      if (String(partida.equipe_mandante_id) === equipeId) {
        pro = partida.placar_mandante;
        contra = partida.placar_visitante;
      } else if (String(partida.equipe_visitante_id) === equipeId) {
        pro = partida.placar_visitante;
        contra = partida.placar_mandante;
      } else {
        continue;
      }
      if (pro > contra) pontos += PONTOS_VITORIA;
      else if (pro === contra) pontos += PONTOS_EMPATE;
    }
    if (inscricao.pontos !== pontos) await inscricao.update({ pontos });
  }
};

const servico = criarServico(Partida, {
  aposAlterar: (registro) => recalcularPontos(registro.campeonato_id),
  include: () => [
    { model: Campeonato, as: 'campeonato', attributes: ['id', 'nome'] },
    { model: Equipe, as: 'mandante', attributes: ['id', 'nome'] },
    { model: Equipe, as: 'visitante', attributes: ['id', 'nome'] },
    { model: Usuario, as: 'arbitro', attributes: ['id', 'nome'] },
  ],
  listarPara: (usuario, where = {}) =>
    servico.listar(usuario.perfil === 'ARBITRO' ? { ...where, arbitro_id: usuario.id } : where),
  filtrarCampos: (usuario, dados) => {
    if (usuario.perfil !== 'ARBITRO') return dados;
    return Object.fromEntries(CAMPOS_ARBITRO.map((campo) => [campo, dados[campo]]));
  },
  validar: async (dados) => {
    if (dados.equipe_mandante_id && String(dados.equipe_mandante_id) === String(dados.equipe_visitante_id)) {
      throw new HttpError(400, 'Mandante e visitante devem ser equipes diferentes.');
    }
    if (dados.arbitro_id) {
      const arbitro = await Usuario.findByPk(dados.arbitro_id);
      if (!arbitro || arbitro.perfil !== 'ARBITRO') {
        throw new HttpError(400, 'O árbitro informado não tem perfil de ARBITRO.');
      }
    }
  },
});

module.exports = servico;
