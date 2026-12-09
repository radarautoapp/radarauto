#!/usr/bin/env bash
# trocar-chave-das-tarefas.sh
#
# Propósito: troca a chave das tarefas automáticas (CRON_SECRET) sem precisar da senha do banco e sem mostrar a
#   chave na tela. A mesma chave precisa estar nos dois lados: no cofre do Supabase (nome flashcar_cron_secret, lido
#   pela agenda pg_cron) e na variável CRON_SECRET da Vercel (conferida pela API em /api/v1/interno/tarefas/*).
# Quando usar: se a chave vazar (em 09/12/2026 ela apareceu no log da Vercel antes do conserto do log).
# Como rodar:  bash apps/api/scripts/trocar-chave-das-tarefas.sh
# Passos:
#   1. gera a chave nova e copia um comando SQL → colar no SQL Editor do Supabase e clicar Run;
#   2. Enter no terminal → copia CRON_SECRET=... → na Vercel, apagar a CRON_SECRET antiga e colar no campo Key;
#   3. a chave nova vale na Vercel a partir da próxima publicação da API (entre o passo 1 e a publicação, a agenda
#      leva "chave inválida" e só pula a tarefa).
set -euo pipefail

for programa in openssl pbcopy; do
  command -v "$programa" >/dev/null || { echo "Falta o programa '$programa' neste Mac."; exit 1; }
done

CHAVE="$(openssl rand -hex 32)"

echo "Flashcar · trocar a chave das tarefas automáticas"
echo
printf "select vault.update_secret(id, '%s') from vault.secrets where name = 'flashcar_cron_secret';\n" "$CHAVE" | pbcopy
echo "1) Copiei um comando pro Supabase."
echo "   Abra o SQL Editor do projeto radarautoapp-project, clique no editor, cole (Cmd+V) e clique em Run."
echo "   O resultado mostra 1 linha (vazia mesmo). Não salve a consulta."
read -r -p "   Feito? Aperte Enter… " _

printf "CRON_SECRET=%s\n" "$CHAVE" | pbcopy
unset CHAVE
echo
echo "2) Agora copiei a chave pra Vercel."
echo "   Projeto radarauto-api → Settings → Environment Variables:"
echo "   apague a CRON_SECRET antiga, clique em Add Environment Variable, clique no campo Key e cole (Cmd+V)."
echo "   Marque Secret e Production e clique em Save."
echo
echo "3) A chave nova passa a valer na Vercel na próxima publicação da API."
echo "   Depois de colar, copie qualquer outra coisa pra limpar a área de transferência."
