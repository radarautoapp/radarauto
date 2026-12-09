import sharp from "sharp";

import { formatoDaFoto } from "./formato-da-foto";

async function imagem(formato: "jpeg" | "png" | "webp"): Promise<Buffer> {
  return sharp({ create: { width: 16, height: 16, channels: 3, background: "#c00" } })
    .toFormat(formato)
    .toBuffer();
}

describe("formatoDaFoto", () => {
  it("reconhece JPEG, PNG e WebP de verdade", async () => {
    expect(formatoDaFoto(await imagem("jpeg"))).toBe("jpeg");
    expect(formatoDaFoto(await imagem("png"))).toBe("png");
    expect(formatoDaFoto(await imagem("webp"))).toBe("webp");
  });

  it("recusa SVG, mesmo que o navegador diga que é JPEG", () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>',
    );
    expect(formatoDaFoto(svg)).toBeNull();
  });

  it("recusa arquivo vazio, curto ou de outro formato", () => {
    expect(formatoDaFoto(undefined)).toBeNull();
    expect(formatoDaFoto(Buffer.alloc(0))).toBeNull();
    expect(formatoDaFoto(Buffer.from([0xff, 0xd8]))).toBeNull();
    expect(formatoDaFoto(Buffer.from("%PDF-1.7 qualquer coisa aqui"))).toBeNull();
    expect(formatoDaFoto(Buffer.from("GIF89a............"))).toBeNull();
  });
});
