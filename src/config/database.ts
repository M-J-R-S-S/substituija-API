import "dotenv/config";
import pg from "pg";
import { Sequelize } from "sequelize";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL não definida. Copie .env.example para .env e cole a connection string do Neon.");
}

const bancoLocal = /@(localhost|127\.0\.0\.1)|host=/.test(url);

export const sequelize = new Sequelize(url, {
  dialect: "postgres",
  dialectModule: pg, // necessário para o bundler da Vercel enxergar o driver
  logging: false,
  dialectOptions: bancoLocal
    ? {}
    : { ssl: { require: true, rejectUnauthorized: false } }, // Neon exige SSL
  pool: { max: 3, min: 0, idle: 10000, acquire: 30000 }, // poucas conexões: ambiente serverless
});

let pronto: Promise<void> | null = null;

/** Cria as tabelas que ainda não existem (uma única vez por instância). */
export function iniciarBanco(): Promise<void> {
  if (!pronto) {
    pronto = (async () => {
      // Importa os models para registrar tabelas e relacionamentos antes do sync.
      await import("../models");
      await sequelize.authenticate();
      await sequelize.sync();
    })().catch((erro) => {
      pronto = null; // permite tentar de novo na próxima requisição
      throw erro;
    });
  }
  return pronto;
}
