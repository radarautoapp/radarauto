# Arquitetura & Mapa de Features — RadarAuto

> **Para que serve este documento:** mapear as features do RadarAuto e **como elas se conectam**. É o ponto de entrada para entender o projeto interligado — seja você, a equipe, ou uma IA assistente.
>
> **Leia também:** [`README.md`](../README.md) (visão geral + como rodar) · [`docs/RULES.md`](./RULES.md) (convenções e regras numeradas) · [`docs/DEPLOYMENT.md`](./DEPLOYMENT.md) (deploy).

---

## 1. O que é o RadarAuto

Marketplace de carros **abaixo da tabela FIPE**, com **dois públicos**:

- **Compradores** — assinam para ver oportunidades (catálogo com paywall) e falar com lojas.
- **Lojistas / revendedores** — anunciam estoque, recebem leads qualificados, gerenciam funcionários.

**Stack:** Next.js 15 + React 19 + TS (front) · NestJS 10 + Prisma 6 + Postgres 16 (back) · Zustand + TanStack Query · pnpm + Turborepo · JWT (access + refresh) + argon2id.

---

## 2. Mapa de Features

Cada feature, onde mora no código e o que toca. (back = `apps/api/src/modules/` · front = `apps/web/src/app/`)

| Feature                                    | Módulo (back)      | Tela (front)                                            | Entidades                   | Depende de                  |
| ------------------------------------------ | ------------------ | ------------------------------------------------------- | --------------------------- | --------------------------- |
| **Autenticação** (login, sessão, refresh)  | `auth`             | `(public)/login`, `(public)/cadastro`                   | User, Session               | cnpj, cpf, verification     |
| **Cadastro lojista** (CNPJ + CNAE)         | `auth` + `cnpj`    | `(public)/cadastro`                                     | User, Store, Session        | cpf, verification, cnpj     |
| **Verificação OTP** (email/SMS)            | `verification`     | steps do cadastro, modais                               | Verification                | email                       |
| **Validação CPF**                          | `cpf`              | step do cadastro                                        | —                           | —                           |
| **Consulta CNPJ + CNAE automotivo**        | `cnpj`             | (usado no cadastro)                                     | —                           | — (APIs externas)           |
| **Catálogo** (público + paywall + preview) | `catalog`          | `(authed)/app/catalogo`, `(public)/v/[id]`              | Vehicle, Listing, Store     | auth                        |
| **Cadastro de veículo**                    | `vehicles`         | `(authed)/app/cadastrar-veiculo`                        | Vehicle, Listing            | auth, storage, fipe/pricing |
| **Preço sugerido (FIPE)**                  | `pricing` + `fipe` | wizard de cadastro                                      | —                           | — (FIPE)                    |
| **Leads / Visualizações**                  | `leads`            | `(authed)/app/leads`                                    | Lead                        | auth                        |
| **Loja** (perfil, telefone/WhatsApp)       | `stores`           | `(authed)/app/configuracao`                             | Store                       | auth, storage, verification |
| **Funcionários** (convites)                | `employees`        | `(authed)/app/funcionarios`, `(public)/convite/[token]` | EmployeeInvite, User        | auth, email                 |
| **Perfil do usuário**                      | `users`            | `(authed)/app/configuracao`                             | User                        | auth, verification          |
| **Sessões** (dispositivos)                 | `sessions`         | `(authed)/app/configuracao`                             | Session                     | auth                        |
| **Planos / assinatura**                    | (auth + promo)     | `(authed)/app/planos`                                   | User (plan, subscription\*) | auth                        |
| **Marcas**                                 | `brands`           | (cadastro de veículo)                                   | Brand                       | —                           |
| **Localidades** (estado/cidade)            | `locations`        | (cadastro, filtros)                                     | State, City                 | —                           |
| **Upload de imagens**                      | `storage`          | (fotos de veículo/loja)                                 | —                           | (Supabase Storage)          |
| **Email transacional**                     | `email`            | (OTP, convites)                                         | —                           | (Resend)                    |

---

## 3. Fluxos principais (como as features se conectam)

### 3.1 Cadastro de lojista

O cadastro encadeia validações e só cria a conta ao final. CNPJ é verificado na Receita **e** filtrado por CNAE automotivo.

```mermaid
flowchart TD
    A[Cadastro: tipo lojista] --> B[Valida CPF<br/>modulo cpf]
    B --> C[Verifica email OTP<br/>modulo verification + email]
    C --> D[Consulta CNPJ na Receita<br/>modulo cnpj - BrasilAPI/ReceitaWS]
    D --> E{CNPJ ativo?}
    E -->|nao| X[Bloqueia: CNPJ_INACTIVE]
    E -->|sim| F{CNAE automotivo?<br/>45/6619/7490/7711/6491}
    F -->|nao| Y[Bloqueia: CNPJ_NOT_AUTOMOTIVE]
    F -->|sim| G[Cria User + Store + Session<br/>transacao]
    G --> H[Emite access token 7d + refresh token 90d]
```

