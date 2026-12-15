/**
 * Testes do envio de verdade: quem manda é sempre "Flashcar", e sem configuração o envio falha com aviso em vez de sair
 * de um endereço de teste.
 */
import { remetenteFlashcar, ResendEmailProvider } from "./resend.provider";

const config = (valores: Record<string, string | undefined>) => ({
  get: (chave: string) => valores[chave],
});

describe("ResendEmailProvider", () => {
  it.each([
    ["RadarAuto <nao-responda@teste.app>", "Flashcar <nao-responda@teste.app>"],
    ["nao-responda@teste.app", "Flashcar <nao-responda@teste.app>"],
    [" nao-responda@teste.app ", "Flashcar <nao-responda@teste.app>"],
  ])("%s sai como Flashcar", (from, esperado) => {
    expect(remetenteFlashcar(from)).toBe(esperado);
  });

  it.each([
    ["EMAIL_FROM", { RESEND_API_KEY: "re_teste" }],
    ["RESEND_API_KEY", { EMAIL_FROM: "a@teste.app" }],
  ])("sem %s o envio falha com aviso", async (_falta, valores) => {
    const provedor = new ResendEmailProvider(config(valores) as never);
    await expect(
      provedor.send({ to: "ana@teste.com", subject: "Oi", html: "<p>oi</p>" }),
    ).rejects.toMatchObject({ response: { code: "EMAIL_NOT_CONFIGURED" } });
  });
});
