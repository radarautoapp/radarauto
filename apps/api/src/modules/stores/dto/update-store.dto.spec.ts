/**
 * UpdateStoreDto — dá pra tirar o e-mail da loja (15/12/2026).
 */
import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";

import { UpdateStoreDto } from "./update-store.dto";

const erros = (corpo: Record<string, unknown>): string[] =>
  validateSync(plainToInstance(UpdateStoreDto, corpo)).map((e) => e.property);

describe("UpdateStoreDto", () => {
  it("e-mail vazio tira o e-mail; torto continua recusado", () => {
    expect(erros({ email: "" })).toEqual([]);
    expect(erros({ email: "contato@loja.com" })).toEqual([]);
    expect(erros({ email: "contato@" })).toEqual(["email"]);
  });
});
