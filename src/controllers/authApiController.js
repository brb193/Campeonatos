const jwt = require('jsonwebtoken');
const authService = require('../services/authService');
const { HttpError } = require('../utils/erros');

const EXPIRA_EM = process.env.JWT_EXPIRES_IN || '8h';

module.exports = {
  async login(req, res) {
    const { email, senha } = req.body || {};
    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    }
    try {
      const usuario = await authService.autenticar(email, senha);
      const token = jwt.sign(
        { sub: usuario.id, nome: usuario.nome, perfil: usuario.perfil },
        process.env.JWT_SECRET,
        { expiresIn: EXPIRA_EM }
      );
      return res.json({ token, tipo: 'Bearer', expiraEm: EXPIRA_EM, usuario });
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      return res.status(status).json({ erro: status === 500 ? 'Erro interno do servidor.' : err.message });
    }
  },
};
