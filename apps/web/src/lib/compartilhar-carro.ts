/**
 * linkDoWhatsApp — o lojista manda o anúncio dele direto pro WhatsApp (contatos ou grupos).
 *
 * Propósito: o botão com o ícone do WhatsApp no card do carro no ar (Meus veículos) abre o WhatsApp
 *   já com a mensagem pronta; lá a pessoa escolhe os contatos ou grupos. Sem o menu de compartilhar
 *   do aparelho (pedido de 09/12/2026: "deve mandar diretamente pro WhatsApp").
 * Regras importantes: a mensagem segue o formato da página do carro (sem o "Tenho interesse") e
 *   termina com o link público do anúncio (/v/<id>, que abre a prévia com foto no WhatsApp).
 *   12/12/2026 (pedido do Matheus): o negociador também envia, logo que cadastra. Carro ainda não
 *   aprovado vai SEM o link (a página pública só abre carro no ar). Sem preço de venda (o negociador
 *   não vê; carro aguardando ainda não tem), a mensagem vai sem o bloco do preço — nunca com o preço
 *   do cliente.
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
  /** Preço de venda em centavos; null = sem preço na mensagem (negociador ou carro aguardando). */
  price: number | null;
  /** centavos */
  fipe: number;
  city: string;
  state: string;
}

const brl = (centavos: number): string =>
  (centavos / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

export interface OpcoesDaMensagem {
  /** Com o link do anúncio (/v/<id>). Só carro no ar: o aguardando vai sem (12/12/2026). Padrão: com. */
  comLink?: boolean;
}

export function mensagemDoCarro(
  c: CarroPraCompartilhar,
  loja?: string | null,
  opcoes: OpcoesDaMensagem = {},
): string {
  const L = "━".repeat(12);
  const linhas = [
    `🚗 *${loja || "Flashcar"}*`,
    L,
    `*${c.brand} ${c.model} ${c.year}*`,
    L,
    `📍 ${c.city}/${c.state}`,
    `🛣️ ${c.km.toLocaleString("pt-BR")} km`,
  ];
  const preco = c.price;
  if (preco !== null && preco > 0) {
    const desconto = c.fipe > preco ? Math.round((1 - preco / c.fipe) * 100) : 0;
    if (c.fipe > 0) {
      linhas.push(L, `💰 FIPE: R$ ${brl(c.fipe)}`);
      linhas.push(
        desconto > 0 ? `✅ *Por: R$ ${brl(preco)}* (-${desconto}%)` : `✅ *Por: R$ ${brl(preco)}*`,
      );
    } else {
      linhas.push(L, `✅ *R$ ${brl(preco)}*`);
    }
  }
  if (opcoes.comLink !== false) {
    // no navegador é o endereço do site; fora dele (servidor) fica só o caminho
    const origem = typeof window === "undefined" ? "" : window.location.origin;
    linhas.push(L, `🔗 ${origem}/v/${c.id}`);
  }
  return linhas.join("\n");
}

/** Link que abre o WhatsApp com a mensagem do carro pronta; lá a pessoa escolhe os contatos ou grupos. */
export function linkDoWhatsApp(
  c: CarroPraCompartilhar,
  loja?: string | null,
  opcoes: OpcoesDaMensagem = {},
): string {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(mensagemDoCarro(c, loja, opcoes))}`;
}