> Telefone: `store.phone` vem da Receita; `store.whatsapp` é o que o lojista digita. O detalhe do veículo usa o **whatsapp** (digitado).

### 3.2 Autenticação & sessão (refresh token)

Sessões vivem no banco (revogáveis). Access token curto + refresh longo, com renovação automática no front.

```mermaid
flowchart TD
    L[Login] --> S[Cria Session no banco]
    S --> T[Access token JWT 7d<br/>+ Refresh token 90d hash]
    T --> U[Front guarda em localStorage<br/>token + refresh + sessionId]
    U --> V[Requisicoes com Bearer token]
    V --> W{401 expirado?}
    W -->|nao| OK[Resposta normal]
    W -->|sim| R[POST /auth/refresh<br/>retry ate 3x, em fila]
    R --> R2{Refresh valido?<br/>session nao revogada}
    R2 -->|sim| T2[Novo access token<br/>refaz a requisicao]
    R2 -->|nao| LOGOUT[Desloga: limpa tudo]
```

> **Sessão única (exceto lojista):** ao logar, funcionario/revendedor/admin têm as sessões anteriores revogadas. Lojista pode múltiplos dispositivos. O `JwtStrategy` valida `revokedAt` a cada request (Regra 7).

### 3.3 Catálogo, paywall e leads

> **Hoje a cobrança está desligada** (`apps/api/src/common/paywall.ts`, `PAYWALL.ligado = false`, desde 09/12/2026): todo usuário recebe o detalhe completo e as Visualizações. O fluxo abaixo vale quando a chave for ligada de novo.

```mermaid
flowchart TD
    C[Catalogo] --> P{Usuario premium?}
    P -->|nao| BL[Fotos/precos desfocados<br/>paywall]
    P -->|sim| FL[Detalhe completo]
    FL --> WA[Botao WhatsApp<br/>usa store.whatsapp digitado]
    WA --> LD[Registra Lead<br/>leadsApi.contact - whatsapp]
    FL --> SH[Botao compartilhar<br/>copia mensagem rica]
    C --> PV[Link publico /v/id<br/>Open Graph com foto]
```

### 3.4 Cadastro de veículo

```mermaid
flowchart TD
    W[Wizard de cadastro] --> BR[Escolhe marca/modelo<br/>modulo brands]
    BR --> FP[Busca FIPE<br/>modulo fipe]
    FP --> PR[Preco sugerido<br/>modulo pricing]
    PR --> PH[Upload de fotos<br/>modulo storage]
    PH --> TM[Aceita termos<br/>switch]
    TM --> CR[Cria Vehicle + Listing]
```

---

## 4. Grafo de dependências (backend)

Quais módulos cada feature usa. `common` e `prisma` são transversais (omitidos). Setas = "usa".

```mermaid
flowchart LR
    auth --> cnpj
    auth --> cpf
    auth --> verification
    verification --> email
    catalog --> auth
    vehicles --> auth
    vehicles --> storage
    leads --> auth
    stores --> auth
    stores --> storage
    stores --> verification
    employees --> auth
    employees --> email
    pricing -.-> fipe
```

> **Núcleo:** `auth` é o centro — quase tudo depende dele (autenticação). `cnpj`, `cpf`, `verification` alimentam o cadastro. `storage` serve uploads (veículos, lojas). `email` envia OTP e convites.

---

## 5. Entidades do banco (modelos Prisma)

Visão das entidades e relações principais (`apps/api/prisma/schema.prisma`).

```mermaid
erDiagram
    User ||--o{ Session : "tem"
    User }o--|| Store : "pertence (lojista)"
    User ||--o{ EmployeeInvite : "convida"
    Store ||--o{ Vehicle : "anuncia"
    Vehicle ||--o| Listing : "tem"
    Vehicle ||--o{ Lead : "gera"
    User ||--o{ Lead : "interessado"
    State ||--o{ City : "contem"
```

| Entidade                 | Papel                                                                  |
| ------------------------ | ---------------------------------------------------------------------- |
| **User**                 | Conta (lojista, funcionario, revendedor, admin). Tem plano/assinatura. |
| **Session**              | Sessão ativa (dispositivo). Guarda refresh token (hash). Revogável.    |
| **Verification**         | Códigos OTP (email/phone) com expiração e tentativas.                  |
| **Store**                | Loja do lojista (dados da Receita + telefone/whatsapp digitados).      |
| **Vehicle**              | Veículo anunciado (fotos, specs, preço, FIPE).                         |
| **Listing**              | Estado do anúncio (status, aprovação).                                 |
| **Lead**                 | Interesse de um comprador num veículo (score, sinais).                 |
| **EmployeeInvite**       | Convite de funcionário (token).                                        |
| **Brand / State / City** | Tabelas de apoio (marcas, localidades).                                |
| **AuditLog**             | Trilha de auditoria.                                                   |

