# Guia rápido de deploy - Line Rede

## Instalação automática (VPS com PM2)
```
npm install
npm run fotos      # baixa fotos reais do Unsplash para as capas (precisa de internet; mantém a capa atual se falhar)
npm run setup      # cria o .env, gera segredos de 64 hex, cria o banco e confere as capas
npm run check      # valida banco, 44 imagens, home em modo blog, sitemap e robots
pm2 start ecosystem.config.js && pm2 save
```
Ajuste apenas `DB_*`, `DOMINIO` e `ADSENSE_CLIENT_ID` no `.env` quando tiver os dados.

## Docker (um comando)
```
DB_PASS=uma_senha_forte DOMINIO=https://seusite.com docker compose up -d --build
```
O contêiner roda `npm run setup`, cria o banco, inicializa as tabelas e sobe o `server.js`. O `.env` e os segredos ficam no volume `/data`.
4. Painel de saques (app separado): veja `painel-saques/LEIA-ME.txt`.

## Fase 1 - Aprovação do AdSense
```
SITE_MODE=blog
MONETIZATION_NETWORK=adsense
ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX
DOMINIO=https://seu-blog.com
```
- A home vira um portal de conteúdo (busca, categorias, paginação). Menus só mostram Início, Categorias, Sobre Nós, Contato, Privacidade e Termos.
- `/login`, `/cadastro` e `/dashboard` continuam acessíveis por URL direta, com noindex, sem anúncios e fora do sitemap.
- O AdSense só carrega em `/blog/:slug`. O `ads.txt` é gerado em `/ads.txt`.
- Envie `https://seu-blog.com/sitemap.xml` no Search Console e peça a revisão no AdSense.
- Use um domínio exclusivo para o blog. Não rode o encurtador monetizado nesse mesmo domínio.

## Fase 2 - Operação completa
Recomendado: o encurtador num domínio separado do blog aprovado.
```
SITE_MODE=full
MONETIZATION_NETWORK=adsterra
ADSTERRA_AD_1= ... ADSTERRA_AD_4=
```
- As etapas nunca usam AdSense, mesmo com `adsense` ou `hybrid`.
- Para o blog aprovado continuar com AdSense, mantenha-o numa instalação própria com `SITE_MODE=blog`.

## Domínios extras para as etapas
1. Aponte o novo domínio (DNS) para o servidor ou instale o projeto em outro servidor com o mesmo `.env` de banco e o mesmo `SAFELINK_SECRET_KEY`.
2. Adicione em `BLOG_DOMAINS=https://etapas1.com,https://etapas2.com` e reinicie.
3. Cada clique é sorteado entre os domínios e segue com um token assinado (HMAC, expiração e hash do IP).

## Autores reais (EEAT)
Por padrão, os artigos exibem a caixa "Redação Line Rede". Para mostrar autores, copie `views/autores.exemplo.json` para `views/autores.json` e preencha **somente com pessoas reais** e informações verdadeiras (formação, experiência).

## Espaços de anúncio do blog (AdSense)
Os espaços já existem no layout e ficam **ocultos** (sem caixa vazia) até você preencher o ID do bloco no `.env`:
```
ADSENSE_SLOT_HOME=            # banner entre o destaque e os artigos recentes
ADSENSE_SLOT_SIDEBAR=         # bloco vertical na barra lateral (só desktop)
ADSENSE_SLOT_ARTIGO_TOPO=     # logo após a imagem de capa
ADSENSE_SLOT_ARTIGO_MEIO=     # no meio do texto
ADSENSE_SLOT_ARTIGO_FIM=      # no fim da leitura
```
Crie os blocos no painel do AdSense (Anúncios > Por bloco de anúncios) e cole o `data-ad-slot` de cada um. Reinicie o servidor.
