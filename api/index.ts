// Entrada serverless da Vercel: exporta o app Express sem chamar listen().
import { app } from "../src/app";

export default app;
