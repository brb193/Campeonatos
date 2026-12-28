require('dotenv').config();
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  logging: false,
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  },
  define: {
    underscored: true,
    timestamps: true,
    // Usado pelos testes de integração, que rodam em um schema separado.
    ...(process.env.DB_SCHEMA ? { schema: process.env.DB_SCHEMA } : {}),
  },
});

module.exports = sequelize;
