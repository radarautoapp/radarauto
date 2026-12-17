# Histórico do RadarAuto

O que mudou, quando e quem pediu. O que vale hoje fica no `CLAUDE.md` e no `docs/ARCHITECTURE.md`.

## 08/12/2026 — o site público vira Flashcar

- Pedido do Matheus: trocar a landing, o login e o cadastro pelo visual da Flashcar desenhado no canvas.
- Landing nova em `features/flashcar`; login e cadastro na moldura da Flashcar, com a mesma lógica de antes.
- O depoimento do desenho era inventado e saiu antes de ir pro ar; o "CNPJ [preencher]" do rodapé também.
- Créditos das fotos do Wikimedia Commons em `/creditos`.

## 08/12/2026 — painel novo (área logada)

- O Matheus aprovou no canvas o "Painel · A refinado · com o menu do C" e pediu pra começar pelo menu e pela tela do Radar.
- Menu de ícones no lugar do Sidebar/Topbar do `@radar/ui`.
- O catálogo virou o Radar: mesma busca, filtros e paginação; visual novo (radar vermelho com as oportunidades, card A).
- Favoritos e Compras ganharam telas "em breve" (o backend ainda não tem esses dados).
- Primeira versão tirou Meus veículos, Visualizações e Planos do menu de todo mundo. O Matheus corrigiu ("alguns usuários conseguem cadastrar carros ali"): o menu voltou a seguir a aprovação de venda da loja (Meus veículos e Visualizações pra quem vende) e o funcionário voltou a entrar por Meus veículos. Planos continua fora (07/12: "não vai existir"). Na mesma passada: barra "Mais" no celular, telas antigas na largura certa e a barra do cadastro de carro alinhada ao menu novo.

## 08/12/2026 — Meus veículos no visual novo

- Pedido do Matheus: adaptar Meus veículos ao design system novo.
- Primeira tentativa (portar o quadro antigo "App · Meus veículos", lista em linhas) foi recusada: "geralmente tu faz 3 versoes para apresentar... essa ta horrivel e parece que foge do nosso design".
- 3 caminhos no quadro (A Vitrine da loja, B Esteiras, C Ficha do carro); ele escolheu a A, que foi pro código.
- Na mesma passada: o botão vermelho das confirmações (sair, excluir) não tinha estilo no `@radar/ui` e aparecia transparente; ganhou o `.btn-danger`.

## 08/12/2026 — Página do carro no visual novo

- O Matheus mapeou as telas que faltam (lista no CLAUDE.md) e mandou começar pela página do carro.
- 3 caminhos no quadro (A Vitrine, B Raio-X da FIPE, C Falar com a loja); ele pediu "A + C refinadas em 1", aprovou e mandou pro código.
- A galeria e o estilo antigos (`VehicleGallery`, `vehicle-detail.css`) saíram. O "Ver todos os anúncios desta loja" antigo não filtrava nada (o catálogo não tem filtro por loja); virou "Carros da loja", que avisa que abre em breve.

## 08/12/2026 — Cadastrar veículo no visual novo

- 3 caminhos no quadro (A Passo a passo com prévia, B Uma página em blocos, C Foco total); o Matheus escolheu a A, mas não gostou do termômetro do preço (a régua em gradiente) e pediu 3 opções dele: Velocímetro, Degraus e Entre os parecidos. Escolheu o Velocímetro.
- O termômetro antigo chamava −14% de "Oportunidade"; no Radar a Oportunidade é a partir de −20% (e −15% já entra no radar do topo). As faixas novas seguem o backend.
- Ele pediu pra tirar todos os subtítulos das páginas ("não faz sentido"): saíram do cadastro, de Meus veículos ("N anúncios · M no ar") e da moldura do painel (o Início tinha "Visão geral da sua conta").
- A ordem do cadastro mudou: começa pelas fotos. Os termos foram pro último passo. A cidade/UF da loja não chegava no formulário (a loja carrega depois que o assistente abre); agora chega.
- O "12 anúncios parecidos" do desenho virou 8: o recomendado usa no máximo 10 anúncios parecidos.

## 08/12/2026 — Visualizações no visual novo

- 3 caminhos no quadro (A Radar de interessados, B Quentes primeiro, C Por carro); o Matheus escolheu a B, que foi pro código.
- A tela antiga era um acordeão por carro; a nova separa as pessoas por temperatura (quem ligar primeiro fica na esquerda) e filtra por carro. Mesma chamada e mesmos dados (pontos, visitas, tempo, favorito, WhatsApp, telefone só de quem chamou).
- Saíram os textos de explicação (o "hero" com 3 números e as frases dos estados vazios), pela regra de sem subtítulos. O trancado sem Premium continua levando pra Planos, como os cards do Radar; falta decidir o que fazer com isso sem Planos.

## 08/12/2026 — Equipe no visual novo

- 3 caminhos no quadro (A Crachás, B Lista + convite do lado, C Quem cadastra o quê); o Matheus escolheu a A, que foi pro código.
- O convite saiu da janela (modal) e virou o último crachá, com o e-mail direto na tela. Convidar e reenviar mostram um aviso embaixo ("Convite enviado pra …").
- O crachá do convite mostra quantos dias faltam pra vencer (o convite vale 7 dias); vencido, diz "Convite vencido" e dá pra reenviar.

## 08/12/2026 — Loja no visual novo

- 3 caminhos no quadro (A Vitrine ao vivo, B Pílulas + cartões, C Loja completa); o Matheus escolheu a A, que foi pro código.
- As abas (Perfil, Loja, Sessões) viraram uma página só em blocos, com a prévia de como a loja aparece no anúncio do lado. Dados que não mudam (Receita, e-mail e CPF) ganharam um cadeado no lugar da frase "Não editável".
- "Sessões/Revogar" virou "Aparelhos conectados/Sair". As janelas de edição continuam as mesmas.

## 08/12/2026 — Convite de funcionário no visual novo

- 3 caminhos no quadro (A Vitrine, B Crachá ao vivo, C Ingresso); o Matheus escolheu a A, que foi pro código.
- A página saiu da logo RadarAuto e entrou na moldura do login/cadastro da Flashcar. O e-mail do convite, que era um texto solto, virou um campo travado com cadeado.
- "Confirme a senha" virou "Repita a senha"; "As senhas não coincidem." virou "As senhas não são iguais.", com o campo em vermelho. Mesma lógica de antes (convite vale 7 dias; vencido mostra o motivo do backend).

## 08/12/2026 — Página de erro no visual novo

- Antes não havia página de erro própria: o endereço que não existe e a tela que quebrava mostravam a página do Next, em inglês.
- 3 caminhos no quadro (A Fora do radar, B Placa, C Rua sem saída); o Matheus escolheu a A, que foi pro código.
- O 404 diz "Essa página saiu do radar" (com "404" no meio do radar). A tela que quebra usa o mesmo desenho com "Algo deu errado", "Ops!" no radar e o botão "Tentar de novo".

## 08/12/2026 — Link compartilhado do carro no visual novo

- Antes: o link mandava todo mundo pro anúncio na hora; quem não tinha entrado caía no login sem ver o carro e, depois de entrar, ia pro início (perdia o carro). A tela de passagem ainda dizia "RadarAuto", e o cartão do WhatsApp também.
- 3 caminhos no quadro (A Abrindo o anúncio, B Prévia do carro, C Login com o carro); o Matheus escolheu a C, que foi pro código.
- Quem não entrou vê o login com o carro do link na vitrine. Depois de entrar (ou de criar a conta), volta pro carro. Na mesma passada, o login passou a aceitar a volta (`?next=`) pra qualquer página do painel, e o cartão do WhatsApp passou a dizer Flashcar.

## 08/12/2026 — Admin no visual novo

