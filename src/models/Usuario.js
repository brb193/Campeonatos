const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

const PERFIS = ['ADMIN', 'CAPITAO', 'ARBITRO'];

module.exports = (sequelize) => {
  const Usuario = sequelize.define(
    'Usuario',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nome: { type: DataTypes.STRING(120), allowNull: false },
      email: { type: DataTypes.STRING(160), allowNull: false, validate: { isEmail: true } },
      senha: { type: DataTypes.STRING(255), allowNull: false },
      perfil: { type: DataTypes.ENUM(...PERFIS), allowNull: false, defaultValue: 'CAPITAO' },
    },
    {
      tableName: 'usuarios',
      indexes: [{ unique: true, fields: ['email'] }],
      defaultScope: { attributes: { exclude: ['senha'] } },
      scopes: { comSenha: { attributes: {} } },
      hooks: {
        beforeCreate: async (usuario) => {
          usuario.senha = await bcrypt.hash(usuario.senha, 10);
        },
        beforeUpdate: async (usuario) => {
          if (usuario.changed('senha')) {
            usuario.senha = await bcrypt.hash(usuario.senha, 10);
          }
        },
      },
    }
  );

  Usuario.PERFIS = PERFIS;

  Usuario.prototype.verificarSenha = function verificarSenha(senhaPura) {
    return bcrypt.compare(senhaPura, this.senha);
  };

  return Usuario;
};
