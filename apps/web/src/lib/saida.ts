/**
 * saida — a pessoa tocou em "Sair" (não foi a sessão que venceu).
 *
 * Por quê: quando a sessão some, o guarda do painel manda pro login com a volta pra tela onde a pessoa estava. Em quem
 *   saiu de propósito isso levava a PRÓXIMA conta (outro papel, no mesmo computador) pra tela da anterior (15/12/2026).
 */
let saiu = false;

export const marcarSaida = (): void => {
  saiu = true;
};
export const esquecerSaida = (): void => {
  saiu = false;
};
export const saiuDeProposito = (): boolean => saiu;
