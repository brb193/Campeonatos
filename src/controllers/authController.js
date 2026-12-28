const authService = require('../services/authService');
const { HttpError } = require('../utils/erros');

module.exports = {
  formularioLogin(req, res) {
    if (req.session.usuario) return res.redirect('/');
    return res.render('login', { titulo: 'Entrar', erro: null });
  },

  async login(req, res) {
    try {
      const usuario = await authService.autenticar(req.body.email, req.body.senha);
      const destino = req.session.destino || '/';
      // Troca o identificador da sessão no login (evita fixação de sessão).
      await new Promise((ok, falha) => {
        req.session.regenerate((err) => (err ? falha(err) : ok()));
      });
      req.session.usuario = usuario;
      res.redirect(destino);
    } catch (err) {
      const mensagem = err instanceof HttpError ? err.message : 'Não foi possível entrar agora.';
      res.status(401).render('login', { titulo: 'Entrar', erro: mensagem, email: req.body.email });
    }
  },

  logout(req, res) {
    req.session.destroy(() => res.redirect('/login'));
  },

  inicio(req, res) {
    res.render('home', { titulo: 'Início' });
  },
};
