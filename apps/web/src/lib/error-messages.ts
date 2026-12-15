/**
 * lib/error-messages.ts
 *
 * Catálogo central de mensagens amigáveis em PT-BR.
 * Mapeia error codes (vindos do backend ou gerados no client) pra strings legíveis.
 *
 * Convenção:
 *  - Códigos vêm do backend no formato SCREAMING_SNAKE_CASE
 *  - Códigos client-only (NETWORK_ERROR, TIMEOUT, CANCELLED) cobrem casos que não chegam à API
 *  - Mensagens curtas, acionáveis e em segunda pessoa
 *
 * Pra adicionar um novo code:
 *  1. Use o mesmo nome do code que o backend retorna
 *  2. Adicione a mensagem aqui
 *  3. Consumidores nem precisam ser tocados
 */

import { ApiClientError } from "./api";

export const MESSAGES: Record<string, string> = {
  // ===== Auth =====
  INVALID_CREDENTIALS: "E-mail ou senha incorretos.",
  INVALID_CURRENT_PASSWORD: "A senha atual está incorreta.",
  UNAUTHORIZED: "Faça login novamente.",
  SESSION_INVALID: "Sessão expirada. Faça login novamente.",
  USER_DISABLED: "Esta conta está desativada. Fale com o suporte.",

  // ===== Cadastro =====
  EMAIL_ALREADY_EXISTS: "Este e-mail já está cadastrado.",
  CPF_ALREADY_EXISTS: "Este CPF já está cadastrado.",
  CNPJ_ALREADY_EXISTS: "Este CNPJ já está cadastrado em outra loja.",
  INVALID_CPF: "CPF inválido. Confira os dígitos.",
  INVALID_CNPJ: "CNPJ inválido. Confira os dígitos.",
  CNPJ_LOOKUP_FAILED: "Não conseguimos consultar este CNPJ agora. Tente novamente em instantes.",
  CNPJ_NOT_FOUND: "CNPJ não encontrado na Receita Federal.",
  CNPJ_INACTIVE: "Este CNPJ está com situação cadastral irregular.",
  CNPJ_NOT_AUTOMOTIVE:
    "Este CNPJ não pertence ao ramo automotivo. A Flashcar é exclusiva para lojas e revendas de veículos.",
  WEAK_PASSWORD: "A senha precisa ter no mínimo 8 caracteres.",

  // ===== Verificação OTP =====
  VERIFICATION_INVALID_CODE: "Código incorreto ou expirado.",
  VERIFICATION_TOO_MANY_ATTEMPTS: "Muitas tentativas incorretas. Peça um novo código.",
  VERIFICATION_COOLDOWN: "Aguarde alguns segundos antes de pedir um novo código.",
  VERIFICATION_DAILY_CAP: "Você já pediu muitos códigos hoje. Tente de novo amanhã.",
  VERIFICATION_TOKEN_INVALID: "Verificação expirada. Reinicie o processo.",
  VERIFICATION_NOT_FOUND: "Código não encontrado. Peça um novo.",

  // ===== Funcionarios / Convites =====
  EMPLOYEE_NOT_FOUND: "Pessoa da equipe não encontrada.",
  EMPLOYEE_ALREADY_ACTIVE: "Essa pessoa já ativou a conta.",
  ONLY_OWNER_MANAGES_MANAGERS: "Só o dono da loja mexe com gestores.",
  INVITE_NOT_FOUND: "Convite inválido ou expirado.",
  INVITE_ALREADY_USED:
    "Este convite já foi usado ou trocado por um mais novo. Procure o último e-mail que recebeu.",
  INVITE_EXPIRED: "Este convite expirou. Peça pra loja enviar um novo.",
  INVALID_NAME: "Nome inválido.",
  INVALID_PASSWORD: "Senha deve ter pelo menos 8 caracteres.",
  EMAIL_SEND_FAILED: "Falha ao enviar email. Tente novamente em instantes.",

  // ===== Convite de lojista (o admin convida; o lojista se cadastra pelo link) =====
  STORE_INVITE_NOT_FOUND: "Esse convite não existe ou foi cancelado.",
  STORE_INVITE_USED: "Esse convite já foi usado. Se a loja já tem conta, é só entrar.",
  STORE_INVITE_EXPIRED: "Esse convite venceu. Peça um novo pra Flashcar.",
  EMAIL_IN_USE: "Esse e-mail já tem conta na Flashcar.",
  ACCOUNT_DISABLED: "Sua conta está inativa. Fale com a Flashcar.",
  REVENDEDOR_NOT_FOUND: "Comprador não encontrado.",
  WEB_BASE_URL_MISSING: "O endereço do site não está configurado na API.",

  // ===== Logo upload =====
  LOGO_NO_FILE: "Nenhum arquivo enviado.",
  LOGO_INVALID_TYPE: "Formato inválido. Use JPEG, PNG ou WebP.",
  LOGO_TOO_LARGE: "Arquivo muito grande. Máximo 5 MB.",
  LOGO_TOO_SMALL: "Imagem muito pequena. Mínimo 200×200 pixels.",
  LOGO_PROCESSING_FAILED: "Não foi possível processar a imagem. Tente outra.",
  STORAGE_UPLOAD_FAILED: "Falha no upload. Tente novamente em instantes.",

  // ===== Loja =====
  STORE_NOT_FOUND: "Loja não encontrada.",
  STORE_ACCESS_DENIED: "Apenas o lojista pode gerenciar a loja.",
  // A unidade da tela não é mais a da sessão (trocada em outra aba, 15/12/2026)
  UNIT_CHANGED:
    "Você abriu outra loja em outra aba. Volte pra loja desta tela pelo menu ou atualize a página.",
  SELLING_NOT_APPROVED: "A loja está inativa. Fale com a Flashcar.",
  PHOTO_NOT_READABLE: "Uma das fotos não abriu. Escolha outra ou tire de novo.",
  PAYLOAD_TOO_LARGE: "O envio ficou grande demais. Tente com menos fotos.",
  // Várias unidades (11/12/2026)
  ALREADY_IN_TEAM: "Essa pessoa já está na equipe desta unidade.",
  UNIT_NOT_FOUND: "Você não está mais nessa unidade.",
  INVITE_NEEDS_LOGIN: "Você já tem conta: entre com ela pra aceitar o convite.",
  INVITE_OTHER_ACCOUNT: "Esse convite é de outro e-mail. Entre com o e-mail do convite.",
  INVITE_OTHER_EMAIL: "Esse convite é de outro e-mail. Entre com o e-mail do convite.",
  NOT_A_STORE_OWNER: "Só dono ou gestor pode abrir outra unidade com a mesma conta.",

  // ===== Genéricos do backend =====
  FORBIDDEN: "Você não tem permissão pra essa ação.",
  NOT_FOUND: "Não encontramos o que você procurava.",
  CONFLICT: "Este recurso já existe ou está em uso.",
  VALIDATION_FAILED: "Verifique os dados informados.",
  RATE_LIMITED: "Muitas tentativas. Aguarde um momento.",
  INTERNAL_ERROR: "Algo deu errado do nosso lado. Tente novamente em instantes.",
  SERVICE_UNAVAILABLE: "Serviço indisponível no momento. Tente em instantes.",
  UNPROCESSABLE_ENTITY: "Não foi possível processar essa requisição.",
  UNKNOWN_ERROR: "Algo deu errado. Tente novamente.",

  // ===== Client-only =====
  NETWORK_ERROR: "Sem conexão. Verifique sua internet.",
  TIMEOUT: "A requisição demorou demais. Tente novamente.",
  CANCELLED: "Operação cancelada.",

  // Fallback final
  UNKNOWN: "Algo deu errado. Tente novamente.",
};

