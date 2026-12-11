/**
 * E-mail do convite de lojista (Flashcar).
 *
 * Propósito: o admin convida uma loja; o lojista recebe o link que abre o formulário de lojista
 * (`/convite-loja/<token>`) com o e-mail travado.
 * Visual: cabeçalho vermelho com a logo da Flashcar (PNG público do site, porque o Gmail não mostra
 * SVG), botão amarelo, pouco texto. HTML com estilo inline (cliente de e-mail não lê <style>).
 * Segurança: tudo que entra no HTML passa por `escaparHtml` (o link e o e-mail).
 */

export interface EmailConviteLoja {
  subject: string;
  html: string;
  text: string;
}

/** Escapa texto pra entrar em HTML (conteúdo e atributos entre aspas duplas). */
export function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
  const logo = escaparHtml(`${opcoes.site.replace(/\/+$/, "")}/logo-flashcar-email.png`);

  const text =
    `Flashcar\n\n` +
    `Sua loja foi convidada pra Flashcar.\n\n` +
    (opcoes.contaExistente
      ? `Você já tem conta: é só entrar com ela e enviar o CNPJ da unidade nova.\n`
      : "") +
    `Cadastre a loja pelo link (vale ${opcoes.diasValidade} dias e só funciona uma vez):\n` +
    `${opcoes.link}\n\n` +
    `O convite é pra ${opcoes.email}. Se você não esperava, pode ignorar este e-mail.\n`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin:0; padding:0; background-color:#f3eee6; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3eee6; padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px; background-color:#ffffff; border-radius:16px; overflow:hidden;">
          <tr>
            <td style="background-color:#dc3b3b; padding:22px 32px; text-align:center;">
              <img src="${logo}" alt="Flashcar" width="200" style="width:200px; height:auto; display:inline-block; border:0;" />
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 28px; text-align:center;">
              <h1 style="margin:0 0 14px; font-size:24px; font-weight:800; font-style:italic; color:#121212;">Sua loja foi convidada</h1>
              <p style="margin:0 0 28px; font-size:15px; line-height:1.55; color:#4a4a4a;">
                ${opcoes.contaExistente ? "Você já tem conta: é só entrar com ela e enviar o CNPJ da unidade nova." : "Cadastre a loja e ela já entra pronta pra vender na Flashcar."}
              </p>
              <a href="${link}" style="display:inline-block; background-color:#fce61e; color:#121212; padding:15px 30px; border-radius:999px; text-decoration:none; font-size:16px; font-weight:800;">Cadastrar minha loja</a>
              <p style="margin:28px 0 0; font-size:13px; line-height:1.6; color:#8a8a8a;">
                O link vale ${opcoes.diasValidade} dias e só funciona uma vez.<br>
                Convite pra <strong style="color:#4a4a4a;">${email}</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 26px; border-top:1px solid #f1ece4; text-align:center;">
              <p style="margin:0 0 8px; font-size:12px; color:#8a8a8a;">Se o botão não abrir, copie o link:</p>
              <p style="margin:0; font-size:12px; word-break:break-all;"><a href="${link}" style="color:#dc3b3b;">${link}</a></p>
              <p style="margin:16px 0 0; font-size:12px; color:#b5b0a8;">Não esperava esse convite? Pode ignorar este e-mail.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}
