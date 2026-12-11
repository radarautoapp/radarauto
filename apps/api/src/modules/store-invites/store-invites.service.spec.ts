/**
 * Testes do convite de lojista (StoreInvitesService + o e-mail).
 *
 * Cobrem as regras que valem dinheiro/segurança: e-mail já usado não recebe convite, um convite aberto
 * por e-mail, o banco guarda só o hash do token, e-mail que não sai não deixa convite pendurado, sem
 * WEB_BASE_URL não manda nada, e o link recusa convite inválido, usado ou vencido.
 */
import { createHash } from "crypto";

import { emailConviteLoja, escaparHtml } from "./email-convite-loja";
import { StoreInvitesService } from "./store-invites.service";

type Mock = jest.Mock;

function criar(opcoes: { site?: string | undefined; from?: string } = {}) {
  const prisma = {
    user: { findUnique: jest.fn(async () => null) as Mock },
    storeInvite: {
      updateMany: jest.fn(async () => ({ count: 0 })) as Mock,
      create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "convite-1",
        createdAt: new Date(),
        usedAt: null,
        canceledAt: null,
        ...data,
      })) as Mock,
      update: jest.fn(async () => ({})) as Mock,
      findUnique: jest.fn(async () => null) as Mock,
      findMany: jest.fn(async () => []) as Mock,
    },
  };
  const valores: Record<string, string | undefined> = {
    WEB_BASE_URL: "site" in opcoes ? opcoes.site : "https://www.radarauto.app/",
    EMAIL_FROM: opcoes.from ?? "RadarAuto <nao-responda@radarauto.app>",
  };
  const config = { get: jest.fn((k: string) => valores[k]) };
  const email = { send: jest.fn(async () => undefined) as Mock };
  const service = new StoreInvitesService(prisma as never, config as never, email as never);
  return { prisma, email, service };
}

const sha256 = (s: string): string => createHash("sha256").update(s).digest("hex");

describe("StoreInvitesService.convidar", () => {
  it("e-mail que já tem conta (e não é dono nem gestor) não recebe convite", async () => {
    const { prisma, email, service } = criar();
    prisma.user.findUnique.mockResolvedValueOnce({
      id: "u1",
      role: "revendedor",
      deletedAt: null,
      passwordHash: "hash",
    });

    await expect(service.convidar("Dono@Loja.com", "admin-1")).rejects.toMatchObject({
      response: { code: "EMAIL_IN_USE" },
    });
    expect(prisma.storeInvite.create).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
  });

  it("cancela o convite aberto do mesmo e-mail, guarda só o hash e manda o link", async () => {
    const { prisma, email, service } = criar();

    const res = await service.convidar("  Dono@Loja.com ", "admin-1");

    expect(prisma.storeInvite.updateMany).toHaveBeenCalledWith({
      where: { email: "dono@loja.com", usedAt: null, canceledAt: null },
      data: { canceledAt: expect.any(Date) },
    });
    const dados = prisma.storeInvite.create.mock.calls[0][0].data;
    expect(dados.email).toBe("dono@loja.com");
    expect(dados.invitedById).toBe("admin-1");
    const dias = (dados.expiresAt.getTime() - Date.now()) / 86_400_000;
    expect(dias).toBeGreaterThan(6.9);
    expect(dias).toBeLessThanOrEqual(7);

    const enviado = email.send.mock.calls[0][0];
    expect(enviado.to).toBe("dono@loja.com");
    expect(enviado.from).toBe("Flashcar <nao-responda@radarauto.app>");
    const token = enviado.text.match(/\/convite-loja\/([A-Za-z0-9_-]+)/)?.[1];
    expect(token).toBeDefined();
    expect(dados.tokenHash).toBe(sha256(token!));
    expect(dados.tokenHash).not.toContain(token!);
    expect(enviado.text).toContain("https://www.radarauto.app/convite-loja/");

    expect(res).toMatchObject({ id: "convite-1", email: "dono@loja.com", vencido: false });
  });

  it("se o e-mail não sai, o convite é cancelado e o admin vê o erro", async () => {
    const { prisma, email, service } = criar();
    email.send.mockRejectedValueOnce(new Error("resend fora"));

    await expect(service.convidar("dono@loja.com", "admin-1")).rejects.toMatchObject({
      response: { code: "EMAIL_SEND_FAILED" },
    });
    expect(prisma.storeInvite.update).toHaveBeenCalledWith({
      where: { id: "convite-1" },
      data: { canceledAt: expect.any(Date) },
    });
  });

  it("sem WEB_BASE_URL não cria nem manda nada", async () => {
    const { prisma, email, service } = criar({ site: undefined });

    await expect(service.convidar("dono@loja.com", "admin-1")).rejects.toMatchObject({
      response: { code: "WEB_BASE_URL_MISSING" },
    });
    expect(prisma.storeInvite.create).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
  });
});

describe("StoreInvitesService — o link do lojista", () => {
  const aberto = {
    id: "convite-1",
    email: "dono@loja.com",
    usedAt: null,
    canceledAt: null,
    expiresAt: new Date(Date.now() + 86_400_000),
  };

  it("procura pelo hash do token e devolve só e-mail e validade", async () => {
    const { prisma, service } = criar();
    prisma.storeInvite.findUnique.mockResolvedValueOnce(aberto);

    const res = await service.verPorToken("token-do-link");

    expect(prisma.storeInvite.findUnique).toHaveBeenCalledWith({
      where: { tokenHash: sha256("token-do-link") },
    });
    expect(res).toEqual({
      email: "dono@loja.com",
      expiresAt: aberto.expiresAt,
      contaExistente: false,
    });
  });

  it.each([
    ["não existe", null, "STORE_INVITE_NOT_FOUND"],
    ["cancelado", { ...aberto, canceledAt: new Date() }, "STORE_INVITE_NOT_FOUND"],
    ["já usado", { ...aberto, usedAt: new Date() }, "STORE_INVITE_USED"],
    ["vencido", { ...aberto, expiresAt: new Date(Date.now() - 1000) }, "STORE_INVITE_EXPIRED"],
  ])("recusa convite %s", async (_nome, convite, codigo) => {
    const { prisma, service } = criar();
    prisma.storeInvite.findUnique.mockResolvedValueOnce(convite);

    await expect(service.verPorToken("token")).rejects.toMatchObject({
      response: { code: codigo },
    });
  });

  it("usar: só um cadastro por convite", async () => {
    const { service } = criar();
    const tx = { storeInvite: { updateMany: jest.fn(async () => ({ count: 0 })) } };

    await expect(service.usar("convite-1", tx as never)).rejects.toMatchObject({
      response: { code: "STORE_INVITE_USED" },
    });

    tx.storeInvite.updateMany.mockResolvedValueOnce({ count: 1 });
    await expect(service.usar("convite-1", tx as never)).resolves.toBeUndefined();
    expect(tx.storeInvite.updateMany).toHaveBeenLastCalledWith({
      where: {
        id: "convite-1",
        usedAt: null,
        canceledAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { usedAt: expect.any(Date) },
    });
  });
});

describe("e-mail do convite", () => {
  it("escapa o que entra no HTML", () => {
    expect(escaparHtml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
    const { html } = emailConviteLoja({
      link: `https://site/convite-loja/abc"><script>`,
      email: "dono@loja.com",
      diasValidade: 7,
      site: "https://site",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("https://site/logo-flashcar-email.png");
  });
});