- 3 caminhos no quadro (A Torre de controle, B Lojas primeiro, C Relatório), cada um com o Painel e Lojistas; o Matheus escolheu a A, que foi pro código.
- "Pendentes" saiu do Painel: ninguém usa mais (o admin liga a venda direto); no lugar entrou "só compram". A projeção da receita do mês seguinte saiu (não estava no desenho); a Receita das assinaturas ficou, porque o backend ainda calcula.
- Lojistas ganhou as pílulas Vendem/Só compram e o selo "Nova"; a chave virou a do desenho. O login do admin foi pra moldura do login da loja.
- Com isso todas as telas do site estão no visual da Flashcar.

## 09/12/2026 — Cobrança desligada: tudo liberado

- O Matheus decidiu: "por enquanto ninguém vai precisar pagar, vai ser liberado".
- Em vez de apagar o paywall, entrou uma chave só no backend (`common/paywall.ts`, `PAYWALL.ligado = false`): o Radar, a página do carro e as Visualizações tratam todo mundo como Premium. Pra voltar a cobrar é só ligar a chave.
- Os testes da trava continuam (ligam a chave) e ganharam os do "liberado". As telas de trancado ficaram no código, mas não aparecem mais.
- Na mesma conversa o Matheus mandou tirar o cartão de Receita do Painel do admin (com ninguém pagando, ia mostrar zero). Os números de Vendas ficaram um embaixo do outro no lugar.

## 09/12/2026 — API sai do Railway e vai pra Vercel

- A API estava fora do ar desde 08/12: o endereço no Railway respondia "Application not found" (o projeto de lá não existe mais/não está acessível). O banco e as fotos sempre estiveram no Supabase, então nada se perdeu.
- O Matheus pediu pra usar só Supabase e Vercel. A API ganhou uma entrada de função da Vercel (mesma configuração do servidor normal), as duas tarefas automáticas viraram rotas protegidas por chave (`CRON_SECRET`) chamadas pela agenda do Supabase, e o site passou a diminuir as fotos antes de enviar (a Vercel aceita até 4,5 MB por envio).
- Testado: a API ligada pela entrada da Vercel respondeu o health, recusou a tarefa sem chave/chave errada e rodou com a certa; 8 fotos de 38,9 MB viraram 2 MB. Passo a passo da subida em docs/SUBIR-API-VERCEL.md.
- Na mesma tarde: os dois bancos do Supabase estavam **pausados**. O `radarautoapp-project` (São Paulo) foi religado (o Pro cobre 1 banco) e virou o da produção: tem as marcas (com logo), os estados e as cidades, e só teste de junho (2 usuários, 1 loja, 2 carros); faltavam nele as 3 migrações de julho. O `radarauto-project` (EUA) ficou pausado: a cópia de 03/08 tinha 7 usuários e 6 carros de teste de julho (o Matheus: "são apenas dados de teste"). As senhas da produção saem de `apps/api/scripts/configurar-producao.sh`, que também aplica as migrações e guarda a chave da agenda no cofre.
- **No ar às 11h04 (Brasília):** API na Vercel em `api.radarauto.app` (o CNAME `api` no GoDaddy aponta pra Vercel), banco de São Paulo com as migrações de julho, agenda do Supabase ligada (a 1ª chamada pausou 2 anúncios de teste vencidos). Testado no ar: health, banco, login errado, código de cadastro pelo Resend, tarefa sem chave recusada, CORS do site. A 1ª montagem falhou porque o `NODE_ENV=production` fazia o pnpm pular as devDependencies; a instalação agora força `NODE_ENV=development`.

## 09/12/2026 — Auditoria e os consertos urgentes

- O Matheus pediu testes, auditoria e pontas soltas depois da subida. Relatório em `docs/AUDITORIA-2026-12-09.md` (testes no ar, Supabase, Vercel, DNS, dependências e duas revisões de código).
- Ele aprovou consertar os urgentes que são só código: limite de tentativas por IP (a API via todo mundo como 127.0.0.1), segredo fora do log (a chave das tarefas aparecia aberta), Planos fora do menu (checkout de mentira), loja revogada some da vitrine, renovação que estende a sessão (todo mundo caía no 7º dia) e dependências com falha conhecida (Next, sharp, express/multer). De brinde: foto só JPEG/PNG/WebP pela assinatura e o teste antigo do cadastro de lojista (faltava o CNAE automotivo no dado de mentira).
- Testado: 177 testes da API passando, tipos ok, API e site montando, menu sem Planos conferido na tela. Falta trocar a chave das tarefas (ficou no log da Vercel).
- Publicado na `main` em 09/12 (ele liberou). A chave das tarefas continua a antiga: trocar com `apps/api/scripts/trocar-chave-das-tarefas.sh` e publicar de novo pra Vercel pegar a nova.
- Testado no ar (13h14–13h20): login dá 401 dez vezes e 429 na 11ª; IP falso no cabeçalho não dribla o limite; a tarefa das 13h20 voltou 200 com a chave como `[REDACTED]` no registro (as de antes da publicação mostravam a chave). Achado novo: o contador do limite fica na memória de cada cópia da função (I20 da auditoria).
- Ele pediu a conta de admin: comando `apps/api/scripts/criar-admin.sh` (senha escondida no terminal dele, só o hash vai pro SQL colado no Supabase). Testado num banco local com as migrações: cria, recusa senhas que não batem, e na 2ª vez troca a senha sem duplicar a conta.
- Ele não quer limite de tamanho na senha ("quero digitar quantos caracteres eu quiser"): o comando aceita qualquer tamanho, só não vazia e até 128 (o limite do login). Espaços no começo e no fim são mantidos.

## 09/12/2026 — Painel e admin novos no ar

- Ele entrou no admin e viu a área logada e o admin no azul antigo: o painel novo (as telas aprovadas em 08/12) estava só no Mac, no `~/radarauto`.
- Juntei com a `main` numa cópia separada (`~/radarauto-painel-no-ar`). Conflitos: `app-setup.ts` (ficou o da main, com as proteções), `nav-config.ts` (menu do painel, sem Planos), o teste do catálogo e este histórico. Só o site mudou; a API ficou igual.
- Testado: 177 testes da API, tipos, site montando (25 rotas) e a prévia do Radar, do Painel do admin e dos Lojistas. Publicado na `main` (ele: "Pode publicar").

## 09/12/2026 — Lojista só por convite, e loja só vende

- Ele pediu: "um lojista não pode se cadastrar lá por cadastre… tem que ser apenas o revendedor"; o lojista recebe do admin um link com o formulário de lojista.
- Decisões dele: loja convidada já entra liberada pra vender; no site só revendedor (os "Cadastre sua loja" viraram "Criar conta", sem link de "quero ser lojista"; o "É lojista e quer anunciar?" do Contato saiu); telas no padrão aprovado (Equipe e convite de funcionário), com prévia antes de subir.
- Logo depois: "o lojista não compra, ele apenas vende". Decisões: funcionário igual ao lojista; o Radar some pra loja (e a API barra); a chave "Vende" desligada = loja pausada.
- Feito: convite de lojista na API (`modules/store-invites`, migração `convite_de_lojista`), e-mail da Flashcar com escape, cadastro só com convite (e-mail do convite, sem código de e-mail), `common/quem-compra.ts`, menus/rotas por papel, aviso de loja pausada, "Pausada" no admin. 200 testes da API; prévia com a api-falsa (convidar, erro de e-mail com conta, link com o e-mail travado até "Conta criada!", menu da loja, link de carro barrado, loja pausada, Painel e Lojistas).
- Antes de publicar ele mandou o print do celular: o aceite dos termos estava no cadastro de VEÍCULO (só no site, travando o "Salvar alterações"). Pediu pra tirar de lá e pôr no cadastro do lojista e do revendedor, onde não existia. Feito: saiu do VehicleWizard; entrou no passo Senha do cadastro ("Criar conta" só libera marcado), a API exige `acceptTerms` e grava `User.termsAcceptedAt` (migração `aceite_dos_termos`). 204 testes; prévia conferida.

