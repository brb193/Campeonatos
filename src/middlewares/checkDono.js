const { Equipe, Partida, Campeonato } = require('../models');
const { HttpError } = require('../utils/erros');

const negar = (mensagem) => {
  throw new HttpError(403, mensagem);
};

const ehCapitaoDe = async (equipeId, usuario) => {
  if (!equipeId) return false;
  const equipe = await Equipe.findByPk(equipeId);
  return Boolean(equipe && String(equipe.capitao_id) === String(usuario.id));
};

const FINALIZADA = 'Esta partida já foi finalizada. Só um administrador pode reabri-la.';

const ehArbitroDe = async (partidaId, usuario) => {
  if (!partidaId) return false;
  const partida = await Partida.findByPk(partidaId);
  return Boolean(partida && String(partida.arbitro_id) === String(usuario.id));
};

const regras = {
  '/usuarios': async (acao, usuario, registro) => {
    if (acao === 'excluir' && String(registro.id) === String(usuario.id)) {
      negar('Você não pode excluir o próprio usuário.');
    }
  },

  '/equipes': async (acao, usuario, registro) => {
    if (usuario.perfil === 'ADMIN' || acao === 'criar') return;
    if (String(registro.capitao_id) !== String(usuario.id)) {
      negar('Você só pode alterar equipes das quais é capitão.');
    }
  },

  '/jogadores': async (acao, usuario, registro, dados) => {
    if (usuario.perfil === 'ADMIN') return;
    if (registro && !(await ehCapitaoDe(registro.equipe_id, usuario))) {
      negar('Este jogador não pertence a uma equipe sua.');
    }
    if (acao === 'excluir') return;
    const destino = dados.equipe_id;
    const destinoValido = destino ? await ehCapitaoDe(destino, usuario) : Boolean(registro);
    if (!destinoValido) negar('Você só pode vincular jogadores às suas equipes.');
  },

  '/inscricoes': async (acao, usuario, registro, dados) => {
    if (usuario.perfil === 'ADMIN') return;
    if (acao === 'editar') negar('Somente administradores aprovam, recusam ou alteram inscrições.');
    if (acao === 'criar') {
      if (!(await ehCapitaoDe(dados.equipe_id, usuario))) {
        negar('Você só pode inscrever equipes das quais é capitão.');
      }
      const campeonato = await Campeonato.findByPk(dados.campeonato_id);
      if (!campeonato || campeonato.status !== 'ABERTO') {
        negar('Este campeonato não está aberto para inscrições.');
      }
      return;
    }
    if (!(await ehCapitaoDe(registro.equipe_id, usuario))) {
      negar('Você só pode cancelar inscrições das suas equipes.');
    }
  },

  '/partidas': async (acao, usuario, registro) => {
    if (usuario.perfil === 'ADMIN') return;
    if (acao !== 'editar' || String(registro.arbitro_id) !== String(usuario.id)) {
      negar('Você só pode atualizar o placar e o status das partidas que apita.');
    }
    if (registro.status === 'FINALIZADA') negar(FINALIZADA);
  },

  '/sumulas': async (acao, usuario, registro, dados) => {
    if (usuario.perfil === 'ADMIN') return;
    const partidaIds = [registro && registro.partida_id, dados.partida_id].filter(Boolean);
    if (partidaIds.length === 0) negar('Informe a partida da súmula.');
    for (const partidaId of partidaIds) {
      if (!(await ehArbitroDe(partidaId, usuario))) {
        negar('Esta partida não está escalada para você.');
      }
      const partida = await Partida.findByPk(partidaId);
      if (partida.status === 'FINALIZADA') negar(FINALIZADA);
    }
  },
};

const regrasLeitura = {
  '/jogadores': async (usuario, registro) => {
    if (usuario.perfil !== 'CAPITAO') return;
    if (!(await ehCapitaoDe(registro.equipe_id, usuario))) {
      negar('Este jogador não pertence a uma equipe sua.');
    }
  },

  '/partidas': async (usuario, registro) => {
    if (usuario.perfil !== 'ARBITRO') return;
    if (String(registro.arbitro_id) !== String(usuario.id)) {
      negar('Esta partida não está escalada para você.');
    }
  },

  '/sumulas': async (usuario, registro) => {
    if (usuario.perfil !== 'ARBITRO') return;
    if (!(await ehArbitroDe(registro.partida_id, usuario))) {
      negar('Esta partida não está escalada para você.');
    }
  },
};

const responderErro =(req, res, err, config) => {
  const status = err instanceof HttpError ? err.status : 500;
  const mensagem = status === 500 ? 'Erro interno do servidor.' : err.message;

  if (req.originalUrl.startsWith('/api')) {
    return res.status(status).json({ erro: mensagem });
  }
  if (status === 403 && req.session) {
    req.session.flash = { tipo: 'danger', mensagem };
    return res.redirect(config.rota);
  }
  return res.status(status).render('erro', { titulo: 'Erro', mensagem });
};

module.exports = (config, acao) => async (req, res, next) => {
  try {
    const registro = req.params.id ? await config.servico.buscarPorId(req.params.id) : null;
    if (acao === 'ler') {
      const regra = regrasLeitura[config.rota];
      if (regra) await regra(req.usuario, registro);
    } else {
      const regra = regras[config.rota];
      if (regra) await regra(acao, req.usuario, registro, req.body || {});
    }
    req.registro = registro;
    return next();
  } catch (err) {
    return responderErro(req, res, err, config);
  }
};

// carrega o registro e verifica se o usuario pode mexer naquele registro. Caso não possa, retorna 403. Caso o usuário não esteja autenticado, retorna 401.
//ex: Capitao pode editar equipe, mas so a dele.