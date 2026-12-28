require('dotenv').config();
const { sequelize, Usuario, Modalidade } = require('../models');

const usuariosIniciais = [
  { nome: 'Administrador', email: 'admin@teste.com', senha: 'Admin@123', perfil: 'ADMIN' },
  { nome: 'Capitão Teste', email: 'capitao@teste.com', senha: 'Capitao@123', perfil: 'CAPITAO' },
  { nome: 'Árbitro Teste', email: 'arbitro@teste.com', senha: 'Arbitro@123', perfil: 'ARBITRO' },
];

const modalidadeInicial = {
  nome: 'Futebol',
  qtd_jogadores_campo: 11,
  descricao: 'Futebol de campo amador',
};

const executarSeed = async () => {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });

  for (const dados of usuariosIniciais) {
    await Usuario.findOrCreate({ where: { email: dados.email }, defaults: dados });
  }

  await Modalidade.findOrCreate({
    where: { nome: modalidadeInicial.nome },
    defaults: modalidadeInicial,
  });

  console.log('Seed concluído: usuários de teste e modalidade padrão disponíveis.');
};

executarSeed()
  .catch((err) => {
    console.error('Falha ao executar seed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
