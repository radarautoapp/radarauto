/**
 * Categoria pelo nome do modelo da FIPE (10/12/2026): o cadastro não pergunta mais; na dúvida, vazia.
 */
import { categoriaPeloModelo } from "./categoria-pelo-modelo";

describe("categoriaPeloModelo", () => {
  it.each([
    ["COROLLA CROSS XRE 2.0 16V Flex Aut.", "SUV"],
    ["Compass LONGITUDE 2.0 4x2 Flex 16V Aut.", "SUV"],
    ["HILUX CD SRV 4x4 2.8 TDI Diesel Aut.", "Caminhonete"],
    ["COROLLA XEi 2.0 Flex 16V Aut. 4p Dynamic Force", "Sedan"],
    ["CRUZE LT 1.8 16V FlexPower 4p Aut.", "Sedan"],
    ["Polo Highline 1.0 TSI Automático", "Hatch"],
    ["HB20 Comfort 1.0 Flex 12V", "Hatch"],
  ])("%s → %s", (modelo, categoria) => {
    expect(categoriaPeloModelo(modelo)).toBe(categoria);
  });

  it("modelo que o nome não diz: fica sem categoria", () => {
    expect(categoriaPeloModelo("Model 3 Long Range")).toBe("");
    expect(categoriaPeloModelo("")).toBe("");
  });
});
