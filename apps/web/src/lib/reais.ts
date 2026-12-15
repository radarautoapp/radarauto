/**
 * reaisDigitados — o que a pessoa digitou ou colou num campo de preço, em reais inteiros ("" quando não tem número).
 *
 * Por quê (15/12/2026): os campos juntavam todos os dígitos, e "36.500,00" colado virava R$ 3.650.000. Os centavos
 * (vírgula e até dois dígitos no fim) saem antes.
 */
export function reaisDigitados(texto: string): number | "" {
  const digitos = texto
    .trim()
    .replace(/,\d{0,2}$/, "")
    .replace(/\D/g, "");
  return digitos ? parseInt(digitos, 10) : "";
}
