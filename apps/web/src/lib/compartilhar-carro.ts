/**
 * compartilharCarro — o lojista manda o anúncio dele pro WhatsApp (contatos ou grupos).
 *
 * Propósito: o mesmo jeito da página do carro: no celular abre o menu de compartilhar do aparelho
 *   (o WhatsApp aparece lá, com contatos e grupos); onde não tem esse menu (computador), copia a
 *   mensagem pra colar no WhatsApp Web.
 * Regras importantes: a mensagem segue o formato da página do carro (sem o "Tenho interesse") e
 *   termina com o link público do anúncio (/v/<id>, que abre a prévia com foto no WhatsApp).
 *   Emojis vão como texto normal (sem passar pelo wa.me, que os quebrava).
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
  linhas.push(L, `🔗 ${window.location.origin}/v/${c.id}`);
  return linhas.join("\n");
}

/** "compartilhado" (menu do aparelho), "copiado" (computador) ou "falhou". */
export async function compartilharCarro(
  c: CarroPraCompartilhar,
  loja?: string | null,
): Promise<"compartilhado" | "copiado" | "falhou"> {
  const texto = mensagemDoCarro(c, loja);
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ text: texto });
      return "compartilhado";
    } catch (err) {
      // cancelou no menu do aparelho: não é erro, não copia
      if (err instanceof DOMException && err.name === "AbortError") return "compartilhado";
    }
  }
  try {
    await navigator.clipboard.writeText(texto);
    return "copiado";
  } catch {
    return "falhou";
  }
}