/**
 * Resolve qualquer erro numa mensagem amigável.
 * Precedência: mapa local → mensagem do servidor → fallback.
 */
export function toFriendlyError(err: unknown): string {
  if (err instanceof ApiClientError) {
    return MESSAGES[err.code] ?? err.message ?? MESSAGES.UNKNOWN ?? "Erro inesperado.";
  }
  if (err instanceof TypeError && err.message.includes("fetch")) {
    return MESSAGES.NETWORK_ERROR ?? "Sem conexão.";
  }
  if (err instanceof DOMException && err.name === "AbortError") {
    return MESSAGES.CANCELLED ?? "Operação cancelada.";
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return MESSAGES.UNKNOWN ?? "Erro inesperado.";
}

/**
 * A API respondeu que aquilo não existe (ou não vale) mais? Sem internet, API fora e limite de tentativas não dizem
 * nada sobre o carro ou o convite: nesses casos a tela oferece "Tentar de novo" em vez de "não existe mais".
 */
export function naoExisteMais(err: unknown): boolean {
  return (
    err instanceof ApiClientError && err.status >= 400 && err.status < 500 && err.status !== 429
  );
}

/**
 * Variante que retorna code + message — usar quando precisar
 * ramificar lógica (ex.: detectar 401 pra redirecionar).
 */
export function resolveError(err: unknown): { code: string; message: string } {
  if (err instanceof ApiClientError) {
    return {
      code: err.code,
      message: MESSAGES[err.code] ?? err.message ?? MESSAGES.UNKNOWN ?? "Erro inesperado.",
    };
  }
  if (err instanceof TypeError && err.message.includes("fetch")) {
    return { code: "NETWORK_ERROR", message: MESSAGES.NETWORK_ERROR ?? "Sem conexão." };
  }
  if (err instanceof DOMException && err.name === "AbortError") {
    return { code: "CANCELLED", message: MESSAGES.CANCELLED ?? "Operação cancelada." };
  }
  return { code: "UNKNOWN", message: MESSAGES.UNKNOWN ?? "Erro inesperado." };
}
