# Subir a API na Vercel (sem Railway)

Desde 09/12/2026 a API roda na **Vercel** (uma função só, em São Paulo), o **banco e as fotos** continuam no
**Supabase** e as **tarefas automáticas** rodam pela agenda do **Supabase**. O Railway saiu.

O banco da produção é o projeto **radarautoapp-project** do Supabase (São Paulo, `voujuheykavxprpaqxyn`). O
**radarauto-project** (EUA) fica pausado: só tinha dados de teste de julho.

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

## 2. Pôr as variáveis (Settings → Environment Variables)

Já estão na Vercel (09/12/2026): `NODE_ENV`, `CORS_ORIGINS`, `WEB_BASE_URL`, `STORAGE_PROVIDER`, `SUPABASE_URL`,
`SUPABASE_STORAGE_BUCKET`, `EMAIL_PROVIDER` e `EMAIL_FROM`.

As que são senha saem de um comando só (na pasta do repositório):

```bash
bash apps/api/scripts/configurar-producao.sh
```

Ele pede a senha do banco, a chave secreta do Supabase e a do Resend (nada aparece na tela), atualiza o banco
(`prisma migrate deploy`), gera `JWT_SECRET` e `CRON_SECRET`, guarda o `CRON_SECRET` no cofre do Supabase e copia as
variáveis. Na Vercel: **Add Environment Variable** → clique no campo **Key** → **Cmd+V** → **Save** (Secret,
Production). Nunca cole no chat nem no código. Rodar de novo troca as duas chaves (todo mundo entra de novo).

| Nome                      | Valor / de onde vem                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `NODE_ENV`                | `production`                                                                                     |
| `DATABASE_URL`            | o comando (Supabase, _Transaction pooler_, porta **6543**, `?pgbouncer=true&connection_limit=1`) |
| `DIRECT_URL`              | o comando (Supabase, _Session pooler_, porta **5432**) — só pra migração do banco                |
| `JWT_SECRET`              | o comando (chave nova de 64 letras)                                                              |
| `CORS_ORIGINS`            | `https://flashcar.store` (o site mora em `flashcar.store/vendas`)                                |
| `WEB_BASE_URL`            | `https://flashcar.store/vendas`                                                                  |
| `STORAGE_PROVIDER`        | `supabase`                                                                                       |
| `SUPABASE_URL`            | `https://voujuheykavxprpaqxyn.supabase.co`                                                       |
| `SUPABASE_SECRET_KEY`     | o comando pede: Supabase → Project Settings → **API Keys** → Secret key                          |
| `SUPABASE_STORAGE_BUCKET` | `logos`                                                                                          |
| `EMAIL_PROVIDER`          | `resend`                                                                                         |
| `EMAIL_FROM`              | o remetente verificado no Resend (`Flashcar <nao-responda@flashcar.store>`)                      |
| `RESEND_API_KEY`          | o comando pede: Resend da Flashcar → **API Keys**                                                |
| `CRON_SECRET`             | o comando (chave nova; a mesma vai pro cofre do Supabase, nome `flashcar_cron_secret`)           |

Sem `DATABASE_URL`, `JWT_SECRET` (32+ letras) ou `NODE_ENV` a API não liga (avisa no log). Sem `CRON_SECRET` as
tarefas recusam (503). O cadastro manda código por e-mail: sem `RESEND_API_KEY` ninguém consegue se cadastrar.

A API sobe sozinha no próximo push na `main` (nunca use **Redeploy**: ele refaz o commit antigo).

## 3. Apontar `api.radarauto.app` pra Vercel

1. O domínio já está no projeto `radarauto-api` (Settings → Domains), esperando o DNS.
2. No **GoDaddy** — na conta dona do `radarauto.app` —, troque o registro `api` (hoje CNAME pro Railway,
   `btm6o6ii.up.railway.app`) por um **CNAME** com o valor `750d86546610d4dc.vercel-dns-017.com`.
3. Espere a Vercel marcar o domínio como válido (minutos; às vezes até 1 hora).

O site (`www.radarauto.app`) continua chamando `https://api.radarauto.app` — não precisa mudar nada nele.

## 4. Ligar a agenda das tarefas no Supabase

A chave da agenda já foi pro cofre pelo comando do passo 2. Com a API respondendo em `api.radarauto.app`, rode no
Supabase → **SQL Editor** o arquivo `apps/api/prisma/supabase-agenda.sql` (cria a agenda: a cada 10 min pausa anúncio
vencido; a cada hora encerra teste grátis vencido).

## 5. Conferir

- Abra `https://api.radarauto.app/api/v1/health` → tem que aparecer `"status":"ok"`.
- Entre no site (`flashcar.store/vendas/login`).
- Depois de uns 10 minutos, no SQL Editor do Supabase:
  `select status_code, content from net._http_response order by id desc limit 5;` → `200` e `"ok":true`.

## Bom saber

- A primeira chamada depois de um tempo parada demora ~1–2 s (a função "acorda"); as seguintes são normais.
- A Vercel aceita no máximo **4,5 MB por envio**. Por isso o site diminui as fotos antes de mandar
  (`apps/web/src/lib/comprimir-foto.ts`: 1600 px, JPEG; 8 fotos de celular ficam em ~2 MB).
- O que o Railway fazia sozinho (as tarefas a cada 10 min e a cada hora) agora é a agenda do Supabase.
