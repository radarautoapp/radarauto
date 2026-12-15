# Trocar o endereço pra flashcar.store/vendas

Decisão do Matheus (15/12/2026): o sistema abre em `https://flashcar.store/vendas`, sem mexer no site da marca.

## Como funciona

- O `flashcar.store` é um WordPress na Hostinger (domínio e e-mail na GoDaddy). O sistema continua na Vercel.
- Uma pasta nova na Hostinger, `public_html/vendas` (arquivos em `infra/flashcar-store-vendas/`), encaminha as
  páginas do `/vendas` pro sistema. Nada do WordPress, do domínio ou dos e-mails muda. Pra desfazer: apagar a pasta.
- Scripts, fotos e fontes vêm direto da Vercel (`assetPrefix`) e os dados direto da API: pela Hostinger passam só as
  páginas.
- O painel do administrador não abre no flashcar.store: a pasta manda `/vendas/admin` e `/vendas/app/admin` pro
  `www.radarauto.app`.
- No código, a pasta é o `basePath` do `apps/web/next.config.mjs`; endereço montado na mão usa `lib/base.ts`.

## Ordem (ninguém fica sem acesso)

1. Vercel → `radarauto-api` → Environment Variables → `CORS_ORIGINS`: acrescentar `,https://flashcar.store`. Antes do
   passo 2, que já publica a API e faz ela ler o valor novo.
2. Publicar o código: o sistema passa pra `www.radarauto.app/vendas`; os links antigos são levados pra lá.
3. Hostinger (hPanel → Gerenciador de arquivos → `public_html`): enviar o `vendas.zip` e extrair. Tem que ficar
   `public_html/vendas/index.php` e `public_html/vendas/.htaccess`.
4. Conferir: `flashcar.store` igual a antes; `flashcar.store/vendas` abre o sistema e o login entra. Se aparecer a
   página de "não encontrado" do site, é o cache do LiteSpeed (guarda até 1 hora): limpar no plugin LiteSpeed Cache
   ou esperar. Se der erro 500, apagar a pasta: o site da marca não é afetado.
5. `WEB_BASE_URL` = `https://flashcar.store/vendas` (links dos convites e logo dos e-mails) e publicar um commit que
   mexa em `apps/api`: a Vercel pula o projeto sem mudança, e aí a API não lê o valor novo.
6. Levar quem entra por `www.radarauto.app` pro endereço novo, menos `/vendas/admin` e `/vendas/app/admin`. Todo mundo
   entra de novo uma vez (o login fica guardado por endereço). Sem pressa: enquanto não for feito, o endereço antigo é
   o plano B se a Hostinger cair.

Pra voltar atrás depois do passo 5: voltar o `WEB_BASE_URL` (e publicar a API) antes de apagar a pasta, senão os
convites saem com link quebrado.

## Cuidados

- O endereço é dividido com o WordPress do site da marca: manter WordPress e plugins atualizados e só com o que usa. O
  administrador fica no endereço próprio.
- Nunca apagar nem renomear o projeto `radarauto-web` na Vercel: a pasta busca as páginas e os arquivos em
  `radarauto-web.vercel.app`. Não deixar vencer o `radarauto.app` (links antigos e o painel do administrador).
- O `index.php` só repassa os cabeçalhos da lista dele: cabeçalho novo no `next.config.mjs` entra lá também. Ele não
  devolve o `Strict-Transport-Security` da Vercel (valeria pra todos os subdomínios do flashcar.store, como o
  `app.flashcar.store`, que é de outro sistema).
- Falta decidir: os e-mails `contato@` e `parcerias@radarauto.app` da página de contato e o remetente dos e-mails.
