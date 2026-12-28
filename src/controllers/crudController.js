const { HttpError } = require('../utils/erros');
const { lerDataHora, paraInputDataHora } = require('../utils/datas');
const { rotuloDe } = require('../utils/visual');

const mensagemValidacao = (e) => {
  if (e.validatorKey === 'min') return 'Não são aceitos valores negativos.';
  if (e.validatorKey === 'max') return `O valor máximo de "${e.path}" é ${e.validatorArgs[0]}.`;
  if (e.validatorKey === 'isEmail') return 'Informe um e-mail válido.';
  if (e.validatorKey === 'isUrl') return 'Informe um endereço (URL) válido.';
  if (e.validatorKey === 'is_null') return `Preencha o campo "${e.path}".`;
  return e.message;
};

const mensagemErro = (err) => {
  if (err instanceof HttpError) return err.message;
  if (err.name === 'SequelizeUniqueConstraintError') return 'Já existe um registro com esses dados.';
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return 'Operação bloqueada: existem registros relacionados a este item.';
  }
  if (err.name === 'SequelizeValidationError') {
    return err.errors.map(mensagemValidacao).join(' ');
  }
  return 'Erro inesperado ao processar a solicitação.';
};

const camposDoPerfil = (campos, perfil) => campos.filter((c) => !c.perfis || c.perfis.includes(perfil));

const extrairDados = (corpo, campos) => {
  const dados = {};
  for (const campo of campos) {
    if (!(campo.nome in corpo)) continue;
    const valor = corpo[campo.nome];
    if (campo.tipo === 'password' && valor === '') continue;
    if (valor === '' || valor === null) dados[campo.nome] = null;
    else dados[campo.nome] = campo.tipo === 'datetime-local' ? lerDataHora(valor) : valor;
  }
  return dados;
};

const statusDe = (err) => {
  if (err instanceof HttpError) return err.status;
  return String(err.name).startsWith('Sequelize') && err.name !== 'SequelizeDatabaseError' ? 400 : 500;
};

const flash = (req, tipo, mensagem) => {
  req.session.flash = { tipo, mensagem };
};

const responderErro = (res, err) => {
  const status = err instanceof HttpError ? err.status : 500;
  res.status(status).render('erro', { titulo: 'Erro', mensagem: mensagemErro(err) });
};

const falhar = (req, res, err, destino) => {
  flash(req, 'danger', mensagemErro(err));
  res.redirect(destino);
};