## 09/12/2026 — Ativo/Inativo e a aba Revendedores

- Ele pediu: em Lojistas, a chave "Vende" vira Ativo/Inativo; e uma aba de Revendedores no admin.
- Lojistas: pílulas Todos/Ativos/Inativos, chave Ativo/Inativo (mesma regra: ativo = APPROVED), Painel com "lojistas ativos" e "inativos"; o aviso da loja virou "Loja inativa" (`/app/loja-inativa`). Os links antigos (`vendem`, `pausadas`, `so-compram`) ainda abrem o filtro certo.
- Revendedores (`/app/admin/revendedores`, no padrão de Lojistas): busca por nome ou e-mail, Todos/Ativos/Inativos, cadastro, último acesso, carros de interesse, e-mail e telefone (sem CPF) e a chave Ativo/Inativo (`User.active`; inativar derruba as sessões; o login diz "Sua conta está inativa"). API: `GET/PATCH /users/admin/revendedores` (só admin). Sem mudança no banco (o `active` já existia).
- Ele também perguntou de onde vem a FIPE: BrasilAPI (e a Parallelum se ela falhar), que copiam a tabela oficial; o filtro por ano vai direto no site oficial (veiculos.fipe.org.br); cópia de 12 h na memória e no banco (FipeCache).

## 09/12/2026 — Carros no admin, paginação, "interessados" e o Radar mais enxuto

- Ele pediu: ver todos os carros no admin e paginação em Carros, Lojistas e Revendedores. Feito: aba Carros (`/app/admin/carros`, só leitura, `GET /admin/carros`) e as três listas de 20 em 20 com busca e filtro no servidor (`common/paginacao.ts`, `useListaAdmin`, `Paginacao`). O número de carros no ar do Painel abre Carros.
- "Alterar o termo leads por interessados" (também na página do lojista): todo texto da tela diz interessado(s) — Painel do admin, gráfico, Sobre, Privacidade e a mensagem da API. Na página do lojista não havia "leads" escrito; só o endereço, que virou `/app/interessados` (o antigo leva pra lá).
- Pelo print do Radar no celular (revendedor): a aba Compras saiu do menu (`/app/compras` volta pro Radar), o cartão "Economia do mês · Em breve" saiu, o radar ficou mais baixo no celular (radar menor e filtros + Ajustar na mesma linha: ~221 → ~161 px) e o "1 carros no radar" virou "1 carro".
- 217 testes da API; prévia conferida (paginação, busca, filtros, menu do admin, Radar no celular e no computador, endereços antigos).

## 09/12/2026 — Celular: menos rolar, menus de baixo, compartilhar e correções

- Ele pediu: menos rolar (ex.: login), botão de compartilhar o carro do lojista no WhatsApp (igual ao da página do carro), o "⋯" virando bottom sheet (e os outros menus em balão também), conferir espaçamento e quebra de layout. No meio: emojis viravam "?" na mensagem do WhatsApp.
- Erro meu achado no caminho (no ar desde a publicação das 15h17): ao tirar a "Economia do mês" do Radar apaguei o estilo `rd-eco` e mexi no `rd-topo`, que Meus veículos também usa — o cartão preto "Visualizações dos seus carros" ficou sem estilo e, no computador, desceu pra baixo do vermelho. Voltou como era (o Radar usa `rd-topo-cheio`). Ele preferiu publicar junto com o resto.
- Feito: topo vermelho do login/cadastro/convites mais baixo no celular (370 → 248 px; o botão Entrar aparece sem rolar); Meus veículos mais baixo no celular (atalhos numa linha que rola de lado, cartão preto mais justo, pílula "sai em…" com o apelido do modelo e "…"); botão de compartilhar no card do carro no ar; `FolhaOuBalao` nos 5 menus; WhatsApp por `api.whatsapp.com/send`; Loja ("Adicionar logo" desce em tela estreita); admin Carros com nome em 2 linhas e versão em 1; selo "Novo" com espaço em Revendedores; sem a linha de rolagem embaixo das pílulas do admin.
- Conferido na prévia com nomes compridos da FIPE (375 px): sem nada vazando da tela em Meus veículos, Visualizações, Equipe, Loja, Cadastrar veículo, Radar, página do carro, Painel/Carros/Lojistas/Revendedores do admin, login, cadastro e login do admin; os menus de baixo abrem, escolhem e fecham; no computador continuam balão.

## 09/12/2026 (tarde) — WhatsApp direto no card e "⋯" em janela no computador

- Ele pediu: o botão de compartilhar do card tem que ser o ícone do WhatsApp e mandar direto pro WhatsApp; e o "⋯" no computador abrir uma janela (o balão saía da tela embaixo — print dele).
- Feito: botão com o ícone do WhatsApp (link `api.whatsapp.com/send?text=…`, nova aba) no lugar do compartilhar; a mensagem é a mesma. Emojis conferidos com curl: o api.whatsapp.com mantém em todos os caminhos (app do celular, WhatsApp Web, app do computador); o wa.me troca todos por losango. `FolhaOuBalao` ganhou `noComputador="janela"` (janela no meio com fundo escuro, X, Esc, Tab preso dentro); só o "⋯" do carro usa. No celular, tudo igual (folha de baixo).
- Depois ele disse que o "⋯" só faz sentido se não tiver espaço no card: Vendido/Reverter e Excluir viraram botões no card quando cabem (medido de verdade, por card); o "⋯" fica só quando não cabem (em 1440 nenhum card tem "⋯"; em 1280 e no celular, só o carro no ar). Excluir continua pedindo confirmação.
- A página do carro (revendedor) ficou como estava: lá o WhatsApp é o botão de chamar a loja.

## 09/12/2026 — Login e sessões caindo por 2 minutos (API presa no banco)

- Ele mandou o print de um lojista que não conseguia entrar ("Algo deu errado do nosso lado"). No registro da Vercel: das 15h50 às 15h52 uma cópia da API ficou presa — todo pedido nela esperava 10 s e caía (401 nas telas, então quem estava logado foi deslogado; 500 no login e na renovação). Voltou sozinha às 15h52; os logins seguintes passaram. Supabase sem incidente.
- Causa provável: gravações soltas (sem `await`) — o "visto por último" da sessão em todo pedido (`validateSession`, sem limite), o mesmo no `LastSeenInterceptor`, a visualização do carro e o cache da FIPE. Na Vercel a cópia congela depois de responder e a gravação fica presa segurando a única ligação com o banco (`connection_limit=1`). O registro não mostrava o erro de verdade (só "failed with status code 500").
- Conserto: as gravações passaram a ser esperadas (a do `validateSession` saiu: o interceptor já grava, 1x por minuto); o erro 500 vai inteiro pro registro (`res.err`); de quebra o registro parou de guardar IP/localização de quem pede e o token OIDC/assinatura da Vercel. Testes novos: `last-seen.interceptor.spec`, `http-exception.filter.spec`, cabeçalhos em `log-sem-segredo.spec` (224 no total).

## 10/12/2026 — Dois preços, o dono vendo o próprio anúncio, topo sem radar e WhatsApp do interessado

