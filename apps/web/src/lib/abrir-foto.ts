/**
 * abrirFoto — a foto que a pessoa escolheu, pronta pro enquadramento (15/12/2026).
 *
 * Propósito: devolver um JPEG em pé, com o lado maior até 2560 px, de qualquer foto do celular — JPEG
 *   gigante (50 MP), PNG, WebP e HEIC, o formato econômico de muitos Android que o Chrome não abre
 *   (lib/heic.ts).
 * Por quê: no Android, as fotos HEIC nem apareciam pra escolher, e uma foto que não abrisse não dava aviso
 *   nenhum ("a seleção de foto no android não está funcionando"). Reduzir antes do corte também gasta bem
 *   menos memória (em celular simples, o Android fecha a aba quando falta memória).
 * Regras importantes: se não der pra abrir, lança FotoNaoAbre com a frase pra mostrar na tela.
 */
import { abrirHeic, ehHeic } from "./heic";

const LADO_MAX = 2560;
const QUALIDADE = 0.92;

export class FotoNaoAbre extends Error {
  constructor() {
    super("Não deu pra abrir essa foto. Escolha outra ou tire um print dela.");
    this.name = "FotoNaoAbre";
  }
}

/**
 * O que o botão deixa escolher. No Android e no computador, qualquer imagem (as HEIC sumiam da lista); no
 * iPhone, só estes formatos, porque assim o próprio sistema entrega a HEIC já convertida em JPEG.
 */
export function formatosPraEscolher(): string {
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios ? "image/jpeg,image/png,image/webp" : "image/*";
}

function paraJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((pronto, falha) =>
    canvas.toBlob((b) => (b ? pronto(b) : falha(new FotoNaoAbre())), "image/jpeg", QUALIDADE),
  );
}

/** Pelo próprio navegador (respeita o giro da foto). Lança se ele não souber abrir o formato. */
async function peloNavegador(arquivo: Blob): Promise<Blob> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const maior = Math.max(img.naturalWidth, img.naturalHeight);
    if (maior === 0) throw new FotoNaoAbre();
    if (arquivo.type === "image/jpeg" && maior <= LADO_MAX) return arquivo;
    const escala = Math.min(1, LADO_MAX / maior);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new FotoNaoAbre();
    // JPEG não tem transparência: fundo branco no lugar do transparente
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await paraJpeg(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function abrirFoto(arquivo: Blob): Promise<Blob> {
  try {
    return await peloNavegador(arquivo);
  } catch {
    // o navegador não abriu: se for HEIC, pelo decodificador do aparelho
  }
  try {
    if (await ehHeic(arquivo)) return await paraJpeg(await abrirHeic(arquivo, LADO_MAX));
  } catch (err) {
    console.warn("abrirFoto: HEIC não abriu", err);
  }
  throw new FotoNaoAbre();
}
