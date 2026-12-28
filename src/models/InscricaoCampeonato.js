const { DataTypes } = require('sequelize');

const STATUS = ['PENDENTE', 'APROVADA', 'RECUSADA'];

module.exports = (sequelize) => {
  const InscricaoCampeonato = sequelize.define(
    'InscricaoCampeonato',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      status: { type: DataTypes.ENUM(...STATUS), allowNull: false, defaultValue: 'PENDENTE' },
      pontos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    {
      tableName: 'inscricoes_campeonato',
      indexes: [{ unique: true, fields: ['campeonato_id', 'equipe_id'] }],
    }
  );

  InscricaoCampeonato.STATUS = STATUS;

  return InscricaoCampeonato;
};
