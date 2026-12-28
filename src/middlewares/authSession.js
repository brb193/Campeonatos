module.exports = (req, res, next) => {
  const usuario = req.session && req.session.usuario;

  if (!usuario) {
    req.session.destino = req.originalUrl;
    return res.redirect('/login');
  }

  res.locals.usuarioLogado = usuario;
  req.usuario = usuario;
  return next();
};

//diz quem é o usuario logado, se não estiver logado, redireciona para login. Caso esteja logado, 
//adiciona o usuario no req.usuario e res.locals.usuarioLogado