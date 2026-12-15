/**
 * E-mail do convite de lojista (Flashcar).
 *
 * Propósito: o admin convida uma loja; o lojista recebe o link que abre o formulário de lojista
 * (`/convite-loja/<token>`) com o e-mail travado.
 * Visual: a moldura dos e-mails da Flashcar (common/email/moldura-flashcar.ts), pouco texto.
 * Segurança: tudo que entra no HTML passa por `escaparHtml` (o link e o e-mail).
 */
import {
  botao,
  linkPraCopiar,
  molduraFlashcar,
  nota,
  paragrafo,
  podeIgnorar,
} from "../../common/email/moldura-flashcar";
import { escaparHtml } from "../../common/escapar-html";

export interface EmailConviteLoja {
  subject: string;
  html: string;
  text: string;
}

export function emailConviteLoja(opcoes: {
  link: string;
  email: string;
  diasValidade: number;
  /** Endereço do site (WEB_BASE_URL), de onde vem a logo. */
  site: string;
  /** O e-mail já tem conta de dono ou gestor (11/12/2026): é uma unidade nova, com a mesma conta. */
  contaExistente?: boolean;
}): EmailConviteLoja {
  const subject = "Sua loja foi convidada pra Flashcar";
  const link = escaparHtml(opcoes.link);
  const email = escaparHtml(opcoes.email);

  const text =
    `Flashcar\n\n` +
    `Sua loja foi convidada pra Flashcar.\n\n` +
    (opcoes.contaExistente
      ? `Você já tem conta: é só entrar com ela e enviar o CNPJ da unidade nova.\n`
      : "") +
    `Cadastre a loja pelo link (vale ${opcoes.diasValidade} dias e só funciona uma vez):\n` +
    `${opcoes.link}\n\n` +
    `O convite é pra ${opcoes.email}. Se você não esperava, pode ignorar este e-mail.\n`;

  const html = molduraFlashcar({
    assunto: subject,
    titulo: "Sua loja foi convidada",
    site: opcoes.site,
    miolo: [
      paragrafo(
        opcoes.contaExistente
          ? "Você já tem conta: é só entrar com ela e enviar o CNPJ da unidade nova."
          : "Cadastre a loja e ela já entra pronta pra vender na Flashcar.",
      ),
      botao("Cadastrar minha loja", link),
      nota(
        `O link vale ${opcoes.diasValidade} dias e só funciona uma vez.<br>Convite pra <strong style="color:#4a4a4a;">${email}</strong>.`,
      ),
    ].join("\n              "),
    rodape: `${linkPraCopiar(link)}
              ${podeIgnorar("Não esperava esse convite? Pode ignorar este e-mail.")}`,
  });

  return { subject, html, text };
}
