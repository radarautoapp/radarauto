/**
 * Template HTML do e-mail de código de verificação (Flashcar).
 *
 * Contexto: o código do cadastro e o do "Esqueceu a senha?" (14/12/2026) são o mesmo e-mail, com assunto e frase
 * próprios. Visual: a moldura dos e-mails da Flashcar (common/email/moldura-flashcar.ts).
 * Regras importantes: o código vai escrito sem espaço no meio (o espaço é só visual), pra copiar e colar direto.
 */
import {
  molduraFlashcar,
  nota,
  paragrafo,
  podeIgnorar,
} from "../../../common/email/moldura-flashcar";
import type { MotivoDoCodigo } from "../providers/verification-provider.interface";

export interface OtpEmail {
  subject: string;
  html: string;
  text: string;
}

export function otpEmailTemplate(
  code: string,
  motivo: MotivoDoCodigo = "cadastro",
  /** Endereço do site (WEB_BASE_URL), de onde vem a logo. */
  site?: string,
): OtpEmail {
  const senha = motivo === "senha";
  const subject = senha
    ? "Seu código pra criar uma senha nova"
    : "Seu código de verificação da Flashcar";

  const text =
    `Flashcar\n\n` +
    `${senha ? "Seu código pra criar uma senha nova" : "Seu código de verificação"} é: ${code}\n\n` +
    `Ele vale 10 minutos. Se você não pediu este código, pode ignorar este e-mail.\n`;

  const html = molduraFlashcar({
    assunto: subject,
    titulo: senha ? "Crie uma senha nova" : "Seu código de verificação",
    site,
    miolo: [
      paragrafo(
        senha
          ? "Use o código abaixo pra criar uma senha nova na sua conta."
          : "Use o código abaixo pra terminar seu cadastro na Flashcar.",
      ),
      `<div style="background-color:#f3eee6; border-radius:16px; padding:22px 12px; font-size:36px; line-height:1.2; font-weight:800; letter-spacing:10px; text-indent:10px; color:#121212;">${code}</div>`,
      nota("O código vale 10 minutos."),
    ].join("\n              "),
    rodape: podeIgnorar("Não pediu este código? Pode ignorar este e-mail."),
  });

  return { subject, html, text };
}
