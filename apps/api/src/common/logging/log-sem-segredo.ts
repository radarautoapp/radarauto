/**
 * log-sem-segredo — o que nunca pode aparecer no registro (log) da API.
 *
 * Propósito: o pino-http grava cabeçalhos, URL e parâmetros de cada pedido, e o registro da Vercel fica guardado.
 *   Aqui ficam a lista de campos escondidos (`CAMPOS_ESCONDIDOS_NO_LOG`) e o serializer de pedido que corta o
 *   segredo que viaja dentro do caminho (`pedidoSemSegredo`).
 * Contexto: usado pelo LoggerModule em app.module.ts. Testado em log-sem-segredo.spec.ts.
 * Regras importantes:
 *   - `x-cron-secret` é a chave das tarefas automáticas (TarefasController), chamada pelo Supabase a cada 10 min.
 *   - O token do convite de funcionário vai no caminho (/employees/invite/:token e /:token/accept): quem lê o log
 *     ativaria a conta pendente. Ele sai da URL e dos parâmetros.
 *   - O token do convite de lojista também vai no caminho (/convites-loja/:token): quem lê o log
 *     cadastraria uma loja no lugar do convidado. Sai da URL e dos parâmetros do mesmo jeito.
 *   - Dado pessoal (e-mail, CPF, telefone) também fica de fora (Regra 29).
 */

const ESCONDIDO = "[REDACTED]";

export const CAMPOS_ESCONDIDOS_NO_LOG = [
  "req.headers.authorization",
  "req.headers.cookie",
  'req.headers["x-cron-secret"]',
  "req.params.token",
  "req.body.password",
  "req.body.passwordConfirm",
  "req.body.cpf",
  "req.body.email",
  "req.body.phone",
  "req.body.code",
  "req.body.verificationToken",
  "*.password",
  "*.passwordHash",
  "*.cpf",
  "*.code",
];

export const CENSURA_DO_LOG = ESCONDIDO;

/** Caminhos que levam um segredo num pedaço da URL: o pedaço vira [REDACTED]. */
const CAMINHOS_COM_SEGREDO: RegExp[] = [
  /(\/employees\/invite\/)[^/?#]+/g,
  // convite de lojista (o link do e-mail)
  /(\/convites-loja\/)[^/?#]+/g,
];

export function limparUrlDoLog(url: string | undefined): string | undefined {
  if (!url) return url;
  return CAMINHOS_COM_SEGREDO.reduce(
    (atual, padrao) => atual.replace(padrao, `$1${ESCONDIDO}`),
    url,
  );
}

/**
 * Serializer de pedido do pino-http. Recebe o pedido já serializado pelo pino-std-serializers (os campos são
 * graváveis) e troca só a URL; os parâmetros com segredo saem pelo `redact`.
 */
export function pedidoSemSegredo<T extends { url?: string }>(pedido: T): T {
  pedido.url = limparUrlDoLog(pedido.url);
  return pedido;
}
