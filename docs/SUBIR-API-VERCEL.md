# Subir a API na Vercel (sem Railway)

Desde 09/12/2026 a API roda na **Vercel** (uma função só, em São Paulo), o **banco e as fotos** continuam no
**Supabase** e as **tarefas automáticas** rodam pela agenda do **Supabase**. O Railway saiu.

O código já está pronto no repositório:

- `apps/api/vercel.json` — como a Vercel instala, monta e roda a API (região `gru1`, São Paulo).
- `apps/api/api/index.js` + `apps/api/src/serverless.ts` — a entrada da API na Vercel.
- `apps/api/src/modules/tarefas/` — as rotas protegidas das tarefas (`/api/v1/interno/tarefas/*`).
- `apps/api/prisma/supabase-agenda.sql` — a agenda das tarefas no Supabase.

## 1. Criar o projeto da API na Vercel

1. Vercel → **Add New… → Project** → importar o repositório da RadarAuto no GitHub.
2. **Root Directory**: `apps/api`.
3. **Framework Preset**: `Other`. Não mexa nos comandos de instalar e montar (vêm do `vercel.json`).
4. **Node.js Version** (em Settings → General): `22.x`.

## 2. Pôr as variáveis (Settings → Environment Variables, ambiente Production)

Cole os valores direto no painel da Vercel — nunca no chat nem no código.

| Nome                      | Valor / de onde tirar                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                | `production`                                                                                                    |
| `DATABASE_URL`            | Supabase → **Connect** → _Transaction pooler_ (porta **6543**), com `?pgbouncer=true&connection_limit=1` no fim |
| `DIRECT_URL`              | Supabase → **Connect** → _Session pooler_ (porta **5432**) — só pra migração do banco                           |
| `JWT_SECRET`              | uma chave nova de 64 letras: no Terminal, `openssl rand -hex 32` (todo mundo vai entrar de novo)                |
| `CORS_ORIGINS`            | `https://www.radarauto.app,https://radarauto.app`                                                               |
| `WEB_BASE_URL`            | `https://www.radarauto.app`                                                                                     |
| `STORAGE_PROVIDER`        | `supabase`                                                                                                      |
| `SUPABASE_URL`            | Supabase → Project Settings → **API** → Project URL                                                             |
| `SUPABASE_SECRET_KEY`     | Supabase → Project Settings → **API Keys** → a chave secreta (service role / secret)                            |
| `SUPABASE_STORAGE_BUCKET` | `logos`                                                                                                         |
| `EMAIL_PROVIDER`          | `resend`                                                                                                        |
| `EMAIL_FROM`              | o remetente verificado no Resend (ex.: `RadarAuto <nao-responda@radarauto.app>`)                                |
| `RESEND_API_KEY`          | Resend → **API Keys**                                                                                           |
| `CRON_SECRET`             | outra chave nova: `openssl rand -hex 32` — guarde, ela vai também no Supabase (passo 4)                         |

Sem `DATABASE_URL`, `JWT_SECRET` (32+ letras) ou `NODE_ENV` a API não liga (avisa no log). Sem `CRON_SECRET` as
tarefas recusam (503).

Depois de pôr as variáveis: **Deployments → Redeploy** do último (ou faça um push novo).

## 3. Apontar `api.radarauto.app` pra Vercel

1. No projeto da API na Vercel: **Settings → Domains → Add** → `api.radarauto.app`.
2. A Vercel mostra o registro que falta. No **GoDaddy** (DNS do `radarauto.app`), troque o registro `api` (hoje
   apontando pro Railway) por um **CNAME** com o valor que a Vercel mostrar (normalmente `cname.vercel-dns.com`).
3. Espere a Vercel marcar o domínio como válido (minutos; às vezes até 1 hora).

O site (`www.radarauto.app`) continua chamando `https://api.radarauto.app` — não precisa mudar nada nele.

## 4. Ligar a agenda das tarefas no Supabase

No Supabase → **SQL Editor**:

1. Guarde a chave das tarefas no cofre (o **mesmo** valor do `CRON_SECRET` da Vercel), rodando só esta linha com a
   chave no lugar do texto:
   ```sql
   select vault.create_secret('COLE-AQUI-O-CRON_SECRET', 'flashcar_cron_secret');
   ```
2. Rode o arquivo `apps/api/prisma/supabase-agenda.sql` inteiro (cria a agenda: a cada 10 min pausa anúncio
   vencido; a cada hora encerra teste grátis vencido).

## 5. Conferir

- Abra `https://api.radarauto.app/api/v1/health` → tem que aparecer `"status":"ok"`.
- Entre no site (`www.radarauto.app/login`).
- Depois de uns 10 minutos, no SQL Editor do Supabase:
  `select status_code, content from net._http_response order by id desc limit 5;` → `200` e `"ok":true`.

## Bom saber

- A primeira chamada depois de um tempo parada demora ~1–2 s (a função "acorda"); as seguintes são normais.
- A Vercel aceita no máximo **4,5 MB por envio**. Por isso o site diminui as fotos antes de mandar
  (`apps/web/src/lib/comprimir-foto.ts`: 1600 px, JPEG; 8 fotos de celular ficam em ~2 MB).
- O que o Railway fazia sozinho (as tarefas a cada 10 min e a cada hora) agora é a agenda do Supabase.
