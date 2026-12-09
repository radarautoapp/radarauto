#!/usr/bin/env bash
# configurar-producao.sh
#
# Propósito: prepara a produção da API (banco no Supabase + variáveis da Vercel) sem mostrar nenhuma
#   senha na tela e sem gravar senha em arquivo.
# O que faz, em ordem:
#   1. pede a senha do banco do Supabase (não aparece enquanto você digita ou cola) e confere se entra;
#   2. aplica no banco as mudanças que faltam (prisma migrate deploy) e confere se ficou igual ao código;
#   3. gera duas chaves novas: JWT_SECRET (login) e CRON_SECRET (agenda das tarefas);
#   4. guarda o CRON_SECRET no cofre do Supabase (nome flashcar_cron_secret), que a agenda lê;
#   5. pede a chave secreta do Supabase e a chave do Resend (Enter pula);
#   6. copia as variáveis pra área de transferência: é só colar na Vercel (campo Key, Cmd+V).
# Como rodar:  bash apps/api/scripts/configurar-producao.sh
# Banco: Supabase "radarautoapp-project" (São Paulo, ref voujuheykavxprpaqxyn).
# Rodar de novo troca JWT_SECRET e CRON_SECRET: todo mundo entra de novo e é preciso colar tudo na Vercel outra vez.
set -euo pipefail

REF="voujuheykavxprpaqxyn"
HOST="aws-1-sa-east-1.pooler.supabase.com"
USUARIO="postgres.${REF}"
API_DIR="$(cd "$(dirname "$0")/.." && pwd)"

for programa in psql openssl pbcopy node pnpm; do
  command -v "$programa" >/dev/null || { echo "Falta o programa '$programa' neste Mac."; exit 1; }
done

echo "Flashcar · preparar a produção (Supabase de São Paulo + Vercel)"
echo
printf "Senha do banco do Supabase (não aparece ao digitar): "
read -rs SENHA
echo
[ -n "$SENHA" ] || { echo "Sem senha, nada feito."; exit 1; }

export PGPASSWORD="$SENHA" PGSSLMODE=require
CONEXAO="host=${HOST} port=5432 dbname=postgres user=${USUARIO}"
# O erro do psql traz endereço e usuário, nunca a senha: dá pra mostrar.
if ! ERRO_CONEXAO="$(psql "$CONEXAO" -tAqXc "select 1" 2>&1 >/dev/null)"; then
  case "$ERRO_CONEXAO" in
    *"password authentication failed"*)
      echo "A senha não entrou no banco. Confira (ou troque em Supabase → Project Settings → Database) e rode de novo." ;;
    *)
      echo "Não deu pra conectar no banco:"
      echo "  $ERRO_CONEXAO" ;;
  esac
  exit 1
fi
echo "✓ Senha certa."

SENHA_URL="$(printf '%s' "$SENHA" | node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>process.stdout.write(encodeURIComponent(s)))')"
DATABASE_URL="postgresql://${USUARIO}:${SENHA_URL}@${HOST}:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://${USUARIO}:${SENHA_URL}@${HOST}:5432/postgres"

echo "Atualizando o banco…"
if ! (cd "$API_DIR" && DATABASE_URL="$DIRECT_URL" DIRECT_URL="$DIRECT_URL" pnpm exec prisma migrate deploy); then
  echo "A atualização do banco falhou (veja acima). Nada foi copiado."
  exit 1
fi
set +e
(cd "$API_DIR" && DATABASE_URL="$DIRECT_URL" DIRECT_URL="$DIRECT_URL" pnpm exec prisma migrate diff \
  --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code >/dev/null 2>&1)
DIFERENCA=$?
set -e
if [ "$DIFERENCA" -eq 0 ]; then
  echo "✓ Banco em dia com o código."
else
  echo "⚠ O banco ficou diferente do código (ou não deu pra comparar). Avise o Claude antes de subir."
fi

JWT_SECRET="$(openssl rand -hex 32)"
CRON_SECRET="$(openssl rand -hex 32)"

# A chave vai pela entrada do psql (não aparece na lista de processos); a saída é descartada pra não ecoar.
if ! psql "$CONEXAO" -v ON_ERROR_STOP=1 -qX >/dev/null 2>&1 <<SQL
select vault.update_secret(id, '${CRON_SECRET}') from vault.secrets where name = 'flashcar_cron_secret';
select vault.create_secret('${CRON_SECRET}', 'flashcar_cron_secret')
  where not exists (select 1 from vault.secrets where name = 'flashcar_cron_secret');
SQL
then
  echo "Não deu pra guardar a chave da agenda no cofre do Supabase. Nada foi copiado."
  exit 1
fi
echo "✓ Chave da agenda guardada no cofre do Supabase."

echo
printf "Chave secreta do Supabase (Project Settings → API Keys → Secret key). Enter pula: "
read -rs SUPABASE_SECRET_KEY
echo
printf "Chave do Resend da Flashcar (começa com re_). Enter pula: "
read -rs RESEND_API_KEY
echo

BLOCO="DATABASE_URL=${DATABASE_URL}
DIRECT_URL=${DIRECT_URL}
JWT_SECRET=${JWT_SECRET}
CRON_SECRET=${CRON_SECRET}"
TOTAL=4
FALTOU=""
if [ -n "$SUPABASE_SECRET_KEY" ]; then
  BLOCO="${BLOCO}
SUPABASE_SECRET_KEY=${SUPABASE_SECRET_KEY}"
  TOTAL=$((TOTAL + 1))
else
  FALTOU="${FALTOU} SUPABASE_SECRET_KEY"
fi
if [ -n "$RESEND_API_KEY" ]; then
  BLOCO="${BLOCO}
RESEND_API_KEY=${RESEND_API_KEY}"
  TOTAL=$((TOTAL + 1))
else
  FALTOU="${FALTOU} RESEND_API_KEY"
fi
printf '%s\n' "$BLOCO" | pbcopy
unset SENHA PGPASSWORD SENHA_URL DATABASE_URL DIRECT_URL JWT_SECRET CRON_SECRET SUPABASE_SECRET_KEY RESEND_API_KEY BLOCO

echo
echo "✓ Pronto: ${TOTAL} variáveis copiadas."
echo "  Na Vercel: projeto radarauto-api → Settings → Environment Variables → Add Environment Variable."
echo "  Clique no campo Key e cole (Cmd+V). Deixe Secret e Production e clique Save."
if [ -n "$FALTOU" ]; then
  echo "  Ficou de fora:${FALTOU}. Quando tiver, ponha só ela na Vercel (Add Environment Variable)."
fi
echo "  Depois de colar, copie qualquer outra coisa pra limpar a área de transferência."
