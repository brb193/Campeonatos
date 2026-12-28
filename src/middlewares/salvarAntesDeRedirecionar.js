// O navegador segue o redirecionamento assim que recebe os cabeçalhos. Sem isto, ele poderia
// abrir a próxima página antes de o login ou a mensagem de aviso estarem gravados no banco.
module.exports = (req, res, next) => {
  const redirecionar = res.redirect.bind(res);
  res.redirect = (...args) => {
    if (!req.session) return redirecionar(...args);
    return req.session.save((err) => (err ? next(err) : redirecionar(...args)));
  };
  next();
};
