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
    // 15/12/2026: erravam ou ficavam sem categoria
    ["DUSTER OROCH Dynamique 2.0 Flex 16V Aut.", "Caminhonete"],
    ["CITY Hatchback Touring 1.5 Flex Aut.", "Hatch"],
    ["CRUZE Sport6 LTZ 1.4 Turbo Flex Aut.", "Hatch"],
    ["EcoSport FREESTYLE 1.5 12V Flex Aut.", "SUV"],
    ["Tiguan Allspace R-Line 350 TSI", "SUV"],
    ["COMMANDER LIMITED T270 1.3 Flex Aut.", "SUV"],
    ["Tiggo 7 PRO 1.6 Turbo Aut.", "SUV"],
    ["CITY Sedan EXL 1.5 Flex Aut.", "Sedan"],
  ])("%s → %s", (modelo, categoria) => {
    expect(categoriaPeloModelo(modelo)).toBe(categoria);
  });

  it("modelo que o nome não diz: fica sem categoria", () => {
    expect(categoriaPeloModelo("Model 3 Long Range")).toBe("");
    expect(categoriaPeloModelo("")).toBe("");
  });
});
