/**
 * CatalogQueryDto — como o ValidationPipe da API lê (conversão automática ligada).
 */
import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";

import { CatalogQueryDto } from "./catalog-query.dto";

const ler = (query: Record<string, unknown>): CatalogQueryDto =>
  plainToInstance(CatalogQueryDto, query, { enableImplicitConversion: true });

describe("CatalogQueryDto", () => {
  it("?delivery=false é falso (a conversão automática lia o texto 'false' como verdadeiro)", () => {
    expect(ler({ delivery: "false", opportunitiesOnly: "false" })).toMatchObject({
      delivery: false,
      opportunitiesOnly: false,
    });
    expect(ler({ delivery: "true" }).delivery).toBe(true);
    expect(ler({}).delivery).toBeUndefined();
  });

  it("número maior que o banco guarda vira o teto, sem erro", () => {
    const dto = ler({ priceMax: "2500000000", kmMax: "99999999999" });
    expect(validateSync(dto)).toHaveLength(0);
    expect(dto.priceMax).toBe(2_147_483_647);
    expect(dto.kmMax).toBe(2_147_483_647);
  });
});
