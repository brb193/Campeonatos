const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'Jogador',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nome: { type: DataTypes.STRING(120), allowNull: false },
      numero_camisa: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 0, max: 99 } },
      posicao: { type: DataTypes.STRING(60), allowNull: false },
    },
    {
      tableName: 'jogadores',
      indexes: [{ unique: true, fields: ['equipe_id', 'numero_camisa'] }],
    }
  );
