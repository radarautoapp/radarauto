/**
 * Moldura dos e-mails da Flashcar: cabeçalho vermelho com a logo, título em itálico, miolo e rodapé.
 *
 * Contexto: os três e-mails do sistema (convite de loja, convite da equipe e código) usam esta moldura. É o visual do
 *   convite de loja; até 15/12/2026 os outros dois saíam com o nome antigo e em azul.
 * Regras importantes: estilo inline e em tabela (Gmail, Outlook e Apple Mail não leem <style>). A logo é um PNG público
 *   do site, porque o Gmail não mostra SVG; sem o endereço do site vai só o nome.
 * Segurança: nada aqui é escapado, só o endereço da logo. Quem chama passa por `escaparHtml` tudo que vem de pessoa.
 */
import { escaparHtml } from "../escapar-html";

export interface MolduraFlashcar {
  assunto: string;
  titulo: string;
  /** HTML do meio: parágrafos, botão, código. */
  miolo: string;
  /** HTML do rodapé: link pra copiar, "pode ignorar". */
  rodape: string;
  /** Endereço do site (WEB_BASE_URL), de onde vem a logo. */
  site?: string;
}

export function molduraFlashcar({ assunto, titulo, miolo, rodape, site }: MolduraFlashcar): string {
  const endereco = site?.trim().replace(/\/+$/, "");
  const logo = endereco
    ? `<img src="${escaparHtml(`${endereco}/logo-flashcar-email.png`)}" alt="Flashcar" width="200" style="width:200px; height:auto; display:inline-block; border:0;" />`
    : `<span style="font-size:24px; font-weight:800; font-style:italic; color:#ffffff;">Flashcar</span>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${assunto}</title>
</head>
<body style="margin:0; padding:0; background-color:#f3eee6; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3eee6; padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px; background-color:#ffffff; border-radius:16px; overflow:hidden;">
          <tr>
            <td style="background-color:#dc3b3b; padding:22px 32px; text-align:center;">
              ${logo}
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 28px; text-align:center;">
              <h1 style="margin:0 0 14px; font-size:24px; line-height:1.25; font-weight:800; font-style:italic; color:#121212;">${titulo}</h1>
              ${miolo}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 26px; border-top:1px solid #f1ece4; text-align:center;">
              ${rodape}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Parágrafo do miolo (recebe HTML já escapado). */
export const paragrafo = (html: string): string =>
  `<p style="margin:0 0 28px; font-size:15px; line-height:1.55; color:#4a4a4a;">${html}</p>`;

/** O botão amarelo da marca. `link` já escapado. */
export const botao = (texto: string, link: string): string =>
  `<a href="${link}" style="display:inline-block; background-color:#fce61e; color:#121212; padding:15px 30px; border-radius:999px; text-decoration:none; font-size:16px; font-weight:800;">${texto}</a>`;

/** Linha pequena embaixo do botão (recebe HTML já escapado). */
export const nota = (html: string): string =>
  `<p style="margin:28px 0 0; font-size:13px; line-height:1.6; color:#8a8a8a;">${html}</p>`;

/** Rodapé com o link por extenso, pra quem não consegue tocar no botão. `link` já escapado. */
export const linkPraCopiar = (link: string): string =>
  `<p style="margin:0 0 8px; font-size:12px; color:#8a8a8a;">Se o botão não abrir, copie o link:</p>
              <p style="margin:0 0 16px; font-size:12px; word-break:break-all;"><a href="${link}" style="color:#dc3b3b;">${link}</a></p>`;

export const podeIgnorar = (texto: string): string =>
  `<p style="margin:0; font-size:12px; color:#9a948b;">${texto}</p>`;
