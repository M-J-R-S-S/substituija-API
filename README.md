# SubstituiJá — API (Express + Sequelize + PostgreSQL/Neon)

API REST da plataforma SubstituiJá, pronta para rodar na **Vercel** com banco **PostgreSQL no Neon**.

**Entidades e relacionamentos:** `Empresa 1:N Vaga`, `Vaga 1:N Candidatura N:1 Profissional`, `Vaga 1:N Avaliacao`.

## Rodar localmente

```bash
npm install
cp .env.example .env     # preencha DATABASE_URL (Neon) e JWT_SECRET
npm run dev              # http://localhost:3000
```

As tabelas são criadas automaticamente (`sequelize.sync()`) na primeira execução.
Para criá-las sem subir o servidor: `npm run db:sync`.

## 1. Banco no Neon

1. Crie conta em https://neon.tech e clique em **Create project** (região `sa-east-1`, São Paulo).
2. No painel do projeto, clique em **Connect** e copie a *connection string*
   (`postgresql://...neon.tech/neondb?sslmode=require`).
3. Cole em `DATABASE_URL` no `.env` e rode `npm run db:sync`. As 5 tabelas aparecem em **Tables** no Neon.

## 2. Publicar na Vercel

1. Suba esta pasta para um repositório no GitHub (o repo do **backend**).
2. Em https://vercel.com: **Add New → Project** → importe o repositório.
3. Em **Environment Variables** adicione `DATABASE_URL` (a do Neon) e `JWT_SECRET` (texto longo e aleatório).
4. **Deploy**. Teste `https://SEU-BACKEND.vercel.app/saude` → `{"status":"ok"}`.

O arquivo `api/index.ts` exporta o app Express e o `vercel.json` encaminha todas as rotas para ele.

## Autenticação

`POST /api/auth/login` devolve `token`. Nas rotas protegidas envie `Authorization: Bearer <token>`.

## Rotas

| Método | Rota | Quem | O que faz |
| --- | --- | --- | --- |
| POST | `/api/auth/empresas` | público | Cadastra empresa |
| POST | `/api/auth/profissionais` | público | Cadastra profissional |
| POST | `/api/auth/login` | público | Login (`email`, `senha`, `tipo`: EMPRESA ou PROFISSIONAL) |
| GET | `/api/empresas/me` | empresa | Dados da empresa |
| GET/PUT | `/api/empresas/me/assinatura` | empresa | Consulta / troca o plano |
| GET/PATCH | `/api/profissionais/me` | profissional | Ver / atualizar perfil e disponibilidade |
| GET | `/api/profissionais?categoria=&funcao=` | empresa | Profissionais disponíveis |
| GET | `/api/vagas?busca=` | público | Pesquisa vagas abertas |
| GET | `/api/vagas/:id` | público | Detalhe da vaga |
| GET | `/api/vagas/minhas` | empresa | Vagas da empresa |
| POST | `/api/vagas` | empresa | Cria vaga |
| PUT | `/api/vagas/:id` | empresa dona | Edita vaga aberta |
| PATCH | `/api/vagas/:id/status` | empresa dona | Conclui (`concluida`) ou cancela (`cancelada`) |
| DELETE | `/api/vagas/:id` | empresa dona | Remove vaga |
| POST/GET | `/api/vagas/:id/solicitacoes` | empresa dona | Convida profissionais / acompanha respostas |
| GET | `/api/solicitacoes/minhas?status=` | profissional | Convites recebidos |
| PATCH | `/api/solicitacoes/:id/aceitar` | profissional | Aceita (vaga vira `preenchida`) |
| PATCH | `/api/solicitacoes/:id/recusar` | profissional | Recusa |
| POST/GET | `/api/vagas/:id/avaliacoes` | participantes da vaga | Avalia (nota 1–5) / lista |

## Estrutura

```text
api/index.ts        # entrada serverless da Vercel
src/models/         # models Sequelize + relacionamentos
src/persistencia/   # DAOs (consultas via Sequelize)
src/dominio/        # entidades e regras de negócio
src/controladores/  # regras de cada endpoint
src/middlewares/    # autenticação e tratamento de erros
src/rotas/          # mapa de rotas
src/config/         # conexão Sequelize + sync
```