---

## 6. Onde fica cada coisa (índice rápido)

**Backend** (`apps/api/src/modules/<modulo>/`): cada módulo tem `*.controller.ts` (rotas), `*.service.ts` (regra), `dto/` (validação). Núcleo de auth em `auth/` (+ `jwt.strategy.ts`, `auth.service.ts`).

**Frontend** (`apps/web/src/`):

- Telas autenticadas: `app/(authed)/app/<tela>/`
- Telas públicas: `app/(public)/<tela>/`
- Cliente HTTP + token: `lib/api.ts` (localStorage + interceptor de refresh)
- APIs por feature: `lib/<feature>-api.ts` (auth-api, leads-api, stores-api...)
- Navegação por role: `lib/nav-config.ts`
- Estado global: `stores/auth.store.ts`
- **Marca Flashcar (site público):** `features/flashcar/` — landing (`landing/FlashcarLanding.tsx` + `landing/secoes/`), moldura do login e do cadastro (`components/AuthFlashcar.tsx`, `components/AssistenteFlashcar.tsx`), cena da Hilux (`components/CenaHilux.tsx`), fonte Open Sans (`fonte.ts`) e estilo (`flashcar.css`, tudo preso em `.fc-landing`/`.fc-auth`). Portado do canvas de design "Flashcar · 3 design systems". Dentro de `.fc-auth` as variáveis do `@radar/ui` (`--primary`, `--font`…) viram as da marca, então os steps do cadastro mantêm a lógica e só mudam o visual. O `WizardShell` do `@radar/ui` continua existindo, mas o cadastro usa o `AssistenteFlashcar` (mesma API do `useWizard`). As fotos de carros vêm do Wikimedia Commons; o crédito de cada uma fica em `/creditos` (`app/(content)/creditos/page.tsx`), linkado nos rodapés. Depoimento na landing só de cliente de verdade. O convite de funcionário (`(public)/convite/[token]`) usa a mesma moldura (`AuthFlashcar compacto`) e as classes `fc-convite-*` do `flashcar.css`. A página de erro (`app/not-found.tsx` pro 404 e `app/error.tsx` pro erro ao montar uma tela) usa `components/PaginaErro.tsx` (o radar com os carros e a marca no meio) e as classes `fc-erro-*`. O link compartilhado do carro (`(public)/v/[id]`) usa o `AuthFlashcar` com `carro` (a vitrine mostra o `CarroNaVitrine`, classes `fc-carro-*`) e o `FormLogin` do login; a volta depois de entrar (`?next=`) passa pelo `lib/destino-seguro.ts`. O admin (`(authed)/app/admin/dashboard` e `/lojistas`) segue o desenho "Admin · A · Torre de controle" (estilo `admin/admin.css`, gráfico em `admin/_components/GraficoCrescimento.tsx`) e o `/admin/login` usa o `AuthFlashcar`.
- **Painel da Flashcar (área logada):** `features/flashcar/painel/` — moldura `PainelShell` (menu de ícones no computador; topo branco + barra de baixo no celular), `IconeDuo` (ícones de duas cores, desenhos em `icones-desenhos.tsx`), `MenuConta`, `BotaoAvisos` e `EmBreve`, estilo em `painel.css` (tudo em `.fc-painel`; o `.fc-tema` faz as telas antigas do `@radar/ui` ganharem as cores da marca). Menu (`lib/nav-config.ts`, `navForRole`): todos têm Radar (`/app/catalogo`), Favoritos (`/app/favoritos`) e Compras (`/app/compras`); loja aprovada pra vender (`sellingStatus = APPROVED`) ganha Meus veículos (`/app/meus-veiculos`, cadastrar carro) e Visualizações (`/app/leads`); o lojista tem ainda Loja (`/app/configuracao`) e, se a loja vende, Equipe (`/app/funcionarios`). Planos não vai existir: fora do menu; `/app/planos` continua como sub-rota do Radar (o "Desbloquear" dos cards trancados leva pra lá). Nome que não cabe no menu usa o `curto` (Veículos, Visitas); o `label` segue como título da página. Com mais de 6 itens o menu fica mais justo e a barra do celular (`BarraCelular`) mostra 4 + "Mais". As telas antigas (`.page-wrap`) ocupam a coluna inteira. Páginas sem subtítulo (o `PainelShell` só tem título). O Radar = catálogo com o topo vermelho (`catalogo/_components/RadarHero.tsx`, `RadarOrdem.tsx`) e o card A (`CatalogCard`). A página do carro (`/app/catalogo/[id]`) = desenho aprovado "Página do carro · A + C refinado": `[id]/_components/GaleriaCarro.tsx` (foto grande com a ficha branca por cima, miniaturas com "+N", tela cheia; fotos além do limite do plano viram cadeado) e `CartaoFechar.tsx` (cartão preto: preço + FIPE + economia + WhatsApp, a loja, "Carros da loja" que ainda abre em breve — o catálogo não filtra por loja), estilo em `[id]/carro.css`; no celular o preço e o contato ficam na barra presa embaixo. Mesma lógica de antes (visita, tempo de tela e clique no WhatsApp viram lead; compartilhar; paywall). Meus veículos (`/app/meus-veiculos`) = desenho aprovado "Meus veículos · A · Vitrine da loja": `_components/VitrineLoja.tsx` (o topo do Radar virado pra loja: carros no ar no radar, atalhos que filtram, qual sai do ar primeiro, visualizações e favoritos) e `_components/CardVendedor.tsx` (card A com a situação na foto e as ações na ficha), estilo em `meus-veiculos.css` reaproveitando as classes `rd-*`/`pv-*` do Radar; a lógica (listar, aprovar, pausar, vender, excluir) é a de antes. Cadastrar veículo (`/app/cadastrar-veiculo`) = desenho aprovado "A · Passo a passo com prévia" + o velocímetro do preço: `_wizard/VehicleWizard.tsx` (mesma lógica de FIPE, rascunho e envio; começa pelas fotos; pílulas dos passos, os feitos voltam com um toque; barra presa embaixo), `PreviaAnuncio.tsx` (o card A ao vivo, do lado no computador), `PassoPreco.tsx` + `Velocimetro.tsx` (faixas de `lib/faixas-fipe.ts`, iguais às do `catalog.service`), estilo em `_wizard/cadastro.css`. Visualizações (`/app/leads`) = desenho aprovado "B · Quentes primeiro": `page.tsx` (pílulas dos carros, abas no celular, colunas Quentes/Mornos/Frios, estados vazio/trancado/erro), `_components/CartaoInteressado.tsx` e `_components/formato.ts`, estilo em `leads.css` (classes `vs-*`); mesma chamada `GET /leads`. Nome curto do modelo (pílulas e a pergunta do preço) em `lib/apelido-modelo.ts`. Equipe (`/app/funcionarios`) = desenho aprovado "A · Crachás": `page.tsx` (grade de crachás, aviso de convite enviado/reenviado, ConfirmModal pra cancelar/remover), `_components/Cracha.tsx` e `_components/CrachaConvidar.tsx` (o convite com o e-mail na própria tela; saíram EmployeeCard e InviteEmployeeModal), estilo em `equipe.css` (classes `eq-*`); mesmas chamadas do `employeesApi`. Loja (`/app/configuracao`) = desenho aprovado "A · Vitrine ao vivo": `page.tsx` (blocos Sua loja, Dados da Receita, Você, e a prévia), `_components/LinhaDado.tsx` (dado com lápis, adicionar ou cadeado), `LogoLinha.tsx` (logo: enviar/trocar/remover), `AparelhosConectados.tsx` (sessões), `PreviaLoja.tsx` (o cartão do anúncio); as janelas de edição continuam as de antes; saíram StoreTab, SessionsTab, SessionCard, LogoCard e FieldRow; estilo em `loja.css` (classes `lj-*`). Favoritos, Compras, a economia do mês e o sino ainda não existem no backend: mostram "em breve".

