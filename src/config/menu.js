// Menu do painel, na ordem de uso de cada perfil.
const item = (href, label, descricao) => ({ href, label, descricao });

const inicio = item('/', 'Início');
const sumulas = item('/sumulas', 'Súmulas', 'Estatísticas dos jogadores em cada partida.');

module.exports = {
  ADMIN: [
    inicio,
    item('/campeonatos', 'Campeonatos', 'Crie campeonatos e acompanhe o andamento.'),
    item('/inscricoes', 'Inscrições', 'Aprove ou recuse as equipes inscritas.'),
    item('/partidas', 'Partidas', 'Marque jogos, escale árbitros e confira placares.'),
    sumulas,
    item('/equipes', 'Equipes', 'Equipes cadastradas e seus capitães.'),
    item('/jogadores', 'Jogadores', 'Elenco de todas as equipes.'),
    item('/modalidades', 'Modalidades', 'Esportes e regras de pontuação.'),
    item('/usuarios', 'Usuários', 'Contas de administradores, capitães e árbitros.'),
  ],
  CAPITAO: [
    inicio,
    item('/equipes', 'Equipes', 'Cadastre sua equipe e veja as demais.'),
    item('/jogadores', 'Meu elenco', 'Jogadores das suas equipes.'),
    item('/inscricoes', 'Inscrições', 'Inscreva sua equipe e acompanhe a aprovação.'),
    item('/partidas', 'Jogos', 'Datas, locais e placares.'),
    item('/campeonatos', 'Campeonatos', 'Veja quais estão com inscrições abertas.'),
    sumulas,
  ],
  ARBITRO: [
    inicio,
    item('/partidas', 'Minhas partidas', 'Lance as súmulas e finalize os jogos.'),
    item('/sumulas', 'Súmulas', 'Estatísticas das partidas que você apita.'),
    item('/campeonatos', 'Campeonatos', 'Campeonatos e seus períodos.'),
    item('/equipes', 'Equipes', 'Equipes e seus elencos.'),
  ],
};
