/**
 * Testes do e-mail do código: a logo vem do endereço do site (WEB_BASE_URL), o nome é Flashcar e o código vai sem espaço
 * no meio (pra copiar e colar).
 */
import { EmailVerificationSender } from "./email-verification.sender";

interface Enviado {
  subject: string;
  html: string;
  text: string;
}

describe("EmailVerificationSender", () => {
  async function enviar(site?: string, motivo?: "cadastro" | "senha"): Promise<Enviado> {
    const email = { send: jest.fn().mockResolvedValue(undefined) };
    const config = { get: () => site };
    const sender = new EmailVerificationSender(email as never, config as never);
    await sender.send("ana@teste.com", "123456", motivo);
    return email.send.mock.calls[0]?.[0] as Enviado;
  }

  it("a logo usa o endereço configurado, sem barra dobrada", async () => {
    const { html } = await enviar("https://flashcar.store/vendas/");
    expect(html).toContain('src="https://flashcar.store/vendas/logo-flashcar-email.png"');
    expect(html).not.toContain("radarauto.app");
  });

  it("sem o endereço, manda o código mesmo assim, só com o nome", async () => {
    const { html } = await enviar(undefined);
    expect(html).not.toContain("<img");
    expect(html).toContain("Flashcar</span>");
    expect(html).toContain(">123456</div>");
  });

  it.each(["cadastro", "senha"] as const)(
    "%s: diz Flashcar, nunca o nome antigo",
    async (motivo) => {
      const { subject, html, text } = await enviar("https://site.teste", motivo);
      expect(`${subject} ${html} ${text}`).not.toMatch(/radarauto/i);
      expect(text).toContain("123456");
      expect(text).toContain("Flashcar");
    },
  );
});
