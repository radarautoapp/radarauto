/**
 * comprimirFoto
 *
 * Propósito: diminuir as fotos no navegador antes de mandar pra API (lado maior 1600 px, JPEG 82%).
 * Por quê: a API roda na Vercel, que aceita no máximo 4,5 MB por envio. Uma foto de celular (3–8 MB)
 *   vira ~200–400 KB, ainda boa pra anúncio; a API ainda passa as fotos no sharp depois. Desde
 *   12/12/2026 as fotos do carro (até 30) sobem em lotes, uma comprimida por vez (`subirFotos` no
 *   vehicles-api do cadastro).
 * Contexto: usado no cadastro/edição do carro (vehicles-api) e no logo da loja (stores-api).
 * Regras importantes: a ordem das fotos não muda (a edição aponta as novas por posição, "new:N").
 *   Se o navegador não conseguir abrir a imagem (ex.: HEIC no Chrome), manda o arquivo como veio.
 *   Nunca deixa a foto maior do que era.
 */

export type OpcoesFoto = { ladoMax: number; qualidade: number };

export const FOTO_NORMAL: OpcoesFoto = { ladoMax: 1600, qualidade: 0.82 };
export const FOTO_LOGO: OpcoesFoto = { ladoMax: 800, qualidade: 0.85 };

export async function comprimirFoto(
  arquivo: Blob,
  nome = "foto.jpg",
  opcoes: OpcoesFoto = FOTO_NORMAL,
): Promise<File> {
  const original =
    arquivo instanceof File ? arquivo : new File([arquivo], nome, { type: arquivo.type });
  if (!arquivo.type.startsWith("image/") || typeof createImageBitmap !== "function") {
    return original;
  }
  try {
    const bitmap = await createImageBitmap(arquivo);
    const escala = Math.min(1, opcoes.ladoMax / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * escala));
    const h = Math.max(1, Math.round(bitmap.height * escala));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return original;
    }
    // JPEG não tem transparência: fundo branco no lugar do transparente
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((pronto) =>
      canvas.toBlob(pronto, "image/jpeg", opcoes.qualidade),
    );
    if (!blob || blob.size >= original.size) return original;
    const base = original.name.replace(/\.[^.]+$/, "") || "foto";
    return new File([blob], `${base}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return original;
  }
}
