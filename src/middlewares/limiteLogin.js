const { rateLimit } = require('express-rate-limit');

const MENSAGEM = 'Muitas tentativas de login. Aguarde 15 minutos e tente novamente.';

// Conta só as tentativas que falham, somando o login web e o da API.
module.exports = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    if (req.originalUrl.startsWith('/api')) return res.status(429).json({ erro: MENSAGEM });
    return res.status(429).render('login', { titulo: 'Entrar', erro: MENSAGEM, email: req.body?.email });
  },
});
