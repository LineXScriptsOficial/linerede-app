# Line Rede - Encurtador

Painel do usuário, `/r/slug`, etapas, saques e admin. As etapas abrem artigos de um **blog externo**
(`BLOG_BASE_URL`), que inclui `<script src="https://SEU_DOMINIO/safelink.js"></script>`.
O blog chama `/api/step/info` e `/api/step/verify` deste projeto; o tempo mínimo é validado no servidor.

## Rodar
1. `cp .env.example .env` e preencha (ou `npm run setup`, que gera segredos e o banco).
2. `npm install && npm start`

## Produção
`NODE_ENV=production`, `DOMINIO=https://seudominio.com` (igual ao `ENCURTADOR_URL` do blog) e `BLOG_BASE_URL`.
Docker: `docker compose up -d` (usa `ENV_FILE=/data/.env`).

## Anúncios
Este projeto não carrega anúncios. Eles ficam no blog das etapas (código da rede parceira).
