/**
 * formato-da-foto — descobre o formato de uma imagem pelos primeiros bytes do arquivo.
 *
 * Propósito: só JPEG, PNG e WebP entram no sharp. O tipo que o navegador declara (mimetype) pode ser qualquer coisa,
 *   e o sharp decide o formato pelo conteúdo — um SVG declarado como "image/jpeg" seria lido como SVG (é por aí que
 *   passava a falha do librsvg no sharp < 0.35). Conferindo a assinatura do arquivo, o resto nem chega no sharp.
 * Contexto: usado no envio de fotos de carro (vehicles.controller, criar e editar) e do logo da loja (stores.service).
 * Regras importantes: devolve null pra qualquer coisa fora dos três formatos (SVG, HEIC, GIF, PDF, texto...).
 */
export type FormatoDeFoto = "jpeg" | "png" | "webp";

export const FORMATOS_DE_FOTO_ACEITOS = "JPG, PNG ou WebP";

export function formatoDaFoto(conteudo: Buffer | undefined | null): FormatoDeFoto | null {
  if (!conteudo || conteudo.length < 12) return null;
  // JPEG: FF D8 FF
  if (conteudo[0] === 0xff && conteudo[1] === 0xd8 && conteudo[2] === 0xff) return "jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const assinaturaPng = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (assinaturaPng.every((byte, i) => conteudo[i] === byte)) return "png";
  // WebP: "RIFF" + 4 bytes de tamanho + "WEBP"
  if (conteudo.toString("ascii", 0, 4) === "RIFF" && conteudo.toString("ascii", 8, 12) === "WEBP") {
    return "webp";
  }
  return null;
}
