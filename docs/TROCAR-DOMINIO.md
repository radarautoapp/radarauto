# O sistema em flashcar.store/vendas

Decisão do Matheus (15/12/2026): o sistema abre em `https://flashcar.store/vendas`, sem mexer no site da marca.
**No ar desde 15/12/2026.**

## Como funciona

- O `flashcar.store` é um WordPress na Hostinger (domínio e e-mail na GoDaddy). O sistema continua na Vercel.
- Uma pasta na Hostinger, `public_html/vendas` (arquivos em `infra/flashcar-store-vendas/`), encaminha as páginas do
  `/vendas` pro sistema. Nada do WordPress, do domínio ou dos e-mails mudou. Pra desfazer: apagar a pasta.
- Scripts, fotos e fontes vêm direto da Vercel (`assetPrefix`) e os dados direto da API: pela Hostinger passam só as
  páginas.
- No código, a pasta é o `basePath` do `apps/web/next.config.mjs`; endereço montado na mão usa `lib/base.ts`.
- Na Vercel, projeto `radarauto-api`: `CORS_ORIGINS` leva `https://flashcar.store`, e `WEB_BASE_URL` é
  `https://flashcar.store/vendas` (links dos convites e logo dos e-mails). Variável nova só vale depois de publicar um
  commit que mexa em `apps/api`: a Vercel pula o projeto sem mudança.

## Mudou o `index.php` da pasta

Enviar de novo: hPanel → flashcar.store → Arquivos → Gerenciador de arquivos → `public_html/vendas` → Enviar arquivos
(substituir). Os dois arquivos são `index.php` e `.htaccess`.

## Falta

- Levar quem entra por `www.radarauto.app` pro endereço novo. Todo mundo entra de novo uma vez (o login fica guardado
  por endereço). Sem pressa: enquanto não for feito, o endereço antigo é o plano B se a Hostinger cair.
- Decidir os e-mails `contato@` e `parcerias@radarauto.app` da página de contato e o remetente dos e-mails.

## Cuidados

- O endereço é dividido com o WordPress do site da marca: manter WordPress e plugins atualizados e só com o que usa.
- Nunca apagar nem renomear o projeto `radarauto-web` na Vercel: a pasta busca as páginas e os arquivos em
  `radarauto-web.vercel.app`. Não deixar vencer o `radarauto.app` (links já enviados e a API, `api.radarauto.app`).
- O `index.php` só repassa os cabeçalhos da lista dele: cabeçalho novo no `next.config.mjs` entra lá também. Ele não
  devolve o `Strict-Transport-Security` da Vercel (valeria pra todos os subdomínios do flashcar.store, como o
  `app.flashcar.store`, que é de outro sistema).
- Pra voltar atrás: voltar o `WEB_BASE_URL` (e publicar a API) antes de apagar a pasta, senão os convites saem com link
  quebrado.
- Se um dia `flashcar.store/vendas` mostrar o "não encontrado" do site, é o cache do LiteSpeed (até 1 hora): limpar no
  plugin LiteSpeed Cache.
