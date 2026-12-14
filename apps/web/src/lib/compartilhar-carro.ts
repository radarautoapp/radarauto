/**
 * mensagemDoCarro / linkDoWhatsApp — a mensagem do carro pro WhatsApp, uma só pro app inteiro.
 *
 * Propósito: o WhatsApp do card de Meus veículos, o "Compartilhar anúncio" e o "Tenho interesse" da
 *   página do carro usam a mesma mensagem (14/12/2026: "deixa igual, menos o link, mas a foto precisa
 *   ir junto").
 * Regras importantes: leva a ficha toda ("cadê os opcionais e o resto?"): câmbio e combustível, cor,
 *   único dono, revisado na concessionária, todos os opcionais, FIPE e preço, a Avaliação e as
 *   Observações — só o que o carro tem. Placa e categoria não vão.
 *   Os dois compartilhar levam o link só com o carro aprovado (no ar) e nunca quando quem manda é o
 *   negociador (vaiComLink; 14/12/2026 à tarde: "perfil do negociador não gera link em momento algum" —
 *   de manhã ia pra ele também); aguardando, sem link. A foto: no celular vai junto pelo compartilhar do aparelho
 *   (useFotoPraEnviar); no computador, um clique abre o WhatsApp Web (linkDoWhatsAppWeb) e a foto vem na
 *   prévia do link (só com o carro no ar; aguardando, no computador vai só o texto). O "Tenho interesse" pra loja mantém o link: vai pro
 *   número da loja, onde não dá pra anexar foto, e é o link que mostra o carro com a foto.
 *   Preço: só o de venda, e só pra quem vê esse preço (o negociador não vê; carro aguardando ainda
 *   não tem) — nunca o do cliente; sem ele, vai a FIPE de referência.
 *   O endereço é api.whatsapp.com/send, nunca wa.me: o wa.me redireciona e troca todo emoji por
 *   losango com "?"; o api.whatsapp.com mantém os emojis no aplicativo do celular, no WhatsApp Web
 *   e no WhatsApp do computador (conferido em 09/12/2026).
 */

export interface CarroPraCompartilhar {
  id: string;
  brand: string;
  model: string;
  year: number;
  /** Ano do modelo: quando é outro, o título leva "2022/2023". */
  yearModel?: number;
  km: number;
  /** Preço de venda em centavos; null = sem preço na mensagem (negociador ou carro aguardando). */
  price: number | null;
  /** centavos */
  fipe: number;
  city: string;
  state: string;
  // a ficha e o resto do que a página do carro mostra (14/12/2026: "cadê os opcionais e o resto?");
  // o que não vier fica de fora da mensagem
  transm?: string;
  fuel?: string;
  color?: string;
  singleOwner?: boolean;
  dealerServiceKm?: number | null;
  optionals?: string[];
  /** A Avaliação do cadastro (os gastos que a loja anotou). */
  expensesNote?: string | null;
  obs?: string | null;
}

const brl = (centavos: number): string =>
  (centavos / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

export interface OpcoesDaMensagem {
  /**
   * Com o link do anúncio (/v/<id>). Padrão: com. Os compartilhar (card de Meus veículos e página do
   * carro) levam o link só com o carro no ar e sempre a foto junto (14/12/2026); o "Tenho interesse" pra
   * loja mantém o link.
   */
  comLink?: boolean;
  /** O "Tenho interesse" do comprador pra loja (página do carro): a pergunta vai antes do link. */
  interesse?: boolean;
}

/**
 * O link do anúncio vai nos compartilhar (card de Meus veículos e página do carro)? Só com o carro no ar
 * e nunca pelo negociador (14/12/2026: "perfil do negociador não gera link em momento algum").
 */
export function vaiComLink(status: string, papel: string | null | undefined): boolean {
  return status === "ACTIVE" && papel !== "funcionario";
}

export function mensagemDoCarro(
  c: CarroPraCompartilhar,
  loja?: string | null,
  opcoes: OpcoesDaMensagem = {},
): string {
  const L = "━".repeat(12);
  const ano = c.yearModel && c.yearModel !== c.year ? `${c.year}/${c.yearModel}` : `${c.year}`;
  const linhas = [
    `🚗 *${loja || "Flashcar"}*`,
    // a cidade logo embaixo do nome da loja (14/12/2026)
    `📍 ${c.city}/${c.state}`,
    L,
    `*${c.brand} ${c.model} ${ano}*`,
    L,
    `🛣️ ${c.km.toLocaleString("pt-BR")} km`,
  ];
  // a ficha (14/12/2026)
  const cambioECombustivel = [c.transm, c.fuel].filter((x) => !!x && x.trim()).join(" · ");
  if (cambioECombustivel) linhas.push(`⚙️ ${cambioECombustivel}`);
  if (c.color && c.color.trim()) linhas.push(`🎨 ${c.color.trim()}`);
  if (c.singleOwner) linhas.push("👤 Único dono");
  if (c.dealerServiceKm != null) {
    linhas.push(
      `🛡️ Revisado na concessionária até ${c.dealerServiceKm.toLocaleString("pt-BR")} km`,
    );
  }
  if (c.optionals && c.optionals.length > 0) {
    linhas.push(L, `✨ *Opcionais:* ${c.optionals.join(" · ")}`);
  }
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
  } else if (c.fipe > 0) {
    // sem preço de venda (negociador ou carro aguardando): vai só a FIPE de referência
    linhas.push(L, `💰 FIPE: R$ ${brl(c.fipe)}`);
  }
  // Avaliação e Observações, na ordem da página do carro (14/12/2026)
  const avaliacao = c.expensesNote?.trim();
  const obs = c.obs?.trim();
  if (avaliacao || obs) {
    linhas.push(L);
    if (avaliacao) linhas.push(`🛠️ *Avaliação:* ${avaliacao}`);
    if (obs) linhas.push(`📝 *Observações:* ${obs}`);
  }
  if (opcoes.interesse) {
    linhas.push(L, "Tenho interesse neste veículo! Ainda está disponível?");
  }
  if (opcoes.comLink !== false) {
    // no navegador é o endereço do site; fora dele (servidor) fica só o caminho
    const origem = typeof window === "undefined" ? "" : window.location.origin;
    linhas.push(opcoes.interesse ? "" : L, `🔗 ${origem}/v/${c.id}`);
  }
  return linhas.join("\n");
}

/**
 * No computador, o WhatsApp Web com a mensagem pronta (14/12/2026): o aplicativo do WhatsApp do computador
 * quebrava os emojis ("�") e as quebras de linha da mensagem vinda pelo link; o WhatsApp Web não. Com o
 * carro no ar a mensagem leva o link, e o WhatsApp mostra a foto na prévia — foto e texto de uma vez.
 */
export function linkDoWhatsAppWeb(
  c: CarroPraCompartilhar,
  loja?: string | null,
  opcoes: OpcoesDaMensagem = {},
): string {
  return `https://web.whatsapp.com/send?text=${encodeURIComponent(mensagemDoCarro(c, loja, opcoes))}`;
}

/** Link que abre o WhatsApp com a mensagem do carro pronta; lá a pessoa escolhe os contatos ou grupos. */
export function linkDoWhatsApp(
  c: CarroPraCompartilhar,
  loja?: string | null,
  opcoes: OpcoesDaMensagem = {},
): string {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(mensagemDoCarro(c, loja, opcoes))}`;
}
