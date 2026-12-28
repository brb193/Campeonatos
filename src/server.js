require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 3000;

const iniciar = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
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
