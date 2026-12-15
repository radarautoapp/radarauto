/**
 * abrirImagem — abre a foto enviada com um teto de pixels e transforma "não abriu" em aviso (400), não em erro 500.
 *
 * Por quê (15/12/2026): um PNG de 16.000 × 16.000 cabe em menos de 1 MB e ocupa quase 1 GB de memória aberto — uma foto
 *   dessas derrubava a cópia da API que atende todo mundo. O site já manda as fotos com no máximo 2.560 px de lado.
 */
import { BadRequestException } from "@nestjs/common";
import sharp, { type Sharp } from "sharp";

/** 50 milhões de pixels: passa qualquer foto de celular comum (12 a 48 MP). */
export const PIXELS_MAXIMO = 50_000_000;

export async function abrirImagem(
  input: Buffer,
  tratar: (imagem: Sharp) => Promise<Buffer>,
): Promise<Buffer> {
  try {
    return await tratar(sharp(input, { limitInputPixels: PIXELS_MAXIMO }));
  } catch {
    throw new BadRequestException({
      code: "PHOTO_NOT_READABLE",
      message: "Uma das fotos não abriu. Escolha outra ou tire de novo.",
    });
  }
}
