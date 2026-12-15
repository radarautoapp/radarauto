/**
 * escaparHtml — texto que entra em HTML de e-mail (conteúdo e atributos entre aspas duplas).
 *
 * Por quê: nome de pessoa e de loja são escritos por quem usa o sistema. Sem isto, um nome com <a href=…>
 * virava link dentro do e-mail que sai do nosso remetente (auditoria de 15/12/2026).
 */
export function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
