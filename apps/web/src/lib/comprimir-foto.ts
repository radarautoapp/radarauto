/**
 * comprimirFoto / comprimirFotos
 *
 * Propósito: diminuir as fotos no navegador antes de mandar pra API (lado maior 1600 px, JPEG 82%).
 * Por quê: a API roda na Vercel, que aceita no máximo 4,5 MB por envio, e o carro vai com até 8
 *   fotos num envio só. Uma foto de celular (3–8 MB) vira ~200–400 KB, ainda boa pra anúncio; a
 *   API ainda passa as fotos no sharp depois.
 * Contexto: usado no cadastro/edição do carro (vehicles-api) e no logo da loja (stores-api).
 * Regras importantes: a ordem das fotos não muda (a edição aponta as novas por posição, "new:N").
 *   Se o navegador não conseguir abrir a imagem (ex.: HEIC no Chrome), manda o arquivo como veio.
 *   Nunca deixa a foto maior do que era. Se as fotos juntas ainda passarem do limite, comprime de
 *   novo mais forte (1280 px, 72%).
 * Performance: uma foto por vez (no celular, abrir 8 fotos de 12 MP juntas estoura a memória).
 */

/** Folga abaixo dos 4,5 MB que a Vercel aceita por envio. */
export const LIMITE_ENVIO_BYTES = 4 * 1024 * 1024;

export type OpcoesFoto = { ladoMax: number; qualidade: number };

export const FOTO_NORMAL: OpcoesFoto = { ladoMax: 1600, qualidade: 0.82 };
export const FOTO_FORTE: OpcoesFoto = { ladoMax: 1280, qualidade: 0.72 };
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

async function umaPorVez(fotos: File[], opcoes: OpcoesFoto): Promise<File[]> {
  const prontas: File[] = [];
  for (const foto of fotos) {
    prontas.push(await comprimirFoto(foto, foto.name, opcoes));
  }
  return prontas;
}

/** As fotos de um envio: normal; se juntas passarem do limite, de novo mais forte. */
export async function comprimirFotos(fotos: File[]): Promise<File[]> {
  const normais = await umaPorVez(fotos, FOTO_NORMAL);
  const total = normais.reduce((soma, f) => soma + f.size, 0);
  if (total <= LIMITE_ENVIO_BYTES) return normais;
  return umaPorVez(fotos, FOTO_FORTE);
}
