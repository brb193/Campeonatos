const sequelize = require('../config/database');

const Usuario = require('./Usuario')(sequelize);
const Modalidade = require('./Modalidade')(sequelize);
const Campeonato = require('./Campeonato')(sequelize);
const Equipe = require('./Equipe')(sequelize);
const InscricaoCampeonato = require('./InscricaoCampeonato')(sequelize);
const Jogador = require('./Jogador')(sequelize);
const Partida = require('./Partida')(sequelize);
const SumulaEstatistica = require('./SumulaEstatistica')(sequelize);
const Sessao = require('./Sessao')(sequelize);

Modalidade.hasMany(Campeonato, { foreignKey: { name: 'modalidade_id', allowNull: false }, as: 'campeonatos' });
Campeonato.belongsTo(Modalidade, { foreignKey: { name: 'modalidade_id', allowNull: false }, as: 'modalidade' });

Usuario.hasMany(Equipe, { foreignKey: { name: 'capitao_id', allowNull: false }, as: 'equipes' });
Equipe.belongsTo(Usuario, { foreignKey: { name: 'capitao_id', allowNull: false }, as: 'capitao' });

Equipe.hasMany(Jogador, { foreignKey: { name: 'equipe_id', allowNull: false }, as: 'jogadores', onDelete: 'CASCADE' });
Jogador.belongsTo(Equipe, { foreignKey: { name: 'equipe_id', allowNull: false }, as: 'equipe' });

Campeonato.hasMany(Partida, { foreignKey: { name: 'campeonato_id', allowNull: false }, as: 'partidas', onDelete: 'CASCADE' });
Partida.belongsTo(Campeonato, { foreignKey: { name: 'campeonato_id', allowNull: false }, as: 'campeonato' });

Equipe.hasMany(Partida, { foreignKey: { name: 'equipe_mandante_id', allowNull: false }, as: 'partidasComoMandante' });
Partida.belongsTo(Equipe, { foreignKey: { name: 'equipe_mandante_id', allowNull: false }, as: 'mandante' });

Equipe.hasMany(Partida, { foreignKey: { name: 'equipe_visitante_id', allowNull: false }, as: 'partidasComoVisitante' });
Partida.belongsTo(Equipe, { foreignKey: { name: 'equipe_visitante_id', allowNull: false }, as: 'visitante' });

Usuario.hasMany(Partida, { foreignKey: { name: 'arbitro_id', allowNull: true }, as: 'partidasArbitradas' });
Partida.belongsTo(Usuario, { foreignKey: { name: 'arbitro_id', allowNull: true }, as: 'arbitro' });

Campeonato.belongsToMany(Equipe, {
  through: InscricaoCampeonato,
  foreignKey: 'campeonato_id',
  otherKey: 'equipe_id',
  as: 'equipes',
});
Equipe.belongsToMany(Campeonato, {
  through: InscricaoCampeonato,
  foreignKey: 'equipe_id',
  otherKey: 'campeonato_id',
  as: 'campeonatos',
});
InscricaoCampeonato.belongsTo(Campeonato, { foreignKey: 'campeonato_id', as: 'campeonato' });
InscricaoCampeonato.belongsTo(Equipe, { foreignKey: 'equipe_id', as: 'equipe' });

Partida.belongsToMany(Jogador, {
  through: SumulaEstatistica,
  foreignKey: 'partida_id',
  otherKey: 'jogador_id',
  as: 'jogadores',
});
Jogador.belongsToMany(Partida, {
  through: SumulaEstatistica,
  foreignKey: 'jogador_id',
  otherKey: 'partida_id',
  as: 'partidas',
});
SumulaEstatistica.belongsTo(Partida, { foreignKey: 'partida_id', as: 'partida' });
SumulaEstatistica.belongsTo(Jogador, { foreignKey: 'jogador_id', as: 'jogador' });

module.exports = {
  sequelize,
  Usuario,
  Modalidade,
  Campeonato,
  Equipe,
  InscricaoCampeonato,
  Jogador,
  Partida,
  SumulaEstatistica,
  Sessao,
};
