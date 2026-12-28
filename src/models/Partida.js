const { DataTypes } = require('sequelize');

const STATUS = ['AGENDADA', 'FINALIZADA'];

module.exports = (sequelize) => {
  const Partida = sequelize.define(
    'Partida',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      data_hora: { type: DataTypes.DATE, allowNull: false },
      local: { type: DataTypes.STRING(160), allowNull: false },
      placar_mandante: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
      placar_visitante: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
      status: { type: DataTypes.ENUM(...STATUS), allowNull: false, defaultValue: 'AGENDADA' },
    },
    { tableName: 'partidas' }
  );

  Partida.STATUS = STATUS;

  return Partida;
};
