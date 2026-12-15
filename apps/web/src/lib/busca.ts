/**
 * busca — a mesma busca da API (apps/api/src/common/busca.ts) nas listas que o site filtra sozinho: sem acento, sem
 * maiúscula e palavra por palavra ("civic exl" acha "CIVIC Sedan EXL 2.0").
 */
function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, " ").toLowerCase().trim();
}

/** Todas as palavras da busca aparecem no texto? Busca vazia combina com tudo. */
export function combina(busca: string, texto: string): boolean {
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return true;
  const alvo = semAcento(texto);
  return palavras.every((p) => alvo.includes(p));
}
