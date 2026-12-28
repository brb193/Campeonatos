const {
  Usuario,
  Campeonato,
  InscricaoCampeonato,
  Partida,
} = require('../models');
const usuarioService = require('../services/usuarioService');
const modalidadeService = require('../services/modalidadeService');
const campeonatoService = require('../services/campeonatoService');
const equipeService = require('../services/equipeService');
const jogadorService = require('../services/jogadorService');
const inscricaoService = require('../services/inscricaoService');
const partidaService = require('../services/partidaService');
const sumulaService = require('../services/sumulaService');

const { CODIGOS, ROTULOS } = require('../regras/modalidades');
const { formatarDataHora } = require('../utils/datas');
const { rotuloDe } = require('../utils/visual');

const T = ['ADMIN', 'CAPITAO', 'ARBITRO'];
const A = ['ADMIN'];
const AC = ['ADMIN', 'CAPITAO'];
const AA = ['ADMIN', 'ARBITRO'];

const dataCurta = (d) => {
  if (!d) return '-';
  const [ano, mes, dia] = String(d).slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
};

const textoEscudo = 'Link que começa com https. Sem imagem, o escudo mostra as iniciais da equipe.';
const ajudaEscudo = { ajuda: textoEscudo, ajudaEdicao: textoEscudo };

const nome = (r) => r.nome ?? '-';

const ehAdmin = (u) => u.perfil === 'ADMIN';
const ehCapitaoDaEquipe = (u, equipe) => u.perfil === 'CAPITAO' && equipe?.capitao_id === u.id;
// Depois de finalizada, só o administrador altera a partida e as súmulas.
const arbitroPodeAlterar = (u, partida) =>
  u.perfil === 'ARBITRO' && partida?.arbitro_id === u.id && partida.status !== 'FINALIZADA';

