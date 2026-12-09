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

**Marca pública: Flashcar.** Landing, login, cadastro, o convite de funcionário, a página de erro, o link compartilhado do carro, o admin e a moldura do painel (menu de ícones + Radar + página do carro + Meus veículos + Cadastrar veículo + Visualizações + Equipe + Loja) usam o visual da Flashcar (`apps/web/src/features/flashcar`). Tela nova ou refeita no visual da Flashcar: 3 versões no quadro de design primeiro, no padrão do desenho aprovado; código só depois da escolha. **Sem subtítulo nas páginas**: título sozinho, sem a frase cinza embaixo (nem na moldura, nem nos passos do cadastro, nem frase de explicação embaixo de rótulo); só ficam avisos que dependem do que a pessoa digitou (erro, faixa de anos, carregando). Todas as telas do site já estão no visual novo (a loja, o admin e as páginas públicas). Ainda dizem "RadarAuto": os textos de Sobre/Contato/Termos/Privacidade, os e-mails (código e convite) e a mensagem de CNPJ fora do ramo automotivo. Favoritos, Compras e a economia do mês ainda não existem no backend (as telas dizem "em breve").

**Cadastrar veículo** (`app/(authed)/app/cadastrar-veiculo`, tela "A · Passo a passo com prévia"): começa pelas FOTOS (a prévia do card do Radar, do lado no computador, já nasce com a capa), depois marca → ano → modelo → categoria → ficha → local → opcionais → preço; edição = fotos → opcionais → preço. O preço tem o velocímetro (`_wizard/Velocimetro.tsx`) e a dica de quanto falta pra próxima faixa. As faixas contra a FIPE ficam em `apps/web/src/lib/faixas-fipe.ts` e precisam bater com o backend (`catalog.service`: −15% = "bem abaixo da FIPE", entra no radar do topo; −20% = Oportunidade); o selo "−X% FIPE" do card aparece com qualquer valor abaixo da FIPE. O botão do fim diz "Publicar anúncio" (lojista/admin publicam direto) ou "Enviar pra aprovação" (funcionário: fica Aguardando). Termos aceitos no último passo.

**Visualizações** (`app/(authed)/app/leads`, tela "B · Quentes primeiro"): três colunas (Quentes, Mornos, Frios), um cartão por interessado com o carro que ele olhou, o que fez e o telefone (só de quem chamou no WhatsApp); as pílulas dos carros filtram; no celular as colunas viram abas. A temperatura e os pontos vêm prontos do backend (`leads/lead-score.ts`). Com a cobrança ligada, loja sem Premium recebe `PREMIUM_REQUIRED` e vê o "Desbloquear" (hoje a cobrança está desligada: todas as lojas veem).

**Equipe** (`app/(authed)/app/funcionarios`, tela "A · Crachás", só o lojista): cada pessoa num crachá da loja — você (faixa preta, "Dono da loja"), os ativos (vermelha, remover) e os convites pendentes (cinza, anel com os dias até vencer, reenviar e cancelar); o último crachá é o de convidar, com o e-mail direto na tela (sem janela). Convite vale 7 dias (`employees.service`). Cancelar e remover pedem confirmação.

**Convite de funcionário** (`app/(public)/convite/[token]`, tela "A · Vitrine"): a moldura do login (`AuthFlashcar compacto`), o chip amarelo "Convite da {loja}", o e-mail travado com cadeado, nome, senha e "Repita a senha"; o botão diz "Ativar minha conta". Convite vencido ou inválido mostra "Esse convite não vale mais" com o motivo do backend e "Ir pro login". Ativou: "Conta ativada!" e vai pro login sozinho. Mesmas chamadas (`employeesApi.getInvite`/`acceptInvite`); estilo no bloco do convite de `features/flashcar/flashcar.css`.

