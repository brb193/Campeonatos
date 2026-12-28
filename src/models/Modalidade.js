const { DataTypes } = require('sequelize');
const { CODIGOS } = require('../regras/modalidades');

module.exports = (sequelize) =>
  sequelize.define(
    'Modalidade',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nome: { type: DataTypes.STRING(80), allowNull: false },
      // Define pontuação, empate e placar (src/regras/modalidades.js).
      regra: { type: DataTypes.ENUM(...CODIGOS), allowNull: false },
      qtd_jogadores_campo: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
      descricao: { type: DataTypes.TEXT },
    },
    {
      tableName: 'modalidades',
      indexes: [{ unique: true, fields: ['nome'] }],
    }
  );
