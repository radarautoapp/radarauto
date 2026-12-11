/**
 * StoresService — o gestor (11/12/2026) lê a loja (nome nos crachás e no cadastro), mas não muda nada nela.
 */
import { ForbiddenException } from "@nestjs/common";

import { StoresService } from "./stores.service";

const gestor = { id: "u-g", role: "gestor", storeId: "loja-1" } as never;
const funcionario = { id: "u-f", role: "funcionario", storeId: "loja-1" } as never;

describe("StoresService — o gestor e a Loja", () => {
  const prisma = {
    store: { findUnique: jest.fn().mockResolvedValue({ id: "loja-1", name: "Loja 1" }) },
  };
  const service = new StoresService(prisma as never, {} as never, {} as never);

  it("o gestor lê a loja; o funcionário não", async () => {
    await expect(service.getMine(gestor)).resolves.toMatchObject({ name: "Loja 1" });
    await expect(service.getMine(funcionario)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("mudar a loja (nome, freteiros) continua só do dono", async () => {
    await expect(
      service.updateMine(gestor, { name: "Outro nome" } as never),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.adicionarFrete(gestor, { name: "Zé", whatsapp: "47999990000" } as never),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