**Tipos compartilhados:** `packages/types/src/` (contratos entre front e back).

**Convenções/regras:** ver [`docs/RULES.md`](./RULES.md) — as "Regras N" citadas nos comentários do código.

---

## 7. Como manter este documento vivo

> ⚠️ Documentação desatualizada é pior que nenhuma. **Atualize este arquivo junto com o código** quando:

- **Adicionar uma feature** → nova linha na tabela (§2) + ajustar diagramas se mudar conexões.
- **Criar um módulo** → atualizar o grafo de dependências (§4).
- **Mudar o schema** → atualizar o ER (§5) e a tabela de entidades.
- **Mudar um fluxo** (cadastro, auth, etc.) → atualizar o diagrama Mermaid correspondente (§3).

**Para a IA:** este arquivo é o ponto de entrada. Ao começar a trabalhar no RadarAuto, leia-o para entender features, conexões e onde fica cada coisa. Os diagramas Mermaid são lidos nativamente. Para detalhes de uma feature, vá ao módulo indicado na tabela §2.

**Dica de fluxo:** sempre que pedir uma feature nova à IA, peça também para atualizar este `ARCHITECTURE.md` no mesmo passo — assim o mapa nunca fica para trás.

---

_Última atualização: gerado a partir da estrutura real do projeto (19 módulos back, 14 telas front, 11 modelos). Mantenha a data ao editar._
