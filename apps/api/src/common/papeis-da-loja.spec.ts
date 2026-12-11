/**
 * Os papéis da loja (11/12/2026): o gestor age como o dono nos carros e na equipe, mas não é o dono.
 */
import { UserRole } from "@prisma/client";

import { cuidaDaEquipe, ehDaLoja, mandaComoDono } from "./papeis-da-loja";

describe("papéis da loja", () => {
  it("age como o dono nos carros: dono, gestor e admin — o funcionário e o revendedor não", () => {
    expect(mandaComoDono(UserRole.lojista)).toBe(true);
    expect(mandaComoDono(UserRole.gestor)).toBe(true);
    expect(mandaComoDono(UserRole.admin)).toBe(true);
    expect(mandaComoDono(UserRole.funcionario)).toBe(false);
    expect(mandaComoDono(UserRole.revendedor)).toBe(false);
  });

  it("é da loja: dono, gestor e funcionário", () => {
    expect(ehDaLoja(UserRole.gestor)).toBe(true);
    expect(ehDaLoja(UserRole.funcionario)).toBe(true);
    expect(ehDaLoja(UserRole.revendedor)).toBe(false);
    expect(ehDaLoja(UserRole.admin)).toBe(false);
  });

  it("cuida da equipe: o dono e o gestor", () => {
    expect(cuidaDaEquipe(UserRole.lojista)).toBe(true);
    expect(cuidaDaEquipe(UserRole.gestor)).toBe(true);
    expect(cuidaDaEquipe(UserRole.funcionario)).toBe(false);
  });
});
