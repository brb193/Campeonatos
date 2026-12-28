const { HttpError } = require('../utils/erros');

const mensagemErro = (err) => {
  if (err instanceof HttpError) return err.message;
  if (err.name === 'SequelizeUniqueConstraintError') return 'Já existe um registro com esses dados.';
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return 'Operação bloqueada: existem registros relacionados a este item.';
  }
  if (err.name === 'SequelizeValidationError') {
    return err.errors
      .map((e) => (e.validatorKey === 'min' ? 'Não são aceitos valores negativos.' : e.message))
      .join(' ');
  }
  return 'Erro inesperado ao processar a solicitação.';
};

const paraInputDataHora = (valor) => {
  if (!valor) return '';
  const d = new Date(valor);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const camposDoPerfil = (campos, perfil) => campos.filter((c) => !c.perfis || c.perfis.includes(perfil));

const extrairDados = (corpo, campos) => {
  const dados = {};
  for (const campo of campos) {
    if (!(campo.nome in corpo)) continue;
    const valor = corpo[campo.nome];
    if (campo.tipo === 'password' && valor === '') continue;
    dados[campo.nome] = valor === '' ? null : valor;
  }
  return dados;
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
      return { r, editar, excluir, acoes };
    });

  const carregarOpcoes = async (campo, usuario, contexto) => {
    if (campo.opcoesFixas) return campo.opcoesFixas.map((valor) => ({ valor, rotulo: valor }));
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
    const todosValores = { ...(registro ? registro.get({ plain: true }) : {}), ...valores };
    const camposFormulario = await Promise.all(
      camposDoPerfil(campos, usuario.perfil).map(async (c) => ({
        ...c,
        requerido: c.requerido === 'criacao' ? !editando : Boolean(c.requerido),
        opcoes: c.tipo === 'select' ? await carregarOpcoes(c, usuario, todosValores) : [],
      }))
    );
    res.render('crud/form', {
      titulo: `${editando ? 'Editar' : 'Novo'} ${singular}`,
      rota,
      campos: camposFormulario,
      valores: todosValores,
      action: editando ? `${rota}/${registro.id}` : rota,
      editando,
      erro,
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
        flash(req, 'success', `${singular} cadastrado(a) com sucesso.`);
        res.redirect(rota);
      } catch (err) {
        if (err instanceof HttpError && err.status === 403) return falhar(req, res, err, rota);
        try {
          await renderFormulario(req, res, { valores: req.body, erro: mensagemErro(err) });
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
        flash(req, 'success', `${singular} atualizado(a) com sucesso.`);
        res.redirect(rota);
      } catch (err) {
        falhar(req, res, err, `${rota}/${req.params.id}/editar`);
      }
    },

    async excluir(req, res) {
      try {
        await servico.remover(req.params.id, req.usuario);
        flash(req, 'success', `${singular} excluído(a) com sucesso.`);
        res.redirect(rota);
      } catch (err) {
        falhar(req, res, err, rota);
      }
    },
  };
};

module.exports.helpers = { mensagemErro, camposDoPerfil, extrairDados };
