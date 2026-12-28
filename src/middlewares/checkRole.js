module.exports = (perfisPermitidos) => (req, res, next) => {
  const usuario = req.usuario;

  if (!usuario) {
    return res.status(401).json({ erro: 'Usuário não autenticado.' });
  }

  if (!perfisPermitidos.includes(usuario.perfil)) {
    if (req.originalUrl.startsWith('/api')) {
      return res.status(403).json({ erro: 'Acesso negado para o perfil informado.' });
    }
    return res.status(403).render('erro', {
      titulo: 'Acesso restrito',
      mensagem: 'O seu perfil não tem acesso a esta página.',
    });
  }

  return next();
};
//Confere se o perfil do usuario pode fazer a ação, caso não possa, retorna 403.
//  Caso o usuário não esteja autenticado, retorna 401.