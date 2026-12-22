# Line Rede - ENCURTADOR (projeto separado)

Painel do usuario, /r/slug, etapas, saques, admin. Usa o MESMO MySQL do projeto `line-rede-blog`.
O /blog deste projeto serve apenas de pagina de etapa (noindex). O blog publico e o outro projeto.

1. `npm install` e `npm start` -> http://localhost:3000
2. Etapas em artigos do Soares Blog: `USE_BLOG_ARTICLES_AS_STEPS=true` e `BLOG_BASE_URL` com o domínio do blog.
3. Nunca coloque AdSense aqui: MONETIZATION_NETWORK=none (ou adsterra).


## Soares Blog como etapas

As etapas dos links agora abrem artigos do **Soares Blog** (site separado deste).

1. No `.env`: `USE_BLOG_ARTICLES_AS_STEPS=true` e `BLOG_BASE_URL=` com o endereco do Soares Blog
   (`http://localhost:8080` no computador; o endereco publicado, com `https://`, em producao).
2. O encurtador lê categorias e slugs em `BLOG_BASE_URL/api/public/artigos` (guardados por 10 minutos),
   evita repetir artigos na sequência e sorteia categorias com artigos suficientes para as etapas restantes.
3. O botão e a contagem aparecem de forma igual para visitantes diretos e vindos do encurtador.
   Nas sequências do encurtador, o blog chama `/api/step/info` e `/api/step/verify` deste encurtador.
   O endereço do encurtador fica no
   Soares Blog, em `src/lib/encurtador.ts` (`ENCURTADOR_URL`).
4. Para testar no computador: abra o Soares Blog (`npm run dev`, porta 8080) e este encurtador
   (`npm start`, porta 3000) ao mesmo tempo e acesse um link curto `/r/...`.
5. Se não houver artigos suficientes ou o Soares Blog estiver fora do ar, o link informa indisponibilidade e não pula para um destino alternativo.


## Producao (enderecos de verdade)

No `.env` do encurtador:

```
NODE_ENV=production
DOMINIO=https://linerede.com
BLOG_BASE_URL=https://www.soaresblog.com
```

No Soares Blog, `src/lib/encurtador.ts` precisa ter `ENCURTADOR_URL = "https://linerede.com"`
(o mesmo endereco do `DOMINIO` acima). Depois de trocar, publique o blog de novo.
Se os dois enderecos forem diferentes, a etapa mostra "Falha de conexao. Recarregue a pagina.".
Com `NODE_ENV=production` o login so funciona em `https://`.


## Versão 3 - o que mudou

- Entrar e Criar conta mostram só o formulário (sem o painel lateral).
- "Esqueci minha senha" em `/esqueci-senha.html`: a pessoa informa o e-mail, recebe um link (vale 60 minutos e só funciona uma vez), cria a nova senha em `/redefinir-senha.html` e volta para a tela de entrar.
- Início com novo título e texto, sem a tabela de CPM e sem a Revista nos menus.
- Contato com dois botões iguais: WhatsApp e e-mail (fabinscripts@gmail.com).
- Painel: foto, nome e saldo no topo; Dashboard só com cliques e ganhos, com gráfico de 7, 14, 30 ou 90 dias comparado ao período anterior; os links ficam só em "Meus Links".
- Perfil com foto (a imagem é reduzida no navegador e guardada no banco, coluna `usuarios.avatar`).
- As páginas de etapa dos links (`/blog/...`) continuam funcionando; só saíram dos menus.

### Para o "Esqueci minha senha" enviar e-mail

1. Rode `npm install` (entrou a dependência `nodemailer`).
2. No `.env`, preencha `SMTP_USER` com o Gmail que vai enviar e `SMTP_PASS` com uma **senha de app** desse Gmail
   (Conta Google > Segurança > Verificação em duas etapas > Senhas de app). Não é a senha normal da conta.
3. Confira se `DOMINIO` está com o endereço do site: o link do e-mail usa esse endereço.
4. Reinicie o servidor. As colunas novas do banco são criadas sozinhas na inicialização.

Sem `SMTP_USER` e `SMTP_PASS`, a tela avisa que a recuperação por e-mail está indisponível.
