const { DataTypes } = require('sequelize');

const STATUS = ['ABERTO', 'EM_ANDAMENTO', 'FINALIZADO'];

module.exports = (sequelize) => {
  const Campeonato = sequelize.define(
    'Campeonato',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nome: { type: DataTypes.STRING(120), allowNull: false },
      data_inicio: { type: DataTypes.DATEONLY, allowNull: false },
      data_fim: { type: DataTypes.DATEONLY, allowNull: false },
      status: { type: DataTypes.ENUM(...STATUS), allowNull: false, defaultValue: 'ABERTO' },
    },
    { tableName: 'campeonatos' }
  );

  Campeonato.STATUS = STATUS;

  return Campeonato;
};
