/**
 * contato-flashcar — os canais de contato da Flashcar, num lugar só.
 *
 * Contexto: página /contato e rodapé da página inicial. Informados pelo Matheus em 15/12/2026.
 * Regras importantes: mudou um canal, muda só aqui. O WhatsApp vai sem o 55 (linkDaConversa põe).
 */
export const CONTATO_FLASHCAR = {
  email: "franquia@flashcar.store",
  whatsapp: "47992514580",
  instagram: { url: "https://www.instagram.com/flashcarstore", perfil: "@flashcarstore" },
} as const;
