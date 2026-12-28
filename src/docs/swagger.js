const entidades = require('../config/entidades');

const semAcento = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
const nomeSchema = (config) => semAcento(config.singular);
const ref = (nome) => ({ $ref: `#/components/schemas/${nome}` });
const refResposta = (nome) => ({ $ref: `#/components/responses/${nome}` });

const propriedade = (campo) => {
  let schema;
  if (campo.opcoesFixas) {
    schema = { type: 'string', enum: campo.opcoesFixas };
  } else if (campo.relacao) {
    schema = { type: 'integer', description: `ID do registro em ${entidades[campo.relacao].titulo}` };
  } else {
    switch (campo.tipo) {
      case 'number':
        schema = { type: 'integer' };
        break;
      case 'date':
        schema = { type: 'string', format: 'date', example: '2026-03-01' };
        break;
      case 'datetime-local':
        schema = { type: 'string', format: 'date-time', example: '2026-03-01T19:00:00' };
        break;
      case 'email':
        schema = { type: 'string', format: 'email' };
        break;
      case 'url':
        schema = { type: 'string', format: 'uri' };
        break;
      default:
        schema = { type: 'string' };
    }
  }
  const nota = campo.perfis ? `Perfis que podem informar: ${campo.perfis.join(', ')}.` : '';
  return { ...schema, description: [campo.label, nota].filter(Boolean).join(' ') };
};

const schemaEntrada = (config) => {
  const properties = Object.fromEntries(config.campos.map((c) => [c.nome, propriedade(c)]));
  const required = config.campos.filter((c) => c.requerido === true).map((c) => c.nome);
  return { type: 'object', properties, ...(required.length ? { required } : {}) };
};

const schemaSaida = (config) => {
  const properties = {
    id: { type: 'integer' },
    ...Object.fromEntries(config.campos.filter((c) => c.tipo !== 'password').map((c) => [c.nome, propriedade(c)])),
    created_at: { type: 'string', format: 'date-time' },
    updated_at: { type: 'string', format: 'date-time' },
  };
  return { type: 'object', properties };
};

const operacao = ({ resumo, tag, perfis, parametros = [], corpo, respostas, publica = false }) => ({
  tags: [tag],
  summary: resumo,
  description: publica ? 'Rota pública.' : `Perfis permitidos: ${perfis.join(', ')}.`,
  security: publica ? [] : [{ bearerAuth: [] }],
  parameters: parametros,
  ...(corpo
    ? { requestBody: { required: true, content: { 'application/json': { schema: corpo } } } }
    : {}),
  responses: respostas,
});

const respostaJson = (descricao, schema) => ({
  description: descricao,
  content: { 'application/json': { schema } },
});

const respostasPadrao = (...codigos) => {
  const mapa = {
    400: refResposta('RequisicaoInvalida'),
    401: refResposta('NaoAutenticado'),
    403: refResposta('SemPermissao'),
    404: refResposta('NaoEncontrado'),
  };
  return Object.fromEntries(codigos.map((c) => [c, mapa[c]]));
};

const caminhosDe = (config) => {
  const nome = nomeSchema(config);
  const base = `/api/v1${config.rota}`;
  const tag = config.titulo;
  const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer' }, description: 'ID do registro' };
  const filtros = (config.filtrosQuery || []).map((f) => ({
    name: f,
    in: 'query',
    required: false,
    schema: { type: 'integer' },
    description: `Filtra os resultados pelo campo ${f}`,
  }));

  return {
    [base]: {
      get: operacao({
        resumo: `Listar ${config.titulo.toLowerCase()}`,
        tag,
        perfis: config.perfisLeitura,
        parametros: filtros,
        respostas: {
          200: respostaJson('Lista de registros', { type: 'array', items: ref(nome) }),
          ...respostasPadrao(401, 403),
        },
      }),
      post: operacao({
        resumo: `Cadastrar ${config.singular.toLowerCase()}`,
        tag,
        perfis: config.perfisCriacao,
        corpo: ref(`${nome}Entrada`),
        respostas: {
          201: respostaJson('Registro criado', ref(nome)),
          ...respostasPadrao(400, 401, 403),
        },
      }),
    },
    [`${base}/{id}`]: {
      get: operacao({
        resumo: `Consultar ${config.singular.toLowerCase()} por ID`,
        tag,
        perfis: config.perfisLeitura,
        parametros: [idParam],
        respostas: {
          200: respostaJson('Registro encontrado', ref(nome)),
          ...respostasPadrao(401, 403, 404),
        },
      }),
      put: operacao({
        resumo: `Atualizar ${config.singular.toLowerCase()}`,
        tag,
        perfis: config.perfisEdicao,
        parametros: [idParam],
        corpo: ref(`${nome}Entrada`),
        respostas: {
          200: respostaJson('Registro atualizado', ref(nome)),
          ...respostasPadrao(400, 401, 403, 404),
        },
      }),
      delete: operacao({
        resumo: `Excluir ${config.singular.toLowerCase()}`,
        tag,
        perfis: config.perfisExclusao,
        parametros: [idParam],
        respostas: {
          204: { description: 'Registro excluído (sem conteúdo)' },
          ...respostasPadrao(401, 403, 404),
        },
      }),
    },
  };
};