**Página de erro** (tela "A · Fora do radar"): `app/not-found.tsx` (endereço que não existe: "Essa página saiu do radar", "404" no meio do radar, botões Voltar pro início e Abrir o Radar) e `app/error.tsx` (tela que quebrou: "Algo deu errado", "Ops!" no radar, botão Tentar de novo). As duas usam `features/flashcar/components/PaginaErro.tsx`, estilo `fc-erro-*` em `flashcar.css`. Erro no layout raiz (`app/layout.tsx`) não passa pelo `error.tsx`.

**Link compartilhado do carro** (`app/(public)/v/[id]`, tela "C · Login com o carro"): o WhatsApp lê o cartão (Open Graph, assinado Flashcar) com os dados públicos da prévia (`GET /catalog/:id/preview`: foto, marca, modelo, ano, km, câmbio, combustível, preço, FIPE, cidade; nada de loja nem contato). Quem já entrou vai direto pro anúncio; quem não entrou vê o login com o carro na vitrine (`AuthFlashcar carro=…`, `CarroNaVitrine.tsx`) e, depois de entrar ou criar a conta, volta pro carro. **Volta depois de entrar:** `?next=` no `/login` e no `/cadastro`, e o guarda do painel (`useAuthGuard`) manda pro login com a volta; só aceita caminho interno do painel (`lib/destino-seguro.ts`). O formulário de entrar é um só (`login/_components/FormLogin.tsx`), usado no `/login` e no `/v`. Sem `NEXT_PUBLIC_API_URL` o `/v` abre sem a prévia e avisa no log.

**Admin** (tela "A · Torre de controle"): o **Painel** (`app/(authed)/app/admin/dashboard`) tem o radar vermelho com os carros no ar e três quadrados (lojas vendendo, só compram, leads na semana; os dois primeiros abrem Lojistas já filtrado) e os cartões Crescimento (`admin/_components/GraficoCrescimento.tsx`), Leads por temperatura (+ leads no total e compradores), Lojas com mais carros, Onde estão os carros, e Vendas (os três números um embaixo do outro); "Atualizado agora" recarrega. **Lojistas** (`admin/lojistas`): busca, pílulas Todas/Vendem/Só compram (`?filtro=vendem|so-compram`), uma loja por linha com o selo "Nova" (7 dias) e a chave "Vende" (liga = APPROVED, desliga = NONE; a loja que acabou de mudar fica na lista até trocar o filtro). "Só compram" = cadastradas menos as que vendem (o PENDING não é mais usado). O cartão de Receita (assinaturas) saiu em 09/12/2026 (ninguém paga: cobrança desligada); o backend ainda manda `mrrEstimateCents`/`activeSubscribers`, só não aparecem. A projeção do mês seguinte também saiu. Estilo em `admin/admin.css` (classes `ad-*`; topo e radar reaproveitam os `rd-*` do Radar). O login do admin (`(public)/admin/login`) usa a moldura do login ("Entrar no admin").

**Loja** (`app/(authed)/app/configuracao`, tela "A · Vitrine ao vivo", sem abas): blocos Sua loja (logo, nome na vitrine, telefone, WhatsApp, e-mail, sobre a loja — editáveis), Dados da Receita (CNPJ, razão social, nome fantasia, cidade — cadeado), Você (nome, WhatsApp, senha editáveis; e-mail e CPF com cadeado) e Aparelhos conectados (sair de um ou de todos os outros); do lado, a prévia de como a loja aparece no anúncio. Os blocos da loja só pro lojista com loja. Editar abre as mesmas janelas de antes (`_components/Edit*Modal`).

**Cobrança (Premium) DESLIGADA** desde 09/12/2026 (decisão do Matheus: "por enquanto ninguém vai precisar pagar"): a chave é `PAYWALL.ligado` em `apps/api/src/common/paywall.ts` (`false`). Com ela desligada, todo usuário é tratado como Premium no backend (`temAcessoCompleto`): o Radar não tranca carro nem limita ordem/páginas, a página do carro manda todas as fotos, o contato da loja, os números e os parecidos, e Visualizações abre pra toda loja. As telas de trancado ("Desbloquear", "Veículo Premium", "Galeria completa é Premium") continuam no código e só aparecem se ligar a chave de novo. Os testes da trava (`catalog.service.spec`, `leads.service.spec`) ligam a chave; os do bloco "cobrança desligada" garantem o liberado. O brinde de 3 meses de Premium no cadastro (`common/promo.ts`) continua, mas não muda nada enquanto a chave estiver desligada.

