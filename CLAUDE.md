# CLAUDE.md — Guia para IA no RadarAuto

> Este arquivo é lido automaticamente por assistentes de IA (Claude Code etc.) no início de cada sessão. Mantenha-o curto e atual.

## Leia primeiro

Antes de trabalhar, leia nesta ordem:

1. [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — **features e como se conectam** (mapa + diagramas). Ponto de entrada para entender o projeto.
2. [`docs/RULES.md`](./docs/RULES.md) — convenções e regras numeradas (as "Regras N" citadas nos comentários do código).
3. [`README.md`](./README.md) — visão geral, stack, infra.

Para uma feature específica, vá ao módulo indicado na tabela do ARCHITECTURE.md (§2).

## O que é

Marketplace de carros **abaixo da FIPE**, dois públicos: **compradores** (assinam, veem catálogo com paywall) e **lojistas/revendedores** (anunciam, recebem leads). **Em produção** em www.radarauto.app.

**Marca pública: Flashcar.** Landing, login e cadastro usam o visual da Flashcar (`apps/web/src/features/flashcar`); a área logada e os textos de Sobre/Contato/Termos/Privacidade ainda são do RadarAuto.

**Cobrança (Premium) DESLIGADA** desde 09/12/2026 (decisão do Matheus: "por enquanto ninguém vai precisar pagar"): a chave é `PAYWALL.ligado` em `apps/api/src/common/paywall.ts` (`false`). Com ela desligada, todo usuário é tratado como Premium no backend (`temAcessoCompleto`): o catálogo não tranca carro nem limita ordem/páginas, a página do carro manda todas as fotos, o contato da loja, os números e os parecidos, e as Visualizações (Engine de Leads) abrem pra toda loja. As telas de trancado continuam no código do site e só aparecem se ligar a chave de novo. Os testes da trava (`catalog.service.spec`, `leads.service.spec`) ligam a chave; os do bloco "cobrança desligada" garantem o liberado. O brinde de 3 meses de Premium no cadastro (`common/promo.ts`) continua, mas não muda nada enquanto a chave estiver desligada. A página **Planos** saiu dos menus (`lib/nav-config.ts`) e `/app/planos` volta pro painel: o checkout dela era só vitrine (Pix de exemplo, cartão de mentira); a tela fica guardada em `app/(authed)/app/planos/PlanosComCobranca.tsx`, sem rota.

**Onde roda (desde 09/12/2026):** site e API na **Vercel** (dois projetos; a API é uma função só, `apps/api/vercel.json`, região `gru1`, entrada `apps/api/api/index.js` → `src/serverless.ts`, mesma configuração do `main.ts` via `src/app-setup.ts`); banco e fotos no **Supabase** (projeto `radarautoapp-project`, São Paulo, ref `voujuheykavxprpaqxyn`; o `radarauto-project` dos EUA fica pausado, só tinha teste de julho); o Railway saiu. Na Vercel não há `@Cron` (o `ScheduleModule` fica de fora quando `VERCEL` existe): as tarefas rodam por `POST /api/v1/interno/tarefas/anuncios-vencidos` e `/testes-vencidos` (só com o cabeçalho `x-cron-secret` = `CRON_SECRET`, 32+ letras; sem ele recusa com 503), chamadas pela agenda do Supabase (`apps/api/prisma/supabase-agenda.sql`, pg_cron + pg_net, a chave no cofre do Supabase). A Vercel aceita até **4,5 MB por envio**: o site diminui fotos e logo antes de mandar (`apps/web/src/lib/comprimir-foto.ts`, 1600 px JPEG; logo 800 px). Passo a passo de subir: `docs/SUBIR-API-VERCEL.md`. As variáveis com senha saem de `bash apps/api/scripts/configurar-producao.sh` (também aplica as migrações no banco e guarda a chave da agenda no cofre do Supabase); a API não roda migração sozinha. Na Vercel a instalação roda com `NODE_ENV=development` (`apps/api/vercel.json`): o `NODE_ENV=production` da API (a validação exige) faria o pnpm pular as devDependencies (husky, nest, prisma) e a montagem quebrar.

**Proteções da API no ar (auditoria de 09/12/2026, `docs/AUDITORIA-2026-12-09.md`):** o limite de tentativas conta pelo IP de cada pessoa — na Vercel o pedido chega pela ponte 127.0.0.1 e `app-setup.ts` usa `trust proxy` = loopback (o IP real vem do X-Forwarded-For, que a Vercel sobrescreve); o `ThrottlerGuard` roda antes do `JwtAuthGuard`; login: 10 por minuto por IP. O registro nunca leva segredo: `common/logging/log-sem-segredo.ts` esconde `x-cron-secret`, o token do convite (na URL e nos parâmetros) e dado pessoal. A vitrine pública (lista, prévia, página do carro, parecidos) só mostra loja liberada pra vender (`NA_VITRINE` em `catalog.service.ts`: anúncio ACTIVE + `store.sellingStatus` APPROVED); revogar a loja tira os carros na hora, e reativar/desfazer vendido/aprovar anúncio exige a loja liberada (`assertCanSell`). Toda renovação (`refreshAccessToken`) estende a sessão por 7 dias (antes todo mundo caía no 7º dia). Foto de carro (criar e editar) e logo só entram se forem JPEG, PNG ou WebP pela assinatura do arquivo (`common/imagem/formato-da-foto.ts`), não pelo tipo que o navegador declara. Versões com correção de segurança: Next 15.5.29, sharp 0.35, e `pnpm.overrides` na raiz pra body-parser, multer e proxy-addr; `@tabler/icons-webfont` fica em devDependencies (só entra no CSS na montagem).

## Stack

Next.js 15 + React 19 + TS strict (front, `apps/web`) · NestJS 10 + Prisma 6 + Postgres 16 (back, `apps/api`) · Zustand + TanStack Query · pnpm + Turborepo · tipos em `packages/types`. Auth: JWT (access 7d + refresh 90d) + argon2id, sessões no banco (revogáveis).

## Convenções essenciais

- **Single source of truth** para navegação (`apps/web/src/lib/nav-config.ts`), tipos (`packages/types`), cliente HTTP (`apps/web/src/lib/api.ts`).
- **Regra de negócio fica no service** do back, nunca no controller (que é fino) nem no front.
- **PII nunca em log** (telefone, CPF, email — Regra 29).
- **Erros padronizados**: `{ code, message }` com code em UPPER_SNAKE (ex: `CNPJ_NOT_AUTOMOTIVE`). Mensagens amigáveis no front via `lib/error-messages.ts`.
- **Validação de sessão a cada request** (`JwtStrategy` → `validateSession`, checa `revokedAt`).
- Mexeu em arquivo que muitos usam (nav-config, api.ts, tipos, schema)? Avalie o impacto sistêmico antes.

## Ao adicionar/alterar features

- **Foto de terceiro** (ex.: Wikimedia Commons) só entra no site com o crédito dela em `/creditos` (`app/(content)/creditos/page.tsx`). Nada de depoimento ou número inventado no site.
- **Atualize `docs/ARCHITECTURE.md`** no mesmo passo (tabela de features, diagramas, dependências). Documentação desatualizada é dívida.
- Tipos novos vão em `packages/types` (contrato compartilhado front/back).
- Front: API por feature em `lib/<feature>-api.ts`; tela em `app/(authed|public)/...`.

## Banco (Prisma)

- Schema em `apps/api/prisma/schema.prisma`. Entidades-chave: User, Session, Store, Vehicle, Listing, Lead, Verification, EmployeeInvite.
- ⚠️ **Há drift histórico** (algumas colunas como `subscriptionExpiresAt`, `City`/`State` foram aplicadas via `db push`, sem migration formal). Por isso `prisma migrate dev` pode acusar drift e querer resetar — **nunca aceite reset com dados reais**. Para mudanças simples use `prisma db push`; em produção, aplique SQL direto (DDL pela conexão direta `:5432`, não pelo pooler `:6543?pgbouncer`).

## Deploy (NÃO erre isto)

- **Front e API (Vercel, dois projetos)** auto-deployam no push para `main` (a API saiu do Railway em 09/12/2026; ver `docs/SUBIR-API-VERCEL.md`).
- ⚠️ **NUNCA use "Redeploy" no Vercel** esperando pegar commit novo — ele refaz o commit ANTIGO. Use auto-deploy ou "Promote to Production" no commit certo.
- Após reinstalar deps ou mudar schema: rode `pnpm --filter @radar/api exec prisma generate` (senão erros de tipo do Prisma).
- ⚠️ **Vercel Hobby proíbe uso comercial** — migrar para Pro quando faturar. Supabase: a organização `radarautoapp` está no **Pro** (cobre 1 banco Micro; cada banco a mais ligado custa ~US$ 10/mês).

## Armadilhas conhecidas (custaram tempo)

- **Emojis e acentos:** sempre use caracteres LITERAIS (UTF-8 direto: 🚗 í ç) no código. NUNCA escapes `\uXXXX` — surrogate pairs quebram e viram `�`.
- **SMS desabilitado:** verificação por SMS está temporariamente off (MockSmsProvider não envia em produção). Telefone é coletado sem verificação; `phone/send` retorna `SMS_DISABLED`. Procure `// TODO: reativar` quando integrar SMS real.
- **WhatsApp do lojista:** no detalhe do veículo, use `store.whatsapp` (digitado), não `store.phone` (vem da Receita).
- **Sessão única:** funcionario/revendedor/admin = 1 sessão (login novo revoga anteriores). Lojista = múltiplos dispositivos.

## Não fazer

- Não commitar arquivos `.bak*` nem scripts de teste locais (ex: `create-test-user.mjs`).
- Não expor segredos (senha de banco, chaves) em comandos/commits.
- Não reproduzir lógica de negócio no front.
