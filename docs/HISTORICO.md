# Histórico do RadarAuto

O que mudou, quando e quem pediu. O que vale hoje fica no `CLAUDE.md` e no `docs/ARCHITECTURE.md`.

## 08/12/2026 — o site público vira Flashcar

- Pedido do Matheus: trocar a landing, o login e o cadastro pelo visual da Flashcar desenhado no canvas.
- Landing nova em `features/flashcar`; login e cadastro na moldura da Flashcar, com a mesma lógica de antes.
- O depoimento do desenho era inventado e saiu antes de ir pro ar; o "CNPJ [preencher]" do rodapé também.
- Créditos das fotos do Wikimedia Commons em `/creditos`.

## 09/12/2026 — Cobrança desligada: tudo liberado

- O Matheus decidiu: "por enquanto ninguém vai precisar pagar, vai ser liberado".
- Em vez de apagar o paywall, entrou uma chave só no backend (`common/paywall.ts`, `PAYWALL.ligado = false`): o catálogo, a página do carro e as Visualizações tratam todo mundo como Premium. Pra voltar a cobrar é só ligar a chave.
- Os testes da trava continuam (ligam a chave) e ganharam os do "liberado". As telas de trancado ficaram no código, mas não aparecem mais.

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
