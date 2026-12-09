/**
 * linkDoWhatsApp — o lojista manda o anúncio dele direto pro WhatsApp (contatos ou grupos).
 *
 * Propósito: o botão com o ícone do WhatsApp no card do carro no ar (Meus veículos) abre o WhatsApp
 *   já com a mensagem pronta; lá a pessoa escolhe os contatos ou grupos. Sem o menu de compartilhar
 *   do aparelho (pedido de 09/12/2026: "deve mandar diretamente pro WhatsApp").
 * Regras importantes: a mensagem segue o formato da página do carro (sem o "Tenho interesse") e
 *   termina com o link público do anúncio (/v/<id>, que abre a prévia com foto no WhatsApp).
 *   O endereço é api.whatsapp.com/send, nunca wa.me: o wa.me redireciona e troca todo emoji por
 *   losango com "?"; o api.whatsapp.com mantém os emojis no aplicativo do celular, no WhatsApp Web
 *   e no WhatsApp do computador (conferido em 09/12/2026).
 */

export interface CarroPraCompartilhar {
  id: string;
  brand: string;
  model: string;
  year: number;
  km: number;
  /** centavos */
  price: number;
  /** centavos */
  fipe: number;
  city: string;
  state: string;
}

const brl = (centavos: number): string =>
  (centavos / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

export function mensagemDoCarro(c: CarroPraCompartilhar, loja?: string | null): string {
  const L = "━".repeat(12);
  const desconto = c.fipe > c.price ? Math.round((1 - c.price / c.fipe) * 100) : 0;
  const linhas = [
    `🚗 *${loja || "Flashcar"}*`,
    L,
    `*${c.brand} ${c.model} ${c.year}*`,
    L,
    `📍 ${c.city}/${c.state}`,
    `🛣️ ${c.km.toLocaleString("pt-BR")} km`,
  ];
  if (c.fipe > 0) {
    linhas.push(L, `💰 FIPE: R$ ${brl(c.fipe)}`);
    linhas.push(
      desconto > 0
        ? `✅ *Por: R$ ${brl(c.price)}* (-${desconto}%)`
        : `✅ *Por: R$ ${brl(c.price)}*`,
    );
  } else {
    linhas.push(L, `✅ *R$ ${brl(c.price)}*`);
  }
  // no navegador é o endereço do site; fora dele (servidor) fica só o caminho
  const origem = typeof window === "undefined" ? "" : window.location.origin;
  linhas.push(L, `🔗 ${origem}/v/${c.id}`);
  return linhas.join("\n");
}

/** Link que abre o WhatsApp com a mensagem do carro pronta; lá a pessoa escolhe os contatos ou grupos. */
export function linkDoWhatsApp(c: CarroPraCompartilhar, loja?: string | null): string {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(mensagemDoCarro(c, loja))}`;
}
