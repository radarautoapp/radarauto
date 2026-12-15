/**
 * PhotoCropperModal
 *
 * Modal de corte 4:3 pra UMA foto do veículo. Reusa o padrão do EditLogoModal
 * (react-easy-crop + getCroppedBlob via canvas).
 *
 * Fluxo: recebe a foto já aberta (imageSrc, um JPEG leve de lib/abrir-foto.ts) → usuário enquadra
 * 4:3 → onConfirm devolve o Blob cropado (JPEG), que o wizard guarda como File. Se o corte falhar,
 * avisa na própria janela (antes travava calado, 15/12/2026).
 *
 * O backend ainda reprocessa pra webp 1280x960, mas cortar no client dá
 * controle de enquadramento ao usuário.
 * Visual (11/12/2026): a janela do design novo (FolhaOuBalao: janela no computador, folha no celular),
 *   com os botões e o zoom das janelas de editar. Antes era o modal do design antigo.
 */
"use client";

import { useCallback, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";

import { Button } from "@/features/flashcar/painel/campos";
import { FolhaOuBalao } from "@/features/flashcar/painel/FolhaOuBalao";

export interface PhotoCropperModalProps {
  /** endereço (blob:) da imagem a cortar */
  imageSrc: string;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
}

export function PhotoCropperModal({
  imageSrc,
  onCancel,
  onConfirm,
}: PhotoCropperModalProps): JSX.Element {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [working, setWorking] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const onCropComplete = useCallback((_: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const handleConfirm = async (): Promise<void> => {
    if (!croppedAreaPixels) return;
    setWorking(true);
    setErro(null);
    try {
      const blob = await getCroppedBlob(imageSrc, croppedAreaPixels);
      onConfirm(blob);
    } catch {
      setErro("Não deu pra cortar essa foto. Feche e escolha outra.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <FolhaOuBalao
      aberto
      onFechar={() => {
        if (!working) onCancel();
      }}
      titulo="Enquadre a foto"
      classeBalao=""
      papel="dialog"
      noComputador="janela"
    >
      <div className="pn-editar">
        <p className="pn-editar-texto">Arraste e dê zoom pra enquadrar no formato 4:3.</p>
        <div className="vwz-cropper-area">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={4 / 3}
            cropShape="rect"
            showGrid
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>
        <div className="logo-crop-controls">
          <label htmlFor="photo-zoom" className="logo-crop-label">
            Zoom
          </label>
          <input
            id="photo-zoom"
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            disabled={working}
            className="logo-crop-range"
          />
        </div>
        {erro && (
          <p className="cad-erro" role="alert">
            {erro}
          </p>
        )}
        <div className="edit-modal-foot">
          <Button variant="ghost" onClick={onCancel} disabled={working}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={handleConfirm}
            disabled={!croppedAreaPixels || working}
            loading={working}
          >
            {working ? "Processando…" : "Adicionar foto"}
          </Button>
        </div>
      </div>
    </FolhaOuBalao>
  );
}

async function getCroppedBlob(imageSrc: string, area: Area): Promise<Blob> {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  canvas.width = area.width;
  canvas.height = area.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D não disponível");

  ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, area.width, area.height);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("toBlob retornou null"));
      },
      "image/jpeg",
      0.92,
    );
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener("load", () => resolve(img));
    img.addEventListener("error", () => reject(new Error("Falha ao carregar imagem")));
    img.src = src;
  });
}