- Ele pediu: (1) tirar o radar da tela de veículos do vendedor; (2) radar do comprador menor; (3) o vendedor clicar no card e ver o anúncio como o comprador, sem virar interessado; (4) dois preços — o do cadastro é o do cliente, e o de venda (só o dono vê/edita) é posto quando o gerente publica (ex.: cliente pede 10.000, a loja vende por 12.000); (5) o número do interessado abrir o WhatsApp (e depois: formatado).
- Decisões dele: o cartão preto das visualizações fica, numa faixa baixa; o funcionário NÃO vê o preço de venda e não abre o anúncio pelo card.
- Achado no caminho: a lista de interessados mandava o preço de venda pro funcionário — passou a mandar o do cliente.
- Conferido com a API de verdade num banco de teste local (migrações + semente do projeto + 3 carros): publicar com preço grava os dois; o dono abrindo o anúncio não conta visita nem interessado; o comprador conta; nenhuma resposta do comprador tem `clientPrice`; o funcionário recebe `price: null`. Testes: 25 suítes / 233 na API (novos: `vehicles.precos.spec`, casos do dono em `catalog.service.spec`, preço em `leads.service.spec`).
- Próximos pedidos dele (10/12): foto por último no cadastro; cidade/estado no filtro e filtros guardados; freteiro da loja com WhatsApp na "Entrega disponível" e entrega automática (sem a chave no cadastro); página "Carros da loja".

## 10/12/2026 (tarde) — Foto por último, filtro de estado, filtros guardados, freteiro e entrega automática

- Ele pediu (mais 5 pontos): foto por último no cadastro; cidade e estado no filtro com os filtros guardados ao sair e voltar; o lojista
  cadastrar um serviço (freteiro) e o comprador, ao clicar em "Entrega disponível", ver o WhatsApp dele numa janela/folha; entrega
  automática, sem a chave "Car Delivery" no cadastro; e a página "Carros da loja", que estava "em breve".
- Feitos os 4 primeiros (o quinto é tela nova: 3 versões no quadro antes). Depois ele pediu o preço "o quanto antes" no cadastro: foi pra logo depois do modelo (é quando a FIPE é conhecida; o Recomendado não usa a categoria) e, na edição, virou o primeiro passo. O primeiro lote do dia (dois preços etc.) foi publicado antes:
  fa67a22, com a migração `20261210120000_preco_do_cliente` aplicada no Supabase.
- Conferido com a API de verdade no banco de teste local: freteiro cadastrado na Loja, os carros da loja com entrega, a janela da entrega
  com o WhatsApp e a mensagem, o filtro SC/Blumenau guardado depois de sair e voltar, e os passos do cadastro terminando nas fotos.
  Testes: 26 suítes / 241 (novos: `stores.fretes.spec`, entrega em `catalog.service.spec`).

## 10/12/2026 (fim da tarde) — Página "Carros da loja"

- O lote 2 (freteiro, entrega automática, filtro de estado, cadastro novo) foi publicado: c433981, com a migração
  `20261210150000_fretes_da_loja` aplicada no Supabase (RLS ligado, como as outras tabelas).
- "Carros da loja" (estava "em breve"): 3 versões no quadro (A · Faixa preta, B · Capa vermelha, C · Loja ao lado, com celular);
  ele escolheu a A. Feita em `/app/catalogo/loja/[id]` com a API nova (`GET /catalog/lojas/:id` e `?loja=` no catálogo).
- Ajuste no caminho: em 1280 de largura o "desde 2019" do cartão cortava — o cartão virou metade/metade e o número quebra em vez de cortar.
- Conferido na prévia com a API de verdade: o botão da página do carro abre a loja; o cartão, os carros, a janela do freteiro e o WhatsApp
  da loja; no celular o cartão empilha sem vazar. Testes: 245 (novos: a loja pública em `catalog.service.spec`).
- Publicado com o OK dele: 72f4e1c. A API subiu; o site caiu na montagem no `next/font` (o Google mandou a Open Sans num formato
  que o build não reconhece; do Mac o mesmo pedido voltava normal) e a versão anterior ficou no ar. O commit vazio 233ed76 foi pulado
  pela Vercel (projeto sem mudança); o af9fcac (só a anotação em `fonte.ts`) montou e está no ar desde ~16h15. Conferido no ar: a rota
  `/app/catalogo/loja/[id]` responde, o CSS e os textos novos estão lá, o botão da página do carro leva pra loja e o "em breve" saiu;
  `GET /catalog/lojas/:id` e `?loja=` respondem 401 sem login.

## 10/12/2026 (noite) — Funcionário só mexe nos carros que ele cadastrou

- Pedido dele: o funcionário só tem acesso aos carros que ele mesmo cadastrou; não edita carro de outro funcionário nem do
  lojista; só o lojista vê e edita todos.
- Antes: o funcionário via e mexia (editar, pausar, vender, excluir) em todos os carros da loja — o código só conferia a loja.
- Feito sem migração (quem cadastrou já ficava no anúncio, `Listing.createdById`): regra em `common/quem-mexe-no-carro.ts`,
  aplicada na lista de Meus veículos, na edição, em pausar/vender/excluir e nas Visualizações (que também mostravam os
  interessados — com telefone — dos carros de todos).
- Conferido na prévia com a API de verdade: o funcionário vê só o carro dele em Meus veículos e nas Visualizações; abrir,
  pausar, vender e excluir o carro do lojista dá 403 (o banco não muda); o lojista vê os três e abre o do funcionário.
  Testes: 257.

## 10/12/2026 (noite) — Cadastro sem Categoria e Local, com a Avaliação

- Pedido dele (print do cadastro riscado): tirar Categoria e Local; o local é o da loja; a categoria "de acordo que vem com a
  FIPE ou não coloca"; depois do Preço, uma aba "Avaliação" pra passar os gastos do carro (campo de texto, estilo observação).
- Feito: o local vem do cadastro da loja na API (cadastro e edição; a migração `20261210200000_avaliacao_e_local_da_loja`
  alinha os carros antigos com a cidade da loja); a categoria sai do nome do modelo da FIPE (a regra que o site usava pra
  pré-marcar a escolha foi pra API) ou fica vazia; Avaliação = `Vehicle.expensesNote`, só a loja vê, e o dono lê os gastos
  na janela de publicar. A FIPE não traz carroceria — a pista é o nome do modelo.
- Conferido na prévia com a API de verdade: passos novos no cadastro e na edição; o funcionário salva os gastos (voltam no
  campo); cadastro novo com cidade de outro estado grava a da loja e a categoria "SUV" pelo T-Cross; o dono vê os gastos ao
  publicar; celular e 1280×720 sem vazar. Testes: 271.
- Ajuste pedido por ele no mesmo dia: os gastos saíram da janela de publicar do dono ("não precisa aparecer aqui"); ficam só na
  aba Avaliação (cadastro e edição). A lista de Meus veículos deixou de mandar o campo.
- Mais um pedido dele no mesmo dia: os gastos da Avaliação "têm que aparecer na página do veículo também" — viraram públicos
  como as Observações (bloco "Avaliação" na página do carro; o comprador vê). O aviso da aba trocou de "Só a loja vê" pra
  "Aparece na página do carro". Testes: 273.

## 10/12/2026 (noite) — Radar mais baixo, "Filtrar" e preço sugerido 25–30% abaixo da FIPE

- "Precisamos diminuir o tamanho do Radar ali, tá muito grande" — a altura (ele escolheu o radar animado da tela Radar, não o
  bloco vermelho da página do carro). Virou uma faixa: computador 164 → ~104 px (uma linha: radar, número, filtros, botão);
  celular 138 → ~72 px (uma linha, o botão só no ícone; os filtros embaixo só com filtro ligado). O 1º carro sobe ~60 px.
- "O Ajustar ali pode ser Filtrar né?" — o botão agora diz Filtrar.
- "No preço sugerido damos 10% abaixo da FIPE né? Dá pra colocar 25%–30%?" — sem parecidos no ar, o Recomendado virou a faixa
  25% a 30% abaixo da FIPE (ex.: FIPE R$ 79.000 → R$ 55.300 a 59.300); o "Usar" preenche o de 25%. Com 3+ parecidos segue a
  média deles, como antes. Testes: 274.
