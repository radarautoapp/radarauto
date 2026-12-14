/**
 * favoritos — o coração dos carros (14/12/2026).
 *
 * Propósito: as telas (Radar, Carros da loja, página do carro e Favoritos) marcam o coração na hora
 *   e chamam a API (catalogApi.favoritar); se a API recusar, voltam como estava e avisam.
 * Regras importantes: quem pode ter Favoritos é decidido no backend (só o comprador; loja recebe 403).
 */

/** O mesmo carro com o coração marcado ou desmarcado; o resto da lista fica igual. */
export function comFavorito<T extends { id: string; favoritado?: boolean }>(
  lista: T[],
  id: string,
  valor: boolean,
): T[] {
  return lista.map((c) => (c.id === id ? { ...c, favoritado: valor } : c));
}

/** Aviso quando não deu pra salvar ou tirar dos Favoritos. */
export const ERRO_FAVORITO = "Não deu pra salvar agora. Tenta de novo.";
