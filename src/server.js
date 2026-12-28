require('dotenv').config();

const OBRIGATORIAS = ['DATABASE_URL', 'SESSION_SECRET', 'JWT_SECRET'];
const ausentes = OBRIGATORIAS.filter((nome) => !process.env[nome]);
if (ausentes.length) {
  console.error(`Configure no .env: ${ausentes.join(', ')}`);
  process.exit(1);
}

const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 3000;

const iniciar = async () => {
  try {
    await sequelize.authenticate();
    // Cria as tabelas que faltam, sem mexer em colunas existentes.
    // Depois de mudar um model, rode "npm run seed" para atualizar as tabelas.
    await sequelize.sync();
    app.listen(PORT, () => {
      console.log(`Servidor web: http://localhost:${PORT}/login`);
      console.log(`API: http://localhost:${PORT}/api/v1`);
      console.log(`Documentação: http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    console.error('Falha ao iniciar o servidor:', err.message);
    process.exit(1);
  }
};

iniciar();
