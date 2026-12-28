const { Usuario } = require('../models');
const { HttpError } = require('../utils/erros');

module.exports = {
  async autenticar(email, senha) {
    if (typeof email !== 'string' || typeof senha !== 'string') {
      throw new HttpError(401, 'E-mail ou senha inválidos.');
    }
    const usuario = email ? await Usuario.unscoped().findOne({ where: { email } }) : null;
    if (!usuario || !(await usuario.verificarSenha(senha))) {
      throw new HttpError(401, 'E-mail ou senha inválidos.');
    }
    return { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil };
  },
};
