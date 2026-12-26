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

## Painel admin, selos, níveis e verificação
- O painel admin (aqui em `/admin` e no projeto separado `line-rede-admin`) grava as configurações no banco, na tabela
  `configuracoes`. O site lê essas configurações a cada poucos segundos: modo manutenção, travas, CPM, saque mínimo,
  comissão de convite e dias de saque.
- **Selos** por tempo de conta: Iniciante, Intermediário e Veterano. A data de criação aparece no perfil do usuário.
- **Níveis** por cliques válidos, com bônus opcional sobre o ganho de cada clique.
- **Verificado**: o usuário vê os critérios em "Nível e Verificação" e pede a verificação; o admin aprova ou recusa.
- Testes das regras: `npm test`.