- Publicado com o OK dele: c1005f5 (~17h38). Antes, a migração `20261210200000_avaliacao_e_local_da_loja` foi aplicada no
  Supabase: os 2 carros que existiam passaram de Blumenau/SC pra JOINVILLE/SC (a cidade da loja, gravada em maiúsculas);
  checksum registrado; RLS segue em todas as tabelas. Conferido no ar: API e site no c1005f5, rotas protegidas pedem login,
  e as marcas novas (radar baixo, Filtrar, aba Avaliação, faixa do Recomendado, Avaliação na página do carro) estão lá.

## 11/12/2026 — Cartão da loja menor no celular, ordem da página do carro e Entrar na landing

- "Pessoal tá reclamando que esse card preto da loja ficou muito grande, tem que ser pelo menos a metade desse tamanho no
  mobile" (print da página do carro no celular): o cartão virou uma faixa — ~200 → ~97 px sem selos (~135 px com Verificada e
  Entrega). No computador nada mudou.
- "Tem que vir antes do opcionais avaliação, depois opcionais e depois observação": a página do carro ficou Ficha técnica →
  Avaliação → Opcionais → Observações.
- "Na landing no mobile não tem o botão Entrar, precisa ter": o Entrar estava escondido no celular; voltou, com logo e botões
  menores no topo pra caber numa linha (72 px).
- O ambiente de teste local foi recriado (a pasta temporária foi limpa à noite): banco novo na porta 54330, migrações, seed e
  dois carros de teste com as fotos que sobraram em `apps/api/uploads`.
- Ajuste no mesmo dia: "remove o Avaliação e o desde, por favor, deixa mais compacto possível" — no celular o cartão virou
  uma linha (~63 px sem selos, ~97 px com Verificada/Entrega); Avaliação e "desde" ficam só no computador.
- Publicado com o OK dele: 858fe8f (só o site; sem migração). Conferido no ar: a página do carro com o cartão compacto e a
  ordem Avaliação → Opcionais → Observações; a landing no celular (375 px) com Entrar e Cadastrar numa linha (topo de 72 px).

## 11/12/2026 — O gestor, o Negociador e a Minha conta

- "Quero mais uma função de funcionário, a de gestor: ele tem tudo o que o dono da loja tem, menos a parte de configurações
  (alterar nomes da loja e essas coisas)". Feito com um papel novo no banco (`gestor`, migração `20261211120000_papel_gestor`)
  e a regra central em `common/papeis-da-loja.ts`. Decisões que tomei pra proteger o dono (ele pode mudar): o gestor convida e
  remove só negociadores; convidar gestor, trocar o papel e remover gestor é só do dono; o gestor fica logado em vários
  aparelhos como o dono.
- "As 2 funções que o dono pode convidar: negociador (a que já existe) e gestor": o funcionário passou a se chamar Negociador na
  tela (no código continua `funcionario`).
- "Os dados pessoais do dono não precisam estar vinculados ali [na Loja], apenas da empresa": a Loja ficou só com a empresa; os
  dados da pessoa e os aparelhos foram pra Minha conta (menu do avatar), pra todo mundo. De quebra, a janela do WhatsApp parou de
  quebrar pra quem não tem telefone (negociador convidado sem telefone quebrava a tela).
- Conferido na prévia com a API de verdade (gestor de teste criado no banco local): menus, Equipe pelos dois lados, aprovar,
  trocar o papel e as recusas (mudar a loja, convidar gestor, trocar papel, comprar). Testes: 286.
- Publicado com o OK dele: 2e39353. Antes, a migração `20261211120000_papel_gestor` foi aplicada no Supabase (o enum ganhou
  `gestor` no fim da lista — o schema.prisma foi reordenado igual; checksum registrado; RLS segue em todas as tabelas).
  Conferido no ar: a rota de trocar o papel existe (pede login), Minha conta abre, a Equipe tem Negociador/Gestor e a Loja
  não tem mais o bloco "Você".
- Painel do admin (print dele): o quadrado "lojistas ativos" virou "unidades ativas" (e o do lado, "inativas", pra concordar;
  com 1, singular). Depois ele pediu também o menu: "Lojistas" virou "Unidades" (o endereço continua /app/admin/lojistas).
- E "Revendas muda para Compradores": o menu do admin (e o título da página) virou "Compradores" (endereço /app/admin/revendedores).
  No menu lateral do computador (72 px) a palavra usa letra 10,5 px (`pn-item-longo`, nome com mais de 10 letras) pra caber.
- Publicado com o OK dele: 4e9b3a6 (só o site). Conferido no ar: "unidades ativas", Unidades e Compradores no menu, sem o "Revenda".

## 11/12/2026 (tarde) — Várias unidades pro gestor e pro dono

- Pedido (com o print do seletor de contas do Instagram): "o gerente pode ser gerente de mais de uma unidade… precisamos de uma
  forma dele conseguir alterar a unidade, e ele pode ser convidado pra mais de 1 unidade". Respostas dele: o "gerente" é o
  gestor (o nome continua Gestor); quem pode estar em várias unidades: gestor e dono; quem já tem conta aceita pelo link do e-mail.
- Feito com a tabela de vínculos `StoreMember` (migração `20261211170000_varias_unidades`) e a unidade aberta guardada por
  aparelho (`Session.storeId`). O seletor fica no menu do avatar, com o ✓ na unidade aberta; trocar recarrega o painel já nela.
- Convites pra quem já tem conta: na Equipe, o dono convida um gestor de outra unidade (só como gestor); no admin, o convite de
  loja pra quem já é dono/gestor abre uma unidade nova só com o CNPJ (a pessoa vira dona dela). As duas telas de convite ganharam
  o modo "já tenho conta": entrar → volta pro convite → aceitar / mandar o CNPJ; logado com outro e-mail, "Sair e entrar com o
  e-mail do convite".
- Decisões que tomei (ele pode mudar): o negociador fica numa unidade só; tirar da equipe quem tem outras unidades tira só daquela
  unidade (a conta fica); convidar quem já tem conta como negociador é recusado com aviso claro.
- Achado no teste e consertado: sair e entrar com outra conta na mesma aba mostrava o menu e o papel da conta anterior por até
  1 minuto (o /auth/me ficava guardado). Agora sair limpa essa memória.
- Conferido na prévia com duas lojas locais (computador 1280×720 e celular): troca de unidade pelos dois lados, Equipe por
  unidade, rebaixar quem tem 2 unidades (recusado), tirar só de uma unidade, convite de gestor com conta (recusado como
  negociador, aceito como gestor) e o aceite pelo link, o convite de unidade nova (logado com outra conta, login e volta, CNPJ
  repetido recusado). O cadastro da unidade com sucesso ficou no teste automático (o CNPJ de verdade depende da Receita).
  Testes: 300.

## 11/12/2026 (fim da tarde) — Fora o design antigo; Estado e Cidade primeiro no filtro

- Ele aprovou o seletor de unidades ("perfeito é isso mesmo") e mandou o print da lista vazia de Meus veículos: "usa ícones
  e fonts do design system antigo, veja em mais lugares que possa estar tendo isso". Varri o site (o que importa o
  `@radar/ui` e o `lucide-react`, mais uma medição na prévia da letra e dos ícones de cada tela) e troquei tudo o que aparece:
  lista vazia e erro (Meus veículos, Radar, carro e loja que não existem), a confirmação de sair/excluir/tirar da equipe/
  aparelhos/logo, as janelas de editar da Loja e da Minha conta (inclusive a logo e o código do WhatsApp), o painel de filtros
  do Radar inteiro, as setas da paginação e o "ordenar", a busca da FIPE, os opcionais e as fotos do cadastro de carro, o
  recorte de foto, os ícones e o olho da senha do cadastro de conta, o "Conta criada!" e as telas de "Carregando".
