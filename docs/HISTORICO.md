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
