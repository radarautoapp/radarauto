/**
 * IconeWhatsApp — o ícone do WhatsApp (balão com o telefone), na cor do texto (currentColor).
 *
 * Contexto: botão de chamar a loja na página do carro (CartaoFechar), o de mandar o anúncio no card do
 *   vendedor (CardVendedor) e o de chamar o interessado (CartaoInteressado). Extraído na 3ª vez (Regra
 *   de três, 10/12/2026). Decorativo: quem usa põe o rótulo no botão/link.
 */
export function IconeWhatsApp({ tamanho = 22 }: { tamanho?: number }): JSX.Element {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7c-1.5 0-2.9-.4-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.7 2.6 4.1 3.6 1.5.7 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.2-.2-.2-.5-.3z"
      />
    </svg>
  );
}
