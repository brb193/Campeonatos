const { HttpError } = require('../utils/erros');
const { mensagemErro, camposDoPerfil, extrairDados } = require('./crudController').helpers;

const ERROS_DE_DADOS = [
  'SequelizeValidationError',
  'SequelizeUniqueConstraintError',
  'SequelizeForeignKeyConstraintError',
];

const statusDo = (err) => {
  if (err instanceof HttpError) return err.status;
  return ERROS_DE_DADOS.includes(err.name) ? 400 : 500;
};

const erroJson = (res, err) => {
  const status = statusDo(err);
  res.status(status).json({ erro: status === 500 ? 'Erro interno do servidor.' : mensagemErro(err) });
};

const publico = (registro) => {
  const dados = registro.toJSON ? registro.toJSON() : { ...registro };
  delete dados.senha;
  return dados;
};

module.exports = (config, entidades) => {
  const { servico, campos, filtrosQuery = [], rota } = config;

  return {
    async listar(req, res) {
      try {
        const where = {};
        for (const chave of filtrosQuery) {
          if (req.query[chave]) where[chave] = req.query[chave];
        }
        const registros = await servico.listarPara(req.usuario, where);
        res.json(registros.map(publico));
      } catch (err) {
        erroJson(res, err);
      }
    },

    async buscar(req, res) {
      try {
        // O checkDono já carregou o registro e verificou a permissão de leitura.
        res.json(publico(req.registro || (await servico.buscarPorId(req.params.id))));
      } catch (err) {
        erroJson(res, err);
      }
    },

    async criar(req, res) {
      try {
        const dados = extrairDados(req.body || {}, camposDoPerfil(campos, req.usuario.perfil));
        const criado = await servico.criar(dados, req.usuario);
        res.status(201).location(`/api/v1${rota}/${criado.id}`).json(publico(criado));
      } catch (err) {
        erroJson(res, err);
      }
    },

    async atualizar(req, res) {
      try {
        const dados = extrairDados(req.body || {}, camposDoPerfil(campos, req.usuario.perfil));
        const atualizado = await servico.atualizar(req.params.id, dados, req.usuario);
        res.json(publico(atualizado));
      } catch (err) {
        erroJson(res, err);
      }
    },

    async remover(req, res) {
      try {
        await servico.remover(req.params.id, req.usuario);
        res.status(204).end();
      } catch (err) {
        erroJson(res, err);
      }
    },

    async elenco(req, res) {
      try {
        const equipe = await entidades.equipes.servico.buscarPorId(req.params.id);
        const registros = await servico.listar({ equipe_id: equipe.id });
        res.json(registros.map(publico));
      } catch (err) {
        erroJson(res, err);
      }
    },
  };
};
