const authService = require('../services/authService');
const { HttpError } = require('../utils/erros');

module.exports = {
  formularioLogin(req, res) {
    if (req.session.usuario) return res.redirect('/');
    return res.render('login', { titulo: 'Entrar', erro: null });
  },

  async login(req, res) {
    try {
      req.session.usuario = await authService.autenticar(req.body.email, req.body.senha);
      const destino = req.session.destino || '/';
      delete req.session.destino;
      res.redirect(destino);
    } catch (err) {
      const mensagem = err instanceof HttpError ? err.message : 'Não foi possível entrar agora.';
      res.status(401).render('login', { titulo: 'Entrar', erro: mensagem });
    }
  },

  logout(req, res) {
    req.session.destroy(() => res.redirect('/login'));
  },

  inicio(req, res) {
    res.render('home', { titulo: 'Início' });
  },
};
