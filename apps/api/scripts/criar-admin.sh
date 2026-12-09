#!/usr/bin/env bash
# Cria (ou promove) uma conta de admin da Flashcar sem a senha passar por ninguém.
#
# Uso (na raiz do repositório):
#   bash apps/api/scripts/criar-admin.sh franquia@flashcar.store "Franquia Flashcar"
#
# 1. Pede a senha duas vezes, escondida, de qualquer tamanho (só não pode ficar vazia; o login
#    aceita até 128). Ela não vai pro histórico,
#    nem pra arquivo, nem pra lista de processos: só o hash sai daqui.
# 2. Gera o hash argon2id do mesmo jeito que a API (auth.service.ts → hashPassword).
# 3. Copia pra área de transferência o SQL que cria a conta. Se o e-mail já existir, a conta
#    vira admin e fica com a senha nova. Colar no SQL Editor do Supabase (projeto
#    radarautoapp-project) e clicar Run.
# Depois é só entrar em https://www.radarauto.app/admin/login.
set -euo pipefail

API_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SQL_EDITOR="https://supabase.com/dashboard/project/voujuheykavxprpaqxyn/sql/new"

if [[ $# -lt 1 ]]; then
  echo "Uso: bash apps/api/scripts/criar-admin.sh <e-mail> [\"Nome\"]" >&2
  exit 1
fi

EMAIL="$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]')"
NOME="${2:-Admin Flashcar}"

if [[ ! "$EMAIL" =~ ^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$ ]]; then
  echo "E-mail inválido: $EMAIL" >&2
  exit 1
fi
if [[ -z "${NOME// /}" || ${#NOME} -gt 120 ]]; then
  echo "Nome vazio ou longo demais." >&2
  exit 1
fi

echo "Conta de admin: $EMAIL ($NOME)"
IFS= read -rsp "Senha da conta (não aparece): " SENHA
echo
IFS= read -rsp "Repita a senha: " SENHA2
echo

if [[ "$SENHA" != "$SENHA2" ]]; then
  unset SENHA SENHA2
  echo "As duas senhas não batem. Nada foi feito." >&2
  exit 1
fi
unset SENHA2
if [[ -z "$SENHA" ]]; then
  echo "Senha vazia. Nada foi feito." >&2
  exit 1
fi
if [[ ${#SENHA} -gt 128 ]]; then
  unset SENHA
  echo "Senha longa demais: o login aceita até 128 caracteres. Nada foi feito." >&2
  exit 1
fi

# A senha entra no node pela entrada padrão (printf é do próprio bash, não vira processo).
HASH="$(printf '%s' "$SENHA" | (cd "$API_DIR" && node -e '
const argon2 = require("argon2");
let s = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (s += c));
process.stdin.on("end", async () => {
  process.stdout.write(await argon2.hash(s, { type: argon2.argon2id }));
});
'))"
unset SENHA

if [[ ! "$HASH" =~ ^\$argon2id\$v=19\$m=[0-9]+,t=[0-9]+,p=[0-9]+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$ ]]; then
  echo "Não consegui gerar o hash da senha. Nada foi feito." >&2
  exit 1
fi

NOME_SQL="${NOME//\'/\'\'}"

cat <<SQL | pbcopy
-- Flashcar: conta de admin (apps/api/scripts/criar-admin.sh)
insert into "User" (id, email, name, role, "passwordHash", status, active, "updatedAt")
values (gen_random_uuid()::text, '$EMAIL', '$NOME_SQL', 'admin', '$HASH', 'ACTIVE', true, now())
on conflict (email) do update set
  role = 'admin',
  "passwordHash" = excluded."passwordHash",
  status = 'ACTIVE',
  active = true,
  "deletedAt" = null,
  "updatedAt" = now();

select email, name, role, status, active from "User" where email = '$EMAIL';
SQL
unset HASH

echo
echo "Pronto: o SQL está copiado."
echo "1. Abra $SQL_EDITOR"
echo "2. Cole (cmd+V) e clique Run. Deve aparecer uma linha com role = admin."
echo "3. Entre em https://www.radarauto.app/admin/login com $EMAIL e a senha que você digitou."
