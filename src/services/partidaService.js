const { Partida, Campeonato, Equipe, Usuario, InscricaoCampeonato, Modalidade } = require('../models');
const criarServico = require('./crudService');
const { HttpError } = require('../utils/erros');
const { calcularPontos, erroNoResultado } = require('../regras/modalidades');

const CAMPOS_ARBITRO = ['placar_mandante', 'placar_visitante', 'status'];
const CAMPOS_CONFRONTO = ['campeonato_id', 'equipe_mandante_id', 'equipe_visitante_id'];

const regraDoCampeonato = async (campeonatoId) => {
  const campeonato = await Campeonato.findByPk(campeonatoId, {
    include: [{ model: Modalidade, as: 'modalidade', attributes: ['id', 'regra'] }],
  });
  if (!campeonato) throw new HttpError(400, 'Campeonato inválido.');
  return campeonato.modalidade.regra;
};

const recalcularPontos = async (campeonatoId) => {
  if (!campeonatoId) return;
  const regra = await regraDoCampeonato(campeonatoId);
  const inscricoes = await InscricaoCampeonato.findAll({ where: { campeonato_id: campeonatoId } });
  const partidas = await Partida.findAll({ where: { campeonato_id: campeonatoId, status: 'FINALIZADA' } });

  for (const inscricao of inscricoes) {
    const pontos = calcularPontos(regra, inscricao.equipe_id, partidas);
    if (inscricao.pontos !== pontos) await inscricao.update({ pontos });
  }
};

const exigirEquipesAprovadas = async (dados) => {
  const aprovadas = await InscricaoCampeonato.count({
    where: {
      campeonato_id: dados.campeonato_id,
      equipe_id: [dados.equipe_mandante_id, dados.equipe_visitante_id],
      status: 'APROVADA',
    },
  });
  if (aprovadas !== 2) {
    throw new HttpError(400, 'As duas equipes precisam ter inscrição aprovada neste campeonato.');
  }
};

const servico = criarServico(Partida, {
  aposAlterar: (registro) => recalcularPontos(registro.campeonato_id),
  include: () => [
    { model: Campeonato, as: 'campeonato', attributes: ['id', 'nome'] },
    { model: Equipe, as: 'mandante', attributes: ['id', 'nome', 'escudo_url'] },
    { model: Equipe, as: 'visitante', attributes: ['id', 'nome', 'escudo_url'] },
    { model: Usuario, as: 'arbitro', attributes: ['id', 'nome'] },
  ],
  listarPara: (usuario, where = {}) =>
    servico.listar(usuario.perfil === 'ARBITRO' ? { ...where, arbitro_id: usuario.id } : where),
  filtrarCampos: (usuario, dados) => {
    if (usuario.perfil !== 'ARBITRO') return dados;
    return Object.fromEntries(CAMPOS_ARBITRO.map((campo) => [campo, dados[campo]]));
  },
  validar: async (dados, registro) => {
    if (CAMPOS_CONFRONTO.some((c) => !dados[c])) {
      throw new HttpError(400, 'Informe o campeonato, o mandante e o visitante.');
    }
    if (String(dados.equipe_mandante_id) === String(dados.equipe_visitante_id)) {
      throw new HttpError(400, 'Mandante e visitante devem ser equipes diferentes.');
    }
    if (!registro || CAMPOS_CONFRONTO.some((c) => String(dados[c]) !== String(registro[c]))) {
      await exigirEquipesAprovadas(dados);
    }
    if (dados.arbitro_id) {
      const arbitro = await Usuario.findByPk(dados.arbitro_id);
      if (!arbitro || arbitro.perfil !== 'ARBITRO') {
        throw new HttpError(400, 'O árbitro informado não tem perfil de ARBITRO.');
      }
    }
    if (dados.status === 'FINALIZADA') {
      const regra = await regraDoCampeonato(dados.campeonato_id);
      const erro = erroNoResultado(regra, dados.placar_mandante ?? 0, dados.placar_visitante ?? 0);
      if (erro) throw new HttpError(400, erro);
    }
  },
});

module.exports = servico;