module.exports = (config, entidades) => {
  const { servico, rota, titulo, singular, campos, colunas, filtrosQuery = [] } = config;
  const o = config.feminino ? 'a' : 'o';
  const rotuloNovo = `Nov${o} ${singular.toLowerCase()}`;

  const permissoesDo = (usuario) => ({
    criar: !config.ocultarNovo && config.perfisCriacao.includes(usuario.perfil),
  });

  const permissoesLinha = (usuario, r) => {
    if (config.permissaoLinha) return config.permissaoLinha(usuario, r);
    return {
      editar: config.perfisEdicao.includes(usuario.perfil),
      excluir: config.perfisExclusao.includes(usuario.perfil),
    };
  };

  const linhasDe = (usuario, registros) =>
    registros.map((r) => {
      const { editar, excluir } = permissoesLinha(usuario, r);
      const acoes = (config.acoesLinha || [])
        .filter((a) => a.permite(usuario, r))
        .map((a) => ({ label: a.label, href: a.href(r) }));
      return { r, nome: config.rotulo(r), editar, excluir, acoes };
    });

  const carregarOpcoes = async (campo, usuario, contexto) => {
    if (campo.opcoesFixas) return campo.opcoesFixas.map((valor) => ({ valor, rotulo: campo.rotulos?.[valor] ?? rotuloDe(valor) }));
    const alvo = entidades[campo.relacao];
    const where = {
      ...(campo.filtro || {}),
      ...(alvo.filtroOpcoes ? alvo.filtroOpcoes(usuario) : {}),
      ...(campo.filtroContextual ? await campo.filtroContextual(contexto) : {}),
    };
    const registros = await alvo.servico.listar(where);
    return registros.map((r) => ({ valor: r.id, rotulo: alvo.rotulo(r) }));
  };

  const renderFormulario = async (req, res, { registro = null, valores = {}, erro = null }) => {
    const usuario = req.usuario;
    const editando = Boolean(registro);
    const padroes = Object.fromEntries(campos.filter((c) => c.padrao !== undefined).map((c) => [c.nome, c.padrao]));
    const todosValores = { ...padroes, ...(registro ? registro.get({ plain: true }) : {}), ...valores };
    const camposFormulario = await Promise.all(
      camposDoPerfil(campos, usuario.perfil).map(async (c) => ({
        ...c,
        requerido: c.requerido === 'criacao' ? !editando : Boolean(c.requerido) || c.padrao !== undefined,
        opcoes: c.tipo === 'select' ? await carregarOpcoes(c, usuario, todosValores) : [],
      }))
    );
    res.status(erro ? statusDe(erro) : 200).render('crud/form', {
      titulo: editando ? `Editar ${singular.toLowerCase()}` : rotuloNovo,
      rota,
      campos: camposFormulario,
      valores: todosValores,
      action: editando ? `${rota}/${registro.id}` : rota,
      editando,
      erro: erro && mensagemErro(erro),
      paraInputDataHora,
    });
  };

  return {
    async lista(req, res) {
      try {
        const where = {};
        for (const chave of filtrosQuery) {
          if (req.query[chave]) where[chave] = req.query[chave];
        }
        const registros = await servico.listarPara(req.usuario, where);
        res.render('crud/lista', {
          titulo,
          rota,
          colunas,
          linhas: linhasDe(req.usuario, registros),
          permissoes: permissoesDo(req.usuario),
          rotuloNovo,
          vazio: config.vazio ?? 'Nenhum registro encontrado.',
        });
      } catch (err) {
        responderErro(res, err);
      }
    },

    async elenco(req, res) {
      try {
        const equipe = await entidades.equipes.servico.buscarPorId(req.params.id);
        const registros = await servico.listar({ equipe_id: equipe.id });
        res.render('crud/lista', {
          titulo: `Elenco: ${equipe.nome}`,
          rota,
          voltar: '/equipes',
          colunas,
          linhas: registros.map((r) => ({ r, editar: false, excluir: false, acoes: [] })),
          permissoes: { criar: false },
          vazio: 'Esta equipe ainda não tem jogadores cadastrados.',
        });
      } catch (err) {
        responderErro(res, err);
      }
    },

    async formularioNovo(req, res) {
      try {
        await renderFormulario(req, res, { valores: { ...req.query } });
      } catch (err) {
        responderErro(res, err);
      }
    },

    async criar(req, res) {
      try {
        const dados = extrairDados(req.body, camposDoPerfil(campos, req.usuario.perfil));
        await servico.criar(dados, req.usuario);
        flash(req, 'success', `${singular} cadastrad${o} com sucesso.`);
        res.redirect(rota);
      } catch (err) {
        if (err instanceof HttpError && err.status === 403) return falhar(req, res, err, rota);
        try {
          await renderFormulario(req, res, { valores: req.body, erro: err });
        } catch (erroFormulario) {
          responderErro(res, erroFormulario);
        }
      }
    },

    async formularioEdicao(req, res) {
      try {
        const registro = await servico.buscarPorId(req.params.id);
        await renderFormulario(req, res, { registro });
      } catch (err) {
        responderErro(res, err);
      }
    },

    async atualizar(req, res) {
      try {
        const dados = extrairDados(req.body, camposDoPerfil(campos, req.usuario.perfil));
        await servico.atualizar(req.params.id, dados, req.usuario);
        flash(req, 'success', `${singular} atualizad${o} com sucesso.`);
        res.redirect(rota);
      } catch (err) {
        // Mostra o formulário de novo, sem perder o que foi digitado.
        try {
          const registro = await servico.buscarPorId(req.params.id);
          await renderFormulario(req, res, { registro, valores: req.body, erro: err });
        } catch (erroFormulario) {
          responderErro(res, erroFormulario);
        }
      }
    },

    async excluir(req, res) {
      try {
        await servico.remover(req.params.id, req.usuario);
        flash(req, 'success', `${singular} excluíd${o} com sucesso.`);
        res.redirect(rota);
      } catch (err) {
        falhar(req, res, err, rota);
      }
    },
  };
};

module.exports.helpers = { mensagemErro, camposDoPerfil, extrairDados };
