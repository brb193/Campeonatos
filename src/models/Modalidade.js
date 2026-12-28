const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'Modalidade',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nome: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      qtd_jogadores_campo: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
      descricao: { type: DataTypes.TEXT },
    },
    { tableName: 'modalidades' }
  );
