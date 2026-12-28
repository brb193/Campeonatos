const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'Equipe',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nome: { type: DataTypes.STRING(120), allowNull: false },
      cidade: { type: DataTypes.STRING(120), allowNull: false },
      escudo_url: { type: DataTypes.STRING(500), validate: { isUrl: true } },
    },
    { tableName: 'equipes' }
  );
