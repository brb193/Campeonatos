require('dotenv').config();
const { sequelize, Usuario, Modalidade } = require('../models');
const { REGRAS } = require('../regras/modalidades');

const PRODUCAO = process.env.NODE_ENV === 'production';

const usuariosDeTeste = [
  { nome: 'Administrador', email: 'admin@teste.com', senha: 'Admin@123', perfil: 'ADMIN' },
  { nome: 'Capitão Teste', email: 'capitao@teste.com', senha: 'Capitao@123', perfil: 'CAPITAO' },
  { nome: 'Árbitro Teste', email: 'arbitro@teste.com', senha: 'Arbitro@123', perfil: 'ARBITRO' },
];

const descricoes = {
  FUTSAL: 'Vitória vale 3 pontos e empate vale 1.',
  VOLEI_AREIA: 'Duplas, em melhor de 3 sets. Vitória vale 2 pontos e derrota vale 1.',
  BASQUETE_3X3: 'Jogo até 21 pontos ou 10 minutos. Classificação por número de vitórias.',
};

const usuariosIniciais = () => {
  const { ADMIN_EMAIL, ADMIN_SENHA, ADMIN_NOME } = process.env;
  const admin =
    ADMIN_EMAIL && ADMIN_SENHA
      ? [{ nome: ADMIN_NOME || 'Administrador', email: ADMIN_EMAIL, senha: ADMIN_SENHA, perfil: 'ADMIN' }]
      : [];
  // As senhas de teste são públicas no repositório: nunca vão para produção.
  if (!PRODUCAO) return [...admin, ...usuariosDeTeste];
  if (!admin.length) throw new Error('Em produção, defina ADMIN_EMAIL e ADMIN_SENHA.');
  return admin;
};

const executarSeed = async () => {
  const usuarios = usuariosIniciais();
  await sequelize.authenticate();
  // Atenção: "alter" apaga do banco as colunas que não existem mais nos models.
  await sequelize.sync({ alter: true });

  for (const dados of usuarios) {
    await Usuario.findOrCreate({ where: { email: dados.email }, defaults: dados });
  }

  for (const [regra, { rotulo, jogadores }] of Object.entries(REGRAS)) {
    await Modalidade.findOrCreate({
      where: { nome: rotulo },
      defaults: { nome: rotulo, regra, qtd_jogadores_campo: jogadores, descricao: descricoes[regra] },
    });
  }

  console.log(`Seed concluído: ${usuarios.length} usuário(s) e ${Object.keys(REGRAS).length} modalidades disponíveis.`);
};

executarSeed()
  .catch((err) => {
    console.error('Falha ao executar seed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