**Onde roda (desde 09/12/2026):** site e API na **Vercel** (dois projetos; a API é uma função só, `apps/api/vercel.json`, região `gru1`, entrada `apps/api/api/index.js` → `src/serverless.ts`, mesma configuração do `main.ts` via `src/app-setup.ts`); banco e fotos no **Supabase** (projeto `radarautoapp-project`, São Paulo, ref `voujuheykavxprpaqxyn`; o `radarauto-project` dos EUA fica pausado, só tinha teste de julho); o Railway saiu. Na Vercel não há `@Cron` (o `ScheduleModule` fica de fora quando `VERCEL` existe): as tarefas rodam por `POST /api/v1/interno/tarefas/anuncios-vencidos` e `/testes-vencidos` (só com o cabeçalho `x-cron-secret` = `CRON_SECRET`, 32+ letras; sem ele recusa com 503), chamadas pela agenda do Supabase (`apps/api/prisma/supabase-agenda.sql`, pg_cron + pg_net, a chave no cofre do Supabase). A Vercel aceita até **4,5 MB por envio**: o site diminui fotos e logo antes de mandar (`apps/web/src/lib/comprimir-foto.ts`, 1600 px JPEG; logo 800 px). Passo a passo de subir: `docs/SUBIR-API-VERCEL.md`. As variáveis com senha saem de `bash apps/api/scripts/configurar-producao.sh` (também aplica as migrações no banco e guarda a chave da agenda no cofre do Supabase); a API não roda migração sozinha. Na Vercel a instalação roda com `NODE_ENV=development` (`apps/api/vercel.json`): o `NODE_ENV=production` da API (a validação exige) faria o pnpm pular as devDependencies (husky, nest, prisma) e a montagem quebrar.

**Quem vende:** a loja com `sellingStatus = APPROVED` (só o admin liga, em Lojistas; as lojas que já existiam em 01/07/2026 foram aprovadas em massa). O lojista e o funcionário dela cadastram carros: o menu ganha Meus veículos e Visualizações (e o funcionário entra por Meus veículos). Loja não aprovada só compra. Todo mundo vê Radar, Favoritos e Compras; o lojista tem Loja (e Equipe, se vende). Planos não vai existir na Flashcar: fora do menu (a rota antiga continua; o "Desbloquear" dos trancados leva pra ela, mas com a cobrança desligada nada fica trancado). Menu por papel em `lib/nav-config.ts` (`navForRole`); o backend barra o cadastro com `assertCanSell` (`vehicles.service`).

**Cobrança (Premium) DESLIGADA** desde 09/12/2026 (decisão do Matheus: "por enquanto ninguém vai precisar pagar"): a chave é `PAYWALL.ligado` em `apps/api/src/common/paywall.ts` (`false`). Com ela desligada, todo usuário é tratado como Premium no backend (`temAcessoCompleto`): o catálogo não tranca carro nem limita ordem/páginas, a página do carro manda todas as fotos, o contato da loja, os números e os parecidos, e as Visualizações (Engine de Leads) abrem pra toda loja. As telas de trancado continuam no código do site e só aparecem se ligar a chave de novo. Os testes da trava (`catalog.service.spec`, `leads.service.spec`) ligam a chave; os do bloco "cobrança desligada" garantem o liberado. O brinde de 3 meses de Premium no cadastro (`common/promo.ts`) continua, mas não muda nada enquanto a chave estiver desligada. A página **Planos** saiu dos menus (`lib/nav-config.ts`) e `/app/planos` volta pro painel: o checkout dela era só vitrine (Pix de exemplo, cartão de mentira); a tela fica guardada em `app/(authed)/app/planos/PlanosComCobranca.tsx`, sem rota.

