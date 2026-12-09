/**
 * Quem compra na Flashcar: só o revendedor (e o admin, pra conferir a vitrine). Loja só vende.
 */
import { garantirQueCompra, podeComprar } from "./quem-compra";

describe("quem compra", () => {
  it.each([
    ["revendedor", true],
    ["admin", true],
    ["lojista", false],
    ["funcionario", false],
  ])("%s → %s", (role, esperado) => {
    expect(podeComprar(role as never)).toBe(esperado);
  });

  it("loja recebe STORE_DOES_NOT_BUY", () => {
    expect(() => garantirQueCompra({ role: "lojista" as never })).toThrow(
      expect.objectContaining({
        response: expect.objectContaining({ code: "STORE_DOES_NOT_BUY" }),
      }),
    );
  });
});