- Peças novas e reaproveitáveis: `Vazio`/`ErroDaLista`, `JanelaConfirmar`, `painel/campos.tsx`, `JanelaSucesso` e 9 ícones
  novos de duas cores. Sem subtítulo nas listas vazias (regra dele de 08/12).
- No meio, ele pediu: "no filtro, estado e cidade coloca eles em primeiro" — feito.
- Em Meus veículos vazio, o cartão ficou só com o ícone e "Nenhum carro cadastrado": o botão "Cadastrar veículo" do topo já
  está logo acima (eram dois botões iguais, um embaixo do outro).
- Conferido na prévia no computador (1280×720) e no celular: as janelas viram folha de baixo no celular, com o botão forte em
  cima. O cadastro de conta foi percorrido até o "Conta criada!" (no modo de teste o código do e-mail sai duas vezes por causa
  do React de desenvolvimento; não acontece no site no ar).
- Fica de fora: a tela de planos (desligada, sem rota) ainda usa as peças antigas.
- Publicado com o OK dele ("Pode publicar"), junto com as várias unidades. Antes, a migração
  `20261211170000_varias_unidades` foi aplicada no Supabase pelo SQL Editor (2 vínculos criados, um por pessoa de loja;
  checksum registrado no `_prisma_migrations`; RLS segue em todas as tabelas).
- No ar: 439bc19. Conferido: a API nova respondeu em ~50 s (`/auth/unidades` e o aceite do convite existem e pedem login) e
  o site novo em ~3 min. Depois do deploy, o passo de segurança do banco (de novo só o INSERT dos vínculos) não achou ninguém
  sem vínculo: 2 vínculos para 2 pessoas de loja.

## 12/12/2026 — 5 ajustes do app + WhatsApp do negociador

- Lista que ele colou ("Ajustes no aplicativo da Flash Car"):
  1. FIPE recolhível na tela de preço do negociador: recolhida, só o preço sugerido de venda e o botão. Começa recolhida, e
     fechada ela também some da prévia do card (que mostrava a FIPE). O negociador passou a ver o preço sugerido (antes só
     o dono via).
  2. Até 30 fotos (era 8). Pra caber no limite de 4,5 MB da Vercel, as fotos passaram a subir antes, em lotes de 6, e o
     cadastro manda só os endereços. Conferido na prévia: 9 fotos novas = 2 lotes, ordem e capa certas.
  3. O comprador vê só a cidade da loja: saiu o "Na Flashcar desde" da página do carro, de Carros da loja e da prévia da
     tela Loja.
  4. Ficha com "Único dono" (botão como Manual/Automático) e "Revisado na concessionária até" (km, como a quilometragem).
     Ficam só no cadastro, como o resto da ficha (a edição não tem a Ficha desde 10/12).
  5. Carro ativado volta pro topo de Meus veículos (ativar, tirar da pausa, aprovar, salvar edição no ar). Conferido: o
     Cruze reativado passou pro primeiro lugar. O Radar do comprador não mudou.
- No meio, ele pediu: "compartilhar o carro no WhatsApp pro negociador logo quando ele cria o carro no card, mas sem o link
  se ainda não foi aprovado pelo gestor". Feito: o botão aparece pro negociador (aguardando: sem link e sem preço; no ar:
  com o link e sem preço, porque ele não vê o preço de venda).
- O banco local de teste tinha sumido (pasta temporária); recriado. O seed passou a criar os vínculos de unidade.
- Testes: 310.

- Publicado em 12/12: a migração `20261212120000_ficha_fotos_e_topo` foi aplicada no Supabase antes do push (2 anúncios ganharam a ordem; 0 tabelas sem RLS).

## 14/12/2026 — olho da FIPE, foto no WhatsApp do negociador e cadastro sem dado do dono

- "Onde tem Ver FIPE não precisa, deixa só o toggle do olho": o botão virou só o ícone (olho; aberto, olho riscado).
- "Quando o negociador envia o carro, não está indo a foto e faltam informações" (print de um Gol 2010 aguardando: só
  "Flashcar", nome, cidade e km). Causas: sem o link (carro aguardando) o WhatsApp não tem de onde puxar a foto; o nome da
  loja vinha da /stores/me, que o negociador não lê; e sem preço a FIPE também sumia. Agora: nome da unidade, FIPE e, no
  celular, a capa junto pelo compartilhar do aparelho. Preço continua fora (aguardando não tem preço de venda e o
  negociador não vê o de venda); o link entra depois da aprovação.
- "No cadastro de loja, não quero que apareçam os dados pessoais do dono": saiu o Responsável (sócio) da revisão do CNPJ e
  o nome sugerido pelo sócio; a API parou de ler/mandar os sócios.
- Não deu pra testar no iPhone simulado (o teclado do simulador não digitou o login); a foto virando JPEG foi conferida no
  navegador do computador. Testes: 310.
- Depois, vendo a mensagem de exemplo: "cadê os opcionais e o resto?". A mensagem passou a levar a ficha toda (câmbio e
  combustível, cor, único dono, revisão na concessionária, todos os opcionais, Avaliação e Observações); a lista de Meus
  veículos passou a mandar esses campos. Testes: 311.
- "Está igual quando compartilha da página de detalhes?" Não estava (a página tinha o formato antigo: até 8 opcionais,
  sem cor/único dono/revisão/avaliação). Ele: "deixa igual, menos o link, mas a foto precisa ir junto". Agora o card e o
  "Compartilhar anúncio" da página usam a mesma mensagem, sem link, com a capa junto pelo compartilhar do celular (no ar
  também). O "Tenho interesse" pra loja usa a mesma mensagem e mantém o link. Conferido na prévia (celular simulado): os
  dois textos idênticos, com a foto em JPEG.
- "Tentamos cadastrar um negociador, mas o e-mail já era de comprador" (o convite recusava: comprador não entrava em loja
  desde 11/12). Perguntei; ele escolheu primeiro "os dois na mesma conta" e corrigiu logo: "o comprador vira negociador…
  ele não pode ser os 2". Agora o convite aceita e-mail de comprador; o e-mail e a página avisam que a conta deixa de
  comprar; ao aceitar, vira negociador da loja. Tirar da equipe libera o CPF além do e-mail. Conferido na prévia: o
  comprador de teste aceitou, caiu em Meus veículos e o Radar passou a mandar pra lá. Testes: 315.
- Depois de publicar (dab5ea1): "tira esse opcional" (Faróis de xenônio) — saiu da lista; quem já tem continua vendo na
  edição. E a pergunta "1985 é o mais antigo, mas tem carro mais antigo, não?": a lista de anos vem da FIPE, que começa
  em 1985; ficou explicado (sem mudança).
- "Mas se tem carros mais antigos, como cadastramos?" Ofereci: ano livre com modelo digitado (sem FIPE), ou também a marca
  digitada. Ele escolheu deixar como está (só de 1985 pra frente).
- Print de uma mensagem enviada no grupo: emojis viraram "�" e as linhas vieram emendadas (sem foto, ou seja, mandada do
  computador). Eu tinha dito que era só da cópia — errei. Causa: o texto ia do navegador pro WhatsApp do computador
  (pelo link ou pelo compartilhar do Windows), que quebra emojis e quebras de linha. Agora, no computador, o WhatsApp
  do card e o "Compartilhar anúncio" copiam a mensagem e avisam pra colar; no celular segue com a foto.
