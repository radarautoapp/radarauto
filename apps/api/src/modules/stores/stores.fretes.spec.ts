/**
 * StoresService — freteiros da loja (10/12/2026): só o lojista muda, até 5, WhatsApp só com dígitos,
 * tirar é apagar de leve (deletedAt).
 */
import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";

import { StoresService } from "./stores.service";

const lojista = { id: "u-1", role: "lojista", storeId: "store-1" } as never;
const funcionario = { id: "u-2", role: "funcionario", storeId: "store-1" } as never;

function servico() {
  const prisma = {
    storeService: {
      findMany: jest
        .fn()
        .mockResolvedValue([{ id: "f-1", name: "Frete do Zé", whatsapp: "47988887777" }]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const service = new StoresService(prisma as never, {} as never, {} as never);
  return { prisma, service };
}

describe("StoresService — freteiros da loja", () => {
  it("o lojista adiciona: guarda só os dígitos do WhatsApp", async () => {
    const { prisma, service } = servico();
    const lista = await service.adicionarFrete(lojista, {
      name: " Frete do Zé ",
      whatsapp: "(47) 98888-7777",
    });
    expect(prisma.storeService.create).toHaveBeenCalledWith({
      data: { storeId: "store-1", kind: "FRETE", name: "Frete do Zé", whatsapp: "47988887777" },
    });
    expect(lista).toHaveLength(1);
  });

  it("o funcionário não muda (só lê)", async () => {
    const { prisma, service } = servico();
    await expect(
      service.adicionarFrete(funcionario, { name: "Zé", whatsapp: "47988887777" }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.removerFrete(funcionario, "f-1")).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.listarFretes(funcionario)).resolves.toHaveLength(1);
    expect(prisma.storeService.create).not.toHaveBeenCalled();
  });

  it("recusa WhatsApp sem DDD e o 6º freteiro", async () => {
    const { prisma, service } = servico();
    await expect(
      service.adicionarFrete(lojista, { name: "Zé", whatsapp: "98888-7777" }),
    ).rejects.toBeInstanceOf(BadRequestException);
    prisma.storeService.count.mockResolvedValue(5);
    await expect(
      service.adicionarFrete(lojista, { name: "Zé", whatsapp: "47988887777" }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("tirar apaga de leve, só da loja dele", async () => {
    const { prisma, service } = servico();
    await service.removerFrete(lojista, "f-1");
    expect(prisma.storeService.updateMany).toHaveBeenCalledWith({
      where: { id: "f-1", storeId: "store-1", deletedAt: null },
      data: { deletedAt: expect.any(Date) },
    });
    prisma.storeService.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.removerFrete(lojista, "de-outra-loja")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
