/**
 * apelidoModelo — o nome curto do modelo: "Polo" de "Polo Highline 200 TSI 1.0 Flex Aut.".
 *
 * Contexto: a pergunta do preço no cadastro de veículo ("Quanto você quer pelo Polo?") e as pílulas
 *   dos carros em Visualizações (o nome do modelo da FIPE é comprido demais pra pílula).
 * Regra: a primeira palavra; duas quando a primeira é um prefixo (New Beetle, Grand Siena, Space Fox…).
 */
const PREFIXOS = ["new", "novo", "nova", "grand", "space"];

export function apelidoModelo(modelo: string): string {
  const partes = modelo.trim().split(/\s+/);
  const duplo = PREFIXOS.includes((partes[0] ?? "").toLowerCase());
  return partes.slice(0, duplo ? 2 : 1).join(" ");
}