- "Pelo computador não está vindo a imagem, pelo celular sim." Fiz uma janela de copiar foto e texto em dois passos; ele
  recusou ("precisa ir tudo junto de uma vez"). No meio: "se o veículo estiver aprovado pelo gestor, o link tem que ser
  enviado pelo negociador também". Ficou: carro no ar vai com o link (todo mundo); no computador, um clique abre o
  WhatsApp Web com a mensagem e a foto vem na prévia do link; aguardando, no computador vai só o texto.
- "No login preciso de um esqueceu a senha": 3 versões em cima do login de verdade (A página com link, B código no e-mail
  como no cadastro, C janela por cima do login); ele escolheu a B. Feito: link no login → e-mail → código → senha nova →
  já entra; sem entregar quem tem conta; a troca derruba as outras sessões. Testado na prévia com o dono de teste.
- No meio, vendo a prévia: "não estamos mais em modo desenvolvimento, pode remover esse negócio" — saiu o quadro
  "Modo desenvolvimento / Mostrar código" dos passos de código (só aparecia fora de produção). Testes: 320.
- "Negociador e gestor já podem estar em várias lojas?" Gestor sim; negociador não (regra de 11/12). Ele: "negociador tem
  que também". Liberado: o convite de quem já é da equipe de outra unidade aceita negociador ou gestor, e virar negociador
  não exige estar numa unidade só. O menu de trocar de loja já servia. Conferido na prévia com uma segunda loja de
  teste. Testes: 320.
- Mensagem do WhatsApp: "queria que a cidade fosse embaixo do nome da loja". O 📍 cidade/UF subiu pra linha logo
  depois do nome da loja, antes do carro. Vale pro card, pro Compartilhar anúncio e pro Tenho interesse (mesma mensagem).
- "Negociador tá conseguindo ver a aba Visitas, não pode": saiu do menu dele e o "Ver visitas" de Meus veículos também;
  quem digitar o endereço volta pro início e a API recusa (NOT_ALLOWED). Em Meus veículos ele continua vendo os
  números de visualizações dos carros dele. Visitas fica só pro dono e o gestor.
- "Em visitas, se for morno, já deve passar o contato": o número agora vem pros quentes e mornos (antes só de quem tinha
  clicado no WhatsApp); o frio fica sem. A política de privacidade já diz que o contato do interessado vai pra loja.
  Conferido na prévia com 3 interessados de teste (quente, morno e frio) e com o negociador. Testes: 323.
- "Hoje pra criar uma loja é necessário nome e CPF da pessoa?" Sim. "Não quero que seja obrigatório e quero remover dos
  steps": o cadastro da loja ficou CNPJ → Revisão → WhatsApp → Senha. A conta nasce com o nome da loja (dá pra trocar em
  Minha conta) e sem CPF (Minha conta mostra "Ainda não tem"). O CPF da pessoa não era usado em mais nada. Na prévia o
  convite mostrou os 4 passos e o envio passou sem nome e CPF (parou no CNPJ de teste, que não é automotivo); a criação
  da conta com o nome da loja está nos testes. Testes: 327.

## 14/12/2026 (tarde) — textos da landing

- O Matheus mandou prints da landing no celular com as trocas: números "7 estados atendidos" e "30+ cidades no Brasil"
  (eram 27 e 5.571, do desenho); o cartão "Loja verificada / CNPJ conferido." virou "Lojas certificadas / Apenas lojas
  da rede." (ele escreveu "Loja verificada -> Apenas lojas da rede (Lojas certificadas)"); sai o selo "CNPJ verificado"
  do passo 01; "Do radar da Flashcar à sua loja, abaixo da FIPE." e "Ache no radar da Flashcar".
- Com o título maior, o "02" encostava no carro (celular) e ficava mais alto que o 03 e o 04 (computador). No computador
  os três cartões ganharam uma linha de altura e guardam lugar pra título de 2 linhas: números e títulos alinhados, carros
  no mesmo lugar. No celular só o cartão 02 cresceu uma linha.
- O "100% lojas verificadas" da faixa de números não estava no pedido e ficou igual.

## 14/12/2026 (tarde) — Minha conta do dono sem nome e CPF

- O Matheus mandou o print da Minha conta de uma loja: "aqui nome e cpf não precisa também ok? apenas para a loja".
  Na conta do dono (loja aberta como lojista) saíram as linhas Nome e CPF; ficam WhatsApp, e-mail, senha e os aparelhos.
  Comprador, gestor e negociador continuam vendo Nome e CPF. Os dados antigos continuam no banco, só não aparecem.
- Conferido na prévia com o dono de teste (sem as duas linhas) e o negociador de teste (com as duas).

## 14/12/2026 (fim da tarde) — Favoritos, negociador sem link e Visitas por negociador

- "Validar favorito, ainda não funciona": o coração (Radar, página da loja, página do carro) só avisava "Favoritos abre
  em breve". Agora salva e tira na hora; a lista sai de `GET /catalog/favoritos`. Sem migração: o favorito usa o
  `Lead.favorited` que já existia (e já contava pontos pra loja) e o contador `Listing.favorites`. A tela de Favoritos é
  nova, então foram 3 versões pra ele escolher (1 Vitrine, 2 Comparar, 3 Resumo), conferidas no computador e no
  celular com um comprador de teste.
- "Quando o carro está no ar e o negociador extrai o descritivo, está gerando link junto; perfil do negociador não gera
  link em momento algum": o WhatsApp do card e o "Compartilhar anúncio" não põem mais o link quando quem manda é o
  negociador (de manhã a regra era ele mandar o link também). Dono e gestor continuam com o link no carro no ar.
- "No filtro de visitas, em vez de filtrar por carro, seria melhor por negociador": as pílulas das Visitas agora são
  "Todos" + uma por quem cadastrou os carros (com as iniciais e quantos interessados). Cada cartão continua mostrando o
  carro. Testes: 337.
- Na mesma noite: "na fachada da loja lá atrás precisamos deixar meio igual a fachada da loja da Flash Car" (com
  fotos da loja de verdade). A faixa cinza do prédio atrás do rapaz virou vermelha com a placa FLA$HCAR .store, nas
  fotos do computador e do celular. Primeiro a placa ficou na ponta direita da foto, que no site nunca aparece (só
  "FLA$" em 1280×720); foi pro meio do trecho que aparece. Conferido em 1280×720, 1440×900 e no celular.
- Favoritos: das 3 versões ele escolheu a "1 Vitrine" (o card do Radar em grade); as outras duas (Comparar e Resumo)
  saíram do código.
- Fachada, depois de publicada: "no web não ficou bom a fachada lá na landing, ficou péssimo". A faixa pintada de
  vermelho virou uma listra fina com a logo pequena, com cara de colada. Refeita como a loja de verdade: placa
  vermelha alta EM CIMA da faixa cinza (que ficou como a marquise), logo grande com volume, mesma maciez da foto.
  Mesma coisa na foto do celular. Conferida em 1280×720, 1440×900, 1920×1080 e no celular.

## 15/12/2026 — preço do cliente na mensagem do negociador, centavos e o site que se atualiza sozinho

- "Na transferência do negociador não aparece o preço Por, que é o preço do cliente": a mensagem só sabia usar o preço
  de venda, que o negociador não vê. Agora o "Por" dele é o preço do cliente (o que ele cadastrou), com o desconto
  sobre a FIPE. Dono e gestor continuam com o preço de venda. Se o negociador enviar pra um comprador, vai o preço do
  cliente (avisado ao Matheus).
- "Precisa também no preço incluir o ,00 em todos ali no compartilhamento": FIPE e Por com os centavos, na mensagem e no
  título da prévia do link.