module.exports = {
  usuarios: {
    titulo: 'Usuários',
    singular: 'Usuário',
    rota: '/usuarios',
    servico: usuarioService,
    rotulo: (u) => `${u.nome} (${rotuloDe(u.perfil)})`,
    perfisLeitura: A,
    perfisCriacao: A,
    perfisEdicao: A,
    perfisExclusao: A,
    colunas: [
      { label: 'Nome', valor: (r) => r.nome },
      { label: 'E-mail', valor: (r) => r.email },
      { label: 'Perfil', valor: (r) => rotuloDe(r.perfil) },
    ],
    campos: [
      { nome: 'nome', label: 'Nome', tipo: 'text', requerido: true },
      { nome: 'email', label: 'E-mail', tipo: 'email', requerido: true },
      { nome: 'senha', label: 'Senha', tipo: 'password', requerido: 'criacao', ajudaEdicao: 'Deixe em branco para manter a atual.' },
      { nome: 'perfil', label: 'Perfil', tipo: 'select', opcoesFixas: Usuario.PERFIS, requerido: true },
    ],
  },

  modalidades: {
    titulo: 'Modalidades',
    singular: 'Modalidade',
    feminino: true,
    rota: '/modalidades',
    servico: modalidadeService,
    rotulo: nome,
    perfisLeitura: T,
    perfisCriacao: A,
    perfisEdicao: A,
    perfisExclusao: A,
    colunas: [
      { label: 'Nome', valor: (r) => r.nome },
      { label: 'Regras', valor: (r) => ROTULOS[r.regra] ?? '-' },
      { label: 'Jogadores em quadra', tipo: 'numero', valor: (r) => r.qtd_jogadores_campo },
      { label: 'Descrição', valor: (r) => r.descricao ?? '-' },
    ],
    campos: [
      { nome: 'nome', label: 'Nome', tipo: 'text', requerido: true },
      { nome: 'regra', label: 'Regras da modalidade', tipo: 'select', opcoesFixas: CODIGOS, rotulos: ROTULOS, requerido: true },
      { nome: 'qtd_jogadores_campo', label: 'Jogadores em quadra', tipo: 'number', requerido: true },
      { nome: 'descricao', label: 'Descrição', tipo: 'textarea' },
    ],
  },

  campeonatos: {
    titulo: 'Campeonatos',
    singular: 'Campeonato',
    vazio: 'Os campeonatos cadastrados aparecem aqui.',
    rota: '/campeonatos',
    servico: campeonatoService,
    rotulo: nome,
    perfisLeitura: T,
    perfisCriacao: A,
    perfisEdicao: A,
    perfisExclusao: A,
    colunas: [
      { label: 'Nome', valor: (r) => r.nome },
      { label: 'Modalidade', valor: (r) => r.modalidade?.nome ?? '-' },
      { label: 'Início', tipo: 'data', valor: (r) => dataCurta(r.data_inicio) },
      { label: 'Fim', tipo: 'data', valor: (r) => dataCurta(r.data_fim) },
      { label: 'Status', tipo: 'status', valor: (r) => r.status },
    ],
    campos: [
      { nome: 'nome', label: 'Nome', tipo: 'text', requerido: true },
      { nome: 'modalidade_id', label: 'Modalidade', tipo: 'select', relacao: 'modalidades', requerido: true },
      { nome: 'data_inicio', label: 'Data de início', tipo: 'date', requerido: true },
      { nome: 'data_fim', label: 'Data de fim', tipo: 'date', requerido: true },
      { nome: 'status', label: 'Status', tipo: 'select', opcoesFixas: Campeonato.STATUS, requerido: true, padrao: 'ABERTO' },
    ],
  },

  equipes: {
    titulo: 'Equipes',
    singular: 'Equipe',
    feminino: true,
    vazio: 'As equipes cadastradas aparecem aqui.',
    rota: '/equipes',
    servico: equipeService,
    rotulo: nome,
    filtroOpcoes: (u) => (u.perfil === 'CAPITAO' ? { capitao_id: u.id } : {}),
    perfisLeitura: T,
    perfisCriacao: AC,
    perfisEdicao: AC,
    perfisExclusao: AC,
    permissaoLinha: (u, r) => {
      const dona = ehAdmin(u) || ehCapitaoDaEquipe(u, r);
      return { editar: dona, excluir: dona };
    },
    acoesLinha: [
      { label: 'Ver elenco', href: (r) => `/equipes/${r.id}/jogadores`, permite: () => true },
    ],
    colunas: [
      { label: 'Equipe', tipo: 'equipe', valor: (r) => r },
      { label: 'Cidade', valor: (r) => r.cidade },
      { label: 'Capitão', valor: (r) => r.capitao?.nome ?? '-' },
    ],
    campos: [
      { nome: 'nome', label: 'Nome', tipo: 'text', requerido: true },
      { nome: 'cidade', label: 'Cidade', tipo: 'text', requerido: true },
      { nome: 'escudo_url', label: 'Endereço da imagem do escudo', tipo: 'url', ...ajudaEscudo },
      {
        nome: 'capitao_id',
        label: 'Capitão',
        tipo: 'select',
        relacao: 'usuarios',
        filtro: { perfil: 'CAPITAO' },
        perfis: A,
        requerido: true,
      },
    ],
  },

  jogadores: {
    titulo: 'Jogadores',
    singular: 'Jogador',
    vazio: 'Cadastre primeiro a equipe e depois os jogadores.',
    rota: '/jogadores',
    servico: jogadorService,
    rotulo: nome,
    perfisLeitura: T,
    perfisCriacao: AC,
    perfisEdicao: AC,
    perfisExclusao: AC,
    permissaoLinha: (u, r) => {
      const dona = ehAdmin(u) || ehCapitaoDaEquipe(u, r.equipe);
      return { editar: dona, excluir: dona };
    },
    colunas: [
      { label: 'Nome', valor: (r) => r.nome },
      { label: 'Camisa', tipo: 'numero', valor: (r) => r.numero_camisa },
      { label: 'Posição', valor: (r) => r.posicao },
      { label: 'Equipe', tipo: 'equipe', valor: (r) => r.equipe },
    ],
    campos: [
      { nome: 'nome', label: 'Nome', tipo: 'text', requerido: true },
      { nome: 'numero_camisa', label: 'Número da camisa', tipo: 'number', max: 99, requerido: true },
      { nome: 'posicao', label: 'Posição', tipo: 'text', requerido: true },
      { nome: 'equipe_id', label: 'Equipe', tipo: 'select', relacao: 'equipes', requerido: true },
    ],
  },

  inscricoes: {
    titulo: 'Inscrições em campeonatos',
    singular: 'Inscrição',
    feminino: true,
    vazio: 'As equipes inscritas nos campeonatos aparecem aqui.',
    rota: '/inscricoes',
    servico: inscricaoService,
    rotulo: (i) => `${i.campeonato?.nome ?? ''} - ${i.equipe?.nome ?? ''}`,
    perfisLeitura: T,
    perfisCriacao: AC,
    perfisEdicao: A,
    perfisExclusao: AC,
    permissaoLinha: (u, r) => ({
      editar: ehAdmin(u),
      excluir: ehAdmin(u) || ehCapitaoDaEquipe(u, r.equipe),
    }),
    colunas: [
      { label: 'Campeonato', valor: (r) => r.campeonato?.nome ?? '-' },
      { label: 'Equipe', tipo: 'equipe', valor: (r) => r.equipe },
      { label: 'Status', tipo: 'status', valor: (r) => r.status },
      { label: 'Pontos', tipo: 'numero', valor: (r) => r.pontos },
    ],
    campos: [
      { nome: 'campeonato_id', label: 'Campeonato', tipo: 'select', relacao: 'campeonatos', requerido: true },
      { nome: 'equipe_id', label: 'Equipe', tipo: 'select', relacao: 'equipes', requerido: true },
      { nome: 'status', label: 'Status', tipo: 'select', opcoesFixas: InscricaoCampeonato.STATUS, padrao: 'PENDENTE', perfis: A },
    ],
  },

  partidas: {
    titulo: 'Partidas',
    singular: 'Partida',
    feminino: true,
    vazio: 'As partidas marcadas aparecem aqui.',
    rota: '/partidas',
    servico: partidaService,
    rotulo: (p) => `#${p.id} ${p.mandante?.nome ?? ''} x ${p.visitante?.nome ?? ''}`,
    filtroOpcoes: (u) => (u.perfil === 'ARBITRO' ? { arbitro_id: u.id } : {}),
    perfisLeitura: T,
    perfisCriacao: A,
    perfisEdicao: AA,
    perfisExclusao: A,
    permissaoLinha: (u, r) => ({
      editar: ehAdmin(u) || arbitroPodeAlterar(u, r),
      excluir: ehAdmin(u),
    }),
    acoesLinha: [
      {
        label: 'Lançar súmula',
        href: (r) => `/sumulas/novo?partida_id=${r.id}`,
        permite: (u, r) => ehAdmin(u) || arbitroPodeAlterar(u, r),
      },
    ],
    colunas: [
      { label: 'Data e local', tipo: 'dupla', valor: (r) => [formatarDataHora(r.data_hora), r.local] },
      { label: 'Partida', tipo: 'confronto', valor: (r) => r },
      { label: 'Status', tipo: 'status', valor: (r) => r.status },
      { label: 'Árbitro', valor: (r) => r.arbitro?.nome ?? '-' },
    ],
    campos: [
      { nome: 'data_hora', label: 'Data e hora', tipo: 'datetime-local', requerido: true, perfis: A },
      { nome: 'local', label: 'Local', tipo: 'text', requerido: true, perfis: A },
      { nome: 'campeonato_id', label: 'Campeonato', tipo: 'select', relacao: 'campeonatos', requerido: true, perfis: A },
      { nome: 'equipe_mandante_id', label: 'Mandante', tipo: 'select', relacao: 'equipes', requerido: true, perfis: A },
      { nome: 'equipe_visitante_id', label: 'Visitante', tipo: 'select', relacao: 'equipes', requerido: true, perfis: A },
      {
        nome: 'arbitro_id',
        label: 'Árbitro',
        tipo: 'select',
        relacao: 'usuarios',
        filtro: { perfil: 'ARBITRO' },
        perfis: A,
      },
      { nome: 'placar_mandante', label: 'Placar mandante', tipo: 'number', padrao: 0, perfis: AA },
      { nome: 'placar_visitante', label: 'Placar visitante', tipo: 'number', padrao: 0, perfis: AA },
      { nome: 'status', label: 'Status', tipo: 'select', opcoesFixas: Partida.STATUS, requerido: true, padrao: 'AGENDADA', perfis: AA },
    ],
  },

  sumulas: {
    titulo: 'Súmulas',
    singular: 'Súmula',
    feminino: true,
    vazio: 'Para lançar uma súmula, abra a lista de partidas e use o botão “Lançar súmula”.',
    rota: '/sumulas',
    servico: sumulaService,
    rotulo: (s) => `${s.jogador?.nome ?? ''} (partida #${s.partida_id})`,
    filtrosQuery: ['partida_id'],
    ocultarNovo: true,
    perfisLeitura: T,
    perfisCriacao: AA,
    perfisEdicao: AA,
    perfisExclusao: AA,
    permissaoLinha: (u, r) => {
      const pode = ehAdmin(u) || arbitroPodeAlterar(u, r.partida);
      return { editar: pode, excluir: pode };
    },
    colunas: [
      { label: 'Partida', valor: (r) => `#${r.partida_id} ${r.partida?.mandante?.nome ?? ''} x ${r.partida?.visitante?.nome ?? ''}` },
      { label: 'Jogador', valor: (r) => r.jogador?.nome ?? '-' },
      { label: 'Gols/Pontos', tipo: 'numero', valor: (r) => r.gols_pontos },
      { label: 'Assistências', tipo: 'numero', valor: (r) => r.assistencias },
      { label: 'Amarelos', tipo: 'numero', valor: (r) => r.cartoes_amarelos },
      { label: 'Vermelhos', tipo: 'numero', valor: (r) => r.cartoes_vermelhos },
    ],
    campos: [
      { nome: 'partida_id', label: 'Partida', tipo: 'select', relacao: 'partidas', requerido: true },
      {
        nome: 'jogador_id',
        label: 'Jogador (somente das equipes da partida)',
        tipo: 'select',
        relacao: 'jogadores',
        requerido: true,
        filtroContextual: async (ctx) => {
          const partida = ctx.partida_id ? await Partida.findByPk(ctx.partida_id) : null;
          return partida
            ? { equipe_id: [partida.equipe_mandante_id, partida.equipe_visitante_id] }
            : { id: null };
        },
      },
      { nome: 'gols_pontos', label: 'Gols / pontos', tipo: 'number', padrao: 0 },
      { nome: 'assistencias', label: 'Assistências', tipo: 'number', padrao: 0 },
      { nome: 'cartoes_amarelos', label: 'Cartões amarelos', tipo: 'number', padrao: 0 },
      { nome: 'cartoes_vermelhos', label: 'Cartões vermelhos', tipo: 'number', padrao: 0 },
    ],
  },
};
