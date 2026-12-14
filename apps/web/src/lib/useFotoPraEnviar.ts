/**
 * useFotoPraEnviar — a capa do carro pronta (em JPEG) pra ir junto no WhatsApp.
 *
 * Propósito: a mensagem do carro vai sem o link (14/12/2026: "deixa igual, menos o link, mas a foto
 *   precisa ir junto"), e sem link o WhatsApp não tem de onde puxar a foto. No celular, o compartilhar
 *   do aparelho abre com a capa e o texto; lá a pessoa toca no WhatsApp.
 * Contexto: o WhatsApp do card de Meus veículos (CardVendedor) e o "Compartilhar anúncio" da página do
 *   carro (catalogo/[id]).
 * Regras importantes: só no celular (tela de toque) e quando o aparelho aceita compartilhar arquivo;
 *   fora disso devolve null e o botão segue o link direto do WhatsApp (só o texto). A foto é preparada
 *   antes do toque, porque o iPhone só abre o compartilhar se ele for chamado no próprio toque.
 *   Vira JPEG porque o WhatsApp trata .webp como figurinha.
 * Performance: uma busca da capa por card (ou pela página do carro), só no celular; no computador, nada.
 */
"use client";

import { useEffect, useState } from "react";

/** Celular que sabe compartilhar arquivo (tela de toque + navigator.share com arquivos). */
function celularQueCompartilhaArquivo(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function")
    return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

/** Nome do arquivo sem acento nem símbolo ("Toyota-Corolla-XEi.jpg"). */
function nomeDoArquivo(nome: string): string {
  const limpo = nome
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${limpo || "carro"}.jpg`;
}

async function capaEmJpeg(url: string, nome: string): Promise<File | null> {
  const res = await fetch(url, { mode: "cors", credentials: "omit" });
  if (!res.ok) return null;
  const imagem = await createImageBitmap(await res.blob());
  const tela = document.createElement("canvas");
  tela.width = imagem.width;
  tela.height = imagem.height;
  const pincel = tela.getContext("2d");
  if (!pincel) return null;
  pincel.drawImage(imagem, 0, 0);
  imagem.close();
  const jpeg = await new Promise<Blob | null>((pronto) => tela.toBlob(pronto, "image/jpeg", 0.88));
  return jpeg ? new File([jpeg], nomeDoArquivo(nome), { type: "image/jpeg" }) : null;
}

/** A capa pronta pra compartilhar, ou null (sem foto, computador ou aparelho que não compartilha). */
export function useFotoPraEnviar(url: string | null, nome: string): File | null {
  const [foto, setFoto] = useState<File | null>(null);
  useEffect(() => {
    setFoto(null);
    if (!url || !celularQueCompartilhaArquivo()) return;
    let vivo = true;
    capaEmJpeg(url, nome)
      .then((arquivo) => {
        if (vivo && arquivo && navigator.canShare({ files: [arquivo] })) setFoto(arquivo);
      })
      // sem a foto, o botão segue o link direto do WhatsApp (só o texto)
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [url, nome]);
  return foto;
}