- Print do WhatsApp com a cidade embaixo do carro (ordem antiga): o código no ar já estava certo; o celular tinha o site
  aberto desde antes da publicação. O painel agora pergunta a versão quando a pessoa volta pra ele e se atualiza.
- Conferido na prévia: negociador (carro no ar e aguardando, sem link), dono (com link), título do link e a atualização
  (recarrega com versão nova; não recarrega com janela aberta nem duas vezes pra mesma versão).

## 15/12/2026 — escolher foto no Android

- "A seleção de foto no android não está funcionando… ao cadastrar veículo". Reproduzido no emulador (Android 14): o
  campo só aceitava JPEG, PNG e WebP, e a galeria do Android escondia as fotos em HEIC. Com 5 fotos no aparelho, só 2
  apareciam. Se uma HEIC passasse, o navegador não abria e nada acontecia na tela.
- Agora aceita qualquer imagem, converte a HEIC no próprio celular e avisa quando uma foto não abre. A foto também é
  reduzida antes do corte (menos memória em celular simples).
- Um conversor de terceiros foi descartado; a leitura do HEIC é nossa (`lib/heic.ts`), com o decodificador do aparelho.
- Conferido no Chrome 159 do Android 14: HEIC pequena, HEIC de 4032×3024, HEIC deitada e JPEG de 50 megapixels, até
  salvar. No motor do Safari: JPEG, HEIC, HEIC deitada e um arquivo que não é foto (mostra o aviso).
- Achado no caminho: em Chrome antigo, se a pessoa negou o acesso às fotos, a galeria abre vazia. Resolve liberando nas
  permissões do Chrome ou atualizando o Chrome.

## 15/12/2026 — o sistema dentro de flashcar.store/vendas (preparado)

- "Precisamos trocar o domínio, vamos usar https://flashcar.store/vendas". Sugeri vendas.flashcar.store (mais simples);
  ele quis a pasta na barra, e que o flashcar.store atual não mude em nada.
- Preparado: o site inteiro em `/vendas`, o endereço antigo levando pra dentro, a logo do e-mail do código pelo
  `WEB_BASE_URL` e a pasta que encaminha na Hostinger. Testado com um simulador da hospedagem (landing, login, troca de
  telas, link do carro); o PHP ainda não rodou na Hostinger. Falta o acesso a ela.

## 15/12/2026 — revisão geral antes da troca de endereço

- "Antes disso, faça uma auditoria, vamos vasculhar pontas soltas, bugs, possíveis falhas, questões de segurança". Quatro
  revisões em separado (entrada e contas; carros e dados; telas; endereço e sessão), cada achado conferido na prática
  antes de mexer. O relatório ficou fora do repositório.
- No meio, print da página do carro no celular: "ali no ano altera pra mim… fazer aparecer 23/23", e depois "eles não
  querem o ano como 23/23, tem que aparecer apenas 1, 2023 ali mesmo". Ficou um ano só, em todas as telas e na mensagem.
  "Tem várias coisas quebrando": todas as telas medidas em 306 px e as principais em 360 e 390 (a do carro também em
  320 e 382), nada mais vaza.
- O que muda pra quem usa: o WhatsApp da loja abre a conversa mesmo com o número guardado sem o 55; a busca acha "hyundai
  creta" e "citroen"; cair a internet não desloga; quem tem duas lojas não publica na loja errada com duas abas; o
  cadastro do carro guarda o rascunho por loja, volta um passo no "voltar" do celular e avisa antes de perder as fotos;
  Publicar duas vezes seguidas cria um carro só; carro que saiu do ar avisa no link.
- Os e-mails de código e de convite da equipe ainda saíam com o nome antigo: agora os três têm a cara da Flashcar. O nome
  antigo saiu também de Sobre, Contato, Termos e Privacidade.
- A página inicial passou a vir pronta do servidor (antes o Google não lia nada dela).
- A checagem automática do GitHub, que falhava em todo envio, voltou a funcionar.
- O roteiro da troca de endereço mudou de ordem (a liberação na API vem antes de publicar).

## 15/12/2026 — flashcar.store/vendas no ar, um login só e a cidade no painel

- "flashcar.store/vendas já temos acesso à Hostinger, vamos migrar?". Feito no mesmo dia: liberação do endereço na API,
  publicação, pasta `public_html/vendas` criada na Hostinger e os links dos e-mails no endereço novo. O site da marca
  ficou igual (5 páginas comparadas antes e depois). O `www.radarauto.app` continua abrindo.
- "Quero um login apenas para admin e outros tipos de usuário, não quero mais ter o /admin": a tela separada saiu; o
  administrador entra pelo mesmo login e cai no Painel.
- "Nessa parte, ao invés de aparecer nome da loja, será melhor aparecer a cidade, aí sabemos localizar melhor" (foto do
  painel, com duas "FLASH CAR STORE"): "Lojas com mais carros" mostra a cidade.
- "Preciso do esqueceu senha pro admin": a troca de senha por código no e-mail passou a valer pro administrador.
- Print da tela de contato: "além de usar ícones e identidade antiga, está tendo os dados da RadarAuto". A tela foi
  refeita na identidade (WhatsApp em destaque, Instagram e e-mail ao lado) com os dados que ele passou; saíram o
  subtítulo, o horário de atendimento e a divisão entre suporte e parcerias. O rodapé da página inicial, que levava
  WhatsApp e Instagram pra tela de contato até ter os endereços, agora abre os dois direto. A fonte de ícones antiga
  saiu do projeto (200 KB a menos de estilo em toda página).

## 15/12/2026 — O admin troca o e-mail e exclui uma loja

- Print da tela Unidades: "eu como admin quero poder alterar o e-mail de cada loja cadastrada ali". Em seguida: "melhor
  ainda, quero ter a opção de poder excluir a franquia/loja". Entraram as duas, no "⋯" de cada loja.
- "Também quero que remova o nome ali do dono da loja": a linha mostra só o e-mail.
- A regra de quem sai de uma unidade (que só a Equipe usava) virou um arquivo só, usado também na exclusão da loja.
- O comprovante do "Esqueceu a senha?" deixa de valer também quando o e-mail da conta muda no meio do caminho.

## 17/12/2026 — A Vercel desligou o site; virou Pro

- "Não consigo acessar o site": site, API e `www.radarauto.app` respondiam 402 `DEPLOYMENT_DISABLED` ("Payment
  required"). A Vercel desliga tudo quando o plano grátis (Hobby) passa do limite de uso do mês. O código não tinha
  mudado desde 15/12; banco e fotos (Supabase) não foram afetados.
- O Matheus subiu o time `radarauto` pro Pro e tudo voltou na hora, na mesma versão (`1d767af`), sem publicar de novo.

## 17/12/2026 — O radarauto.app não abre mais o sistema

- Pedido do Matheus: "encerrar o radarauto.app e manter apenas o flashcar.store/vendas"; em seguida, "apenas não quero
  acessar o site por radarauto.app/vendas" e "os e-mails também precisam mudar".
- Qualquer endereço do `radarauto.app`, com ou sem www, leva pro mesmo caminho em `flashcar.store/vendas`. A API
  continua em `api.radarauto.app`.
- "Mas ainda consigo acessar por radarauto.app": a aba aberta antes da troca não se atualizava, porque a pergunta da
  versão também era desviada pro flashcar.store e o navegador barrava. `/vendas/versao` saiu do desvio.
- "Ainda acesso o site por https://radarauto.app/": o desvio virou aviso. Qualquer página do radarauto.app mostra só
  "Este endereço foi desativado."; links antigos não levam mais ao sistema.
- Os e-mails do sistema (código, convites, senha nova) passam a sair de `nao-responda@flashcar.store`: domínio
  `flashcar.store` no Resend e três registros novos no DNS dele, sem mexer nos e-mails da loja.
