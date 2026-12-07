import "dotenv/config";
import { iniciarBanco, sequelize } from "../config/database";

iniciarBanco()
  .then(async () => {
    console.log("Tabelas criadas/verificadas com sucesso.");
    await sequelize.close();
  })
  .catch((erro) => {
    console.error("Falha ao sincronizar:", erro.message);
    process.exit(1);
  });
