/**
 * whatsapp — link que abre a conversa com um número no WhatsApp.
 *
 * Regras importantes: endereço api.whatsapp.com/send, nunca wa.me (o redirecionamento do wa.me troca
 *   todo emoji por losango com "?" — conferido em 09/12/2026). Número brasileiro sem o 55 (DDD + número,
 *   10 ou 11 dígitos) ganha o 55 na frente; o resto vai só com os dígitos.
 */

/** Só os dígitos, com o 55 na frente quando vier só DDD + número. */
export function numeroDoWhatsApp(telefone: string): string {
  const digitos = telefone.replace(/\D/g, "");
  return digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos;
}

/** Abre a conversa com o número (no celular, o aplicativo; no computador, o WhatsApp Web ou o do Mac). */
export function linkDaConversa(telefone: string, texto?: string): string {
  const base = `https://api.whatsapp.com/send?phone=${numeroDoWhatsApp(telefone)}`;
  return texto ? `${base}&text=${encodeURIComponent(texto)}` : base;
}

/** "(47) 99999-0003": o número pra ler na tela (tira o 55 do Brasil, se vier com ele). */
export function telefoneParaLer(telefone: string): string {
  let digitos = telefone.replace(/\D/g, "");
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) {
    digitos = digitos.slice(2);
  }
  if (digitos.length === 11) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
  }
  if (digitos.length === 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return telefone;
}
