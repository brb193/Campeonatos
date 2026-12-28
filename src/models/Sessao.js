const { DataTypes } = require('sequelize');

// Sessões do login web, usadas pelo connect-session-sequelize.
module.exports = (sequelize) =>
  sequelize.define(
    'Sessao',
    {
      sid: { type: DataTypes.STRING(64), primaryKey: true },
      expires: { type: DataTypes.DATE },
      data: { type: DataTypes.TEXT },
    },
    { tableName: 'sessoes' }
  );
