const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'SumulaEstatistica',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      gols_pontos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
      assistencias: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
      cartoes_amarelos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
      cartoes_vermelhos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
    },
    {
      tableName: 'sumulas_estatisticas',
      indexes: [{ unique: true, fields: ['partida_id', 'jogador_id'] }],
    }
  );
