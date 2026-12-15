/**
 * E-mail "seu e-mail de entrada mudou" (Flashcar).
 *
 * Propósito: o admin trocou o e-mail de entrada do dono de uma loja; a pessoa fica sabendo no e-mail NOVO, com o
 *   caminho pra entrar e, se for outra pessoa assumindo a loja, pra criar a senha dela.
 * Visual: a moldura dos e-mails da Flashcar (common/email/moldura-flashcar.ts), pouco texto.
 * Segurança: o nome e a cidade da loja passam por `escaparHtml`.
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

export function emailEntradaMudou(opcoes: {
  /** "FLASH CAR STORE (JOINVILLE/SC)": as lojas da rede têm o mesmo nome, a cidade diz qual é. */
  loja: string;
  /** Endereço do site (WEB_BASE_URL). */
  site: string;
}): { subject: string; html: string; text: string } {
  const subject = "Seu e-mail de entrada na Flashcar mudou";
  const entrar = `${opcoes.site}/login`;
  const criarSenha = `${opcoes.site}/esqueci-senha`;

  const text =
    `Flashcar\n\n` +
    `Seu e-mail de entrada mudou.\n\n` +
    `A conta da loja ${opcoes.loja} agora entra com este e-mail. A senha continua a mesma.\n\n` +
    `Entrar: ${entrar}\n` +
    `Não sabe a senha? Crie uma nova: ${criarSenha}\n\n` +
    `Não esperava este aviso? Pode ignorar este e-mail.\n`;

  const html = molduraFlashcar({
    assunto: subject,
    titulo: "Seu e-mail de entrada mudou",
    site: opcoes.site,
    miolo: [
      paragrafo(
        `A conta da loja <strong>${escaparHtml(opcoes.loja)}</strong> agora entra com este e-mail. A senha continua a mesma.`,
      ),
      botao("Entrar", escaparHtml(entrar)),
      nota(
        `Não sabe a senha? <a href="${escaparHtml(criarSenha)}" style="color:#dc3b3b;">Crie uma nova</a>.`,
      ),
    ].join("\n              "),
    rodape: `${linkPraCopiar(escaparHtml(entrar))}
              ${podeIgnorar("Não esperava este aviso? Pode ignorar este e-mail.")}`,
  });

  return { subject, html, text };
}
