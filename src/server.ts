// Servidor local (desenvolvimento). Na Vercel quem roda é api/index.ts.
import "dotenv/config";

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET não definido. Copie .env.example para .env e preencha.");
  process.exit(1);
}

import { app } from "./app";
import { iniciarBanco } from "./config/database";

const porta = Number(process.env.PORT ?? 3000);

iniciarBanco()
  .then(() => {
    app.listen(porta, () => {
      console.log(`SubstituiJá API rodando em http://localhost:${porta}`);
    });
  })
  .catch((erro) => {
    console.error("Não foi possível conectar ao banco:", erro.message);
    process.exit(1);
  });
