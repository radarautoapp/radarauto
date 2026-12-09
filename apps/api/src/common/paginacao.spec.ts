/**
 * Paginação das listas do admin: 20 por padrão, no máximo 50, página começa em 1.
 */
import "reflect-metadata";

import { paginar, rodape, textoDaBusca } from "./paginacao";

describe("paginação do admin", () => {
  it("sem nada: página 1 de 20", () => {
    expect(paginar({})).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
  });

  it("página 3 de 20 pula 40", () => {
    expect(paginar({ page: 3 })).toEqual({ page: 3, pageSize: 20, skip: 40, take: 20 });
  });

  it("nunca mais que 50 por página, nem página zero", () => {
    expect(paginar({ page: 0, pageSize: 500 })).toEqual({
      page: 1,
      pageSize: 50,
      skip: 0,
      take: 50,
    });
  });

  it("rodapé conta as páginas (pelo menos 1)", () => {
    expect(rodape(41, 2, 20)).toEqual({ page: 2, pageSize: 20, total: 41, totalPages: 3 });
    expect(rodape(0, 1, 20).totalPages).toBe(1);
  });

  it("busca vazia não filtra", () => {
    expect(textoDaBusca("   ")).toBeNull();
    expect(textoDaBusca("  Polo ")).toBe("Polo");
  });
});