**Onde roda (desde 09/12/2026):** site e API na **Vercel** (dois projetos; a API é uma função só, `apps/api/vercel.json`, região `gru1`, entrada `apps/api/api/index.js` → `src/serverless.ts`, mesma configuração do `main.ts` via `src/app-setup.ts`); banco e fotos no **Supabase** (projeto `radarautoapp-project`, São Paulo, ref `voujuheykavxprpaqxyn`; o `radarauto-project` dos EUA fica pausado, só tinha teste de julho); o Railway saiu. Na Vercel não há `@Cron` (o `ScheduleModule` fica de fora quando `VERCEL` existe): as tarefas rodam por `POST /api/v1/interno/tarefas/anuncios-vencidos` e `/testes-vencidos` (só com o cabeçalho `x-cron-secret` = `CRON_SECRET`, 32+ letras; sem ele recusa com 503), chamadas pela agenda do Supabase (`apps/api/prisma/supabase-agenda.sql`, pg_cron + pg_net, a chave no cofre do Supabase). A Vercel aceita até **4,5 MB por envio**: o site diminui fotos e logo antes de mandar (`apps/web/src/lib/comprimir-foto.ts`, 1600 px JPEG; logo 800 px). Passo a passo de subir: `docs/SUBIR-API-VERCEL.md`. As variáveis com senha saem de `bash apps/api/scripts/configurar-producao.sh` (também aplica as migrações no banco e guarda a chave da agenda no cofre do Supabase); a API não roda migração sozinha. Na Vercel a instalação roda com `NODE_ENV=development` (`apps/api/vercel.json`): o `NODE_ENV=production` da API (a validação exige) faria o pnpm pular as devDependencies (husky, nest, prisma) e a montagem quebrar. Trocar a chave das tarefas: `bash apps/api/scripts/trocar-chave-das-tarefas.sh` (cofre do Supabase + `CRON_SECRET` na Vercel, que só vale a partir da próxima publicação). Conta de admin: `bash apps/api/scripts/criar-admin.sh <e-mail> "Nome"` (senha digitada escondida, de qualquer tamanho — ele não quer mínimo; só não vazia e até 128, o limite do login; só o hash argon2id vai pro SQL que se cola no SQL Editor do Supabase; se o e-mail existe, vira admin com a senha nova); o admin entra por `/admin/login`.

**Proteções da API no ar (auditoria de 09/12/2026, `docs/AUDITORIA-2026-12-09.md`):** o limite de tentativas conta pelo IP de cada pessoa — na Vercel o pedido chega pela ponte 127.0.0.1 e `app-setup.ts` usa `trust proxy` = loopback (o IP real vem do X-Forwarded-For, que a Vercel sobrescreve); o `ThrottlerGuard` roda antes do `JwtAuthGuard`; login: 10 por minuto por IP (a contagem fica na memória de cada cópia da função, então na Vercel o limite vale por cópia — ver I20 da auditoria). O registro nunca leva segredo: `common/logging/log-sem-segredo.ts` esconde `x-cron-secret`, o token do convite (na URL e nos parâmetros) e dado pessoal. A vitrine pública (lista, prévia, página do carro, parecidos) só mostra loja liberada pra vender (`NA_VITRINE` em `catalog.service.ts`: anúncio ACTIVE + `store.sellingStatus` APPROVED); revogar a loja tira os carros na hora, e reativar/desfazer vendido/aprovar anúncio exige a loja liberada (`assertCanSell`). Toda renovação (`refreshAccessToken`) estende a sessão por 7 dias (antes todo mundo caía no 7º dia). Foto de carro (criar e editar) e logo só entram se forem JPEG, PNG ou WebP pela assinatura do arquivo (`common/imagem/formato-da-foto.ts`), não pelo tipo que o navegador declara. Versões com correção de segurança: Next 15.5.29, sharp 0.35, e `pnpm.overrides` na raiz pra body-parser, multer e proxy-addr; `@tabler/icons-webfont` fica em devDependencies (só entra no CSS na montagem).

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
