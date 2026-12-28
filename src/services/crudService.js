const { HttpError } = require('../utils/erros');

const limparCampos = (dados) =>
  Object.fromEntries(Object.entries(dados || {}).filter(([, valor]) => valor !== undefined));

const criarServico = (Model, hooks = {}) => {
  const h = {
    include: () => [],
    filtrarCampos: (usuario, dados) => dados,
    validar: async () => {},
    aposAlterar: async () => {},
    antesRemover: async () => {},
    listarPara: (usuario, where = {}) => servico.listar(where),
    ...hooks,
  };

  const servico = {
    Model,

    listar(where = {}) {
      return Model.findAll({ where, include: h.include(), order: [['id', 'ASC']] });
    },

    listarPara(usuario, where = {}) {
      return h.listarPara(usuario, where);
    },

    async buscarPorId(id) {
      const registro = await Model.findByPk(id, { include: h.include() });
      if (!registro) throw new HttpError(404, 'Registro não encontrado.');
      return registro;
    },

    async criar(dados, usuario) {
      const d = limparCampos(h.filtrarCampos(usuario, dados));
      await h.validar(d, null);
      const criado = await Model.create(d);
      await h.aposAlterar(criado);
      return criado;
    },

    async atualizar(id, dados, usuario) {
      const registro = await servico.buscarPorId(id);
      const d = limparCampos(h.filtrarCampos(usuario, dados));
      await h.validar({ ...registro.get({ plain: true }), ...d }, registro);
      const atualizado = await registro.update(d);
      await h.aposAlterar(atualizado);
      return atualizado;
    },

    async remover(id) {
      const registro = await servico.buscarPorId(id);
      await h.antesRemover(registro);
      await registro.destroy();
      await h.aposAlterar(registro);
    },
  };

  return servico;
};

module.exports = criarServico;
