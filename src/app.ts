import cors from "cors";
import express from "express";
import { iniciarBanco } from "./config/database";
import { rotaNaoEncontrada, tratarErros } from "./middlewares/tratarErros";
import { rotas } from "./rotas";

export const app = express();

// O front (PWA) roda em outro domínio da Vercel, então a API precisa liberar CORS.
app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ nome: "SubstituiJá API", status: "ok", docs: "Rotas em /api" });
});

app.get("/saude", (_req, res) => {
  res.json({ status: "ok" });
});

// Garante que as tabelas existem no Neon antes de atender qualquer rota da API.
app.use("/api", async (_req, _res, next) => {
  await iniciarBanco();
  next();
});
app.use("/api", rotas);

app.use(rotaNaoEncontrada);
app.use(tratarErros);
