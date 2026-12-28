const crypto = require('crypto');

const METODOS_SEGUROS = ['GET', 'HEAD', 'OPTIONS'];

const iguais = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Todo formulário envia o token guardado na sessão (views/partials/csrf.ejs).
// Assim, outro site não consegue enviar formulários em nome do usuário logado.
module.exports = (req, res, next) => {
  res.locals.csrf = () => {
    if (!req.session.csrf) req.session.csrf = crypto.randomBytes(32).toString('hex');
    return req.session.csrf;
  };

  if (METODOS_SEGUROS.includes(req.method)) return next();

  const recebido = req.body && req.body._csrf;
  if (req.session.csrf && recebido && iguais(recebido, req.session.csrf)) return next();

  return res.status(403).render('erro', {
    titulo: 'Sessão expirada',
    mensagem: 'O formulário expirou. Volte, atualize a página e tente novamente.',
  });
};