const gerarEspecificacao = () => {
  const schemas = {
    Erro: {
      type: 'object',
      properties: { erro: { type: 'string', example: 'Acesso negado para o perfil informado.' } },
    },
    LoginRequisicao: {
      type: 'object',
      required: ['email', 'senha'],
      properties: {
        email: { type: 'string', format: 'email', example: 'admin@teste.com' },
        senha: { type: 'string', format: 'password', example: 'Admin@123' },
      },
    },
    LoginResposta: {
      type: 'object',
      properties: {
        token: { type: 'string', description: 'JWT a ser enviado no cabeçalho Authorization' },
        tipo: { type: 'string', example: 'Bearer' },
        expiraEm: { type: 'string', example: '8h' },
        usuario: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            nome: { type: 'string' },
            email: { type: 'string' },
            perfil: { type: 'string', enum: ['ADMIN', 'CAPITAO', 'ARBITRO'] },
          },
        },
      },
    },
  };

  const paths = {
    '/api/v1/auth/login': {
      post: operacao({
        resumo: 'Autenticar e obter token JWT',
        tag: 'Autenticação',
        publica: true,
        corpo: ref('LoginRequisicao'),
        respostas: {
          200: respostaJson('Autenticado com sucesso', ref('LoginResposta')),
          400: refResposta('RequisicaoInvalida'),
          401: refResposta('NaoAutenticado'),
        },
      }),
    },
  };

  Object.values(entidades).forEach((config) => {
    const nome = nomeSchema(config);
    schemas[nome] = schemaSaida(config);
    schemas[`${nome}Entrada`] = schemaEntrada(config);
    Object.assign(paths, caminhosDe(config));
  });

  paths['/api/v1/equipes/{id}/jogadores'] = {
    get: operacao({
      resumo: 'Listar o elenco de uma equipe (somente leitura)',
      tag: 'Equipes',
      perfis: ['ADMIN', 'CAPITAO', 'ARBITRO'],
      parametros: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' }, description: 'ID da equipe' }],
      respostas: {
        200: respostaJson('Jogadores da equipe', { type: 'array', items: ref('Jogador') }),
        ...respostasPadrao(401, 403, 404),
      },
    }),
  };

  return {
    openapi: '3.0.3',
    info: {
      title: 'API Plataforma de Gestão de Campeonatos Amadores',
      version: '1.0.0',
      description: [
        'API REST para as 8 tabelas do sistema, com autenticação por token JWT.',
        '',
        '**Como autenticar:** envie `POST /api/v1/auth/login` com e-mail e senha. Copie o campo `token` da resposta e clique em **Authorize** no topo da página, informando apenas o token.',
        '',
        '**Códigos HTTP:** 200 sucesso com corpo, 201 criado, 204 excluído, 400 requisição inválida, 401 não autenticado ou token inválido/expirado, 403 perfil sem permissão ou registro de outro dono, 404 registro não encontrado, 500 erro interno.',
      ].join('\n'),
    },
    servers: [{ url: '/' }],
    tags: [{ name: 'Autenticação' }, ...Object.values(entidades).map((c) => ({ name: c.titulo })), { name: 'Equipes' }],
    paths,
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      responses: {
        RequisicaoInvalida: respostaJson('Requisição inválida', ref('Erro')),
        NaoAutenticado: respostaJson('Token ausente, inválido ou expirado', ref('Erro')),
        SemPermissao: respostaJson('Perfil sem permissão ou registro de outro dono', ref('Erro')),
        NaoEncontrado: respostaJson('Registro não encontrado', ref('Erro')),
      },
      schemas,
    },
  };
};

module.exports = gerarEspecificacao;
