/**
 * busca — comparar texto do jeito que a pessoa digita: sem acento, sem maiúscula e palavra por palavra.
 *
 * Por quê (15/12/2026): a busca do Radar procurava a frase inteira dentro da marca, do modelo ou da versão. "honda
 *   civic" não achava nada (marca e modelo são campos separados) e "citroen" não achava a Citroën.
 */

/** "Citroën C3 Aircross" → "citroen c3 aircross"; o hífen vira espaço ("T-Cross" = "t cross"). */
export function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, " ").toLowerCase().trim();
}

/** As palavras da busca (até 8; o resto é ignorado). */
export function palavrasDaBusca(busca: string | undefined): string[] {
  return semAcento(busca ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
}

/** Todas as palavras aparecem no texto? Sem palavra nenhuma, tudo combina. */
export function combinaComABusca(palavras: string[], texto: string): boolean {
  if (palavras.length === 0) return true;
  const alvo = semAcento(texto);
  return palavras.every((p) => alvo.includes(p));
}
