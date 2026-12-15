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
 *   - IP e localização de quem pediu (a Vercel manda IP, cidade, CEP e coordenadas em todo pedido) e as
 *     credenciais que a Vercel põe em cada chamada (token OIDC do projeto, assinatura do proxy) saem dos
 *     cabeçalhos (`CABECALHOS_FORA_DO_LOG`, 09/12/2026). O resto continua (user-agent, x-vercel-id…).
 */

const ESCONDIDO = "[REDACTED]";

export const CAMPOS_ESCONDIDOS_NO_LOG = [
  "req.headers.authorization",
  "req.headers.cookie",
  'req.headers["x-cron-secret"]',
  "req.params.token",
  // a busca do admin e do Radar vai na URL: pode ser nome, e-mail ou CNPJ
  "req.query.q",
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
  // o texto da busca (nome, e-mail, CNPJ)
  /([?&]q=)[^&#]+/g,
];

/** "ana.silva@loja.com" → "an…@loja.com": dá pra achar o envio no registro sem guardar o e-mail da pessoa. */
export function emailSemDono(email: string): string {
  const [conta = "", dominio = ""] = email.split("@");
  return `${conta.slice(0, 2)}…@${dominio}`;
}

export function limparUrlDoLog(url: string | undefined): string | undefined {
  if (!url) return url;
  return CAMINHOS_COM_SEGREDO.reduce(
    (atual, padrao) => atual.replace(padrao, `$1${ESCONDIDO}`),
    url,
  );
}

/** Cabeçalhos que não entram no registro: IP/localização de quem pediu (dado pessoal) e credenciais da Vercel. */
const CABECALHOS_FORA_DO_LOG: RegExp[] = [
  /^x-real-ip$/,
  /^x-forwarded-for$/,
  /^forwarded$/,
  /^x-vercel-forwarded-for$/,
  /^x-vercel-proxied-for$/,
  /^x-vercel-ip-/,
  /^x-vercel-oidc-token$/,
  /^x-vercel-proxy-signature/,
  /^x-vercel-ja4-digest$/,
];

/**
 * Serializer de pedido do pino-http. Recebe o pedido já serializado pelo pino-std-serializers (os campos são
 * graváveis) e troca a URL e os cabeçalhos; os parâmetros com segredo saem pelo `redact`.
 * Os cabeçalhos viram uma CÓPIA filtrada: o objeto original é o do pedido de verdade (o Express ainda usa o
 * X-Forwarded-For pro limite de tentativas por IP).
 */
export function pedidoSemSegredo<T extends { url?: string; headers?: Record<string, unknown> }>(
  pedido: T,
): T {
  pedido.url = limparUrlDoLog(pedido.url);
  if (pedido.headers) {
    pedido.headers = Object.fromEntries(
      Object.entries(pedido.headers).filter(
        ([nome]) => !CABECALHOS_FORA_DO_LOG.some((padrao) => padrao.test(nome)),
      ),
    ) as T["headers"];
  }
  return pedido;
}
