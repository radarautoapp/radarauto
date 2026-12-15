/**
 * EditLogoModal
 *
 * Modal de upload + crop interativo do logo da loja.
 *
 * Fluxo:
 *  1. Abre vazio com botão "Selecionar arquivo"
 *  2. User escolhe imagem (jpg/png/webp, máx 5MB, mín 200x200)
 *  3. Cropper aparece (aspect 1:1, pinch/zoom/drag)
 *  4. User clica "Salvar" → canvas extrai região cropada → blob JPEG
 *  5. POST multipart pro backend (que processa pra 400x400 WebP)
 *  6. Success splash → fecha
 * Visual (11/12/2026): janela, botões e ícone do design novo (EditFieldModal + painel/campos).
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";

import { AvisoErro, Button } from "@/features/flashcar/painel/campos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

import { abrirFoto, formatosPraEscolher, FotoNaoAbre } from "@/lib/abrir-foto";
import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";

import { EditFieldModal, type EditFieldModalSuccess } from "./EditFieldModal";

export interface EditLogoModalProps {
  open: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export function EditLogoModal({ open, onClose, onUpdated }: EditLogoModalProps): JSX.Element {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [abrindo, setAbrindo] = useState(false);
  /** Troca a imagem do corte soltando a anterior da memória. */
  const trocarImagem = useCallback((nova: string | null): void => {
    setImageSrc((antes) => {
      if (antes) URL.revokeObjectURL(antes);
      return nova;
    });
  }, []);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<EditFieldModalSuccess | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      trocarImagem(null);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
      setError(null);
      setSuccess(null);
      setSaving(false);
    }
  }, [open, trocarImagem]);

  const escolher = (): void => {
    const campo = fileInputRef.current;
    if (!campo) return;
    campo.accept = formatosPraEscolher();
    campo.value = ""; // dá pra escolher o mesmo arquivo de novo
    campo.click();
  };

  // qualquer foto do celular (HEIC, 50 MP, PNG com fundo transparente) vira um JPEG leve pro corte, como nas fotos do
  // carro (lib/abrir-foto.ts): aqui a HEIC do Android não aparecia e foto acima de 5 MB era recusada (15/12/2026)
  const onFileSelected = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setAbrindo(true);
    try {
      trocarImagem(URL.createObjectURL(await abrirFoto(file)));
    } catch (err) {
      setError(err instanceof FotoNaoAbre ? err.message : new FotoNaoAbre().message);
    } finally {
      setAbrindo(false);
    }
  };

  const onCropComplete = useCallback((_: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const onSave = async (): Promise<void> => {
    if (!imageSrc || !croppedAreaPixels) return;
    setError(null);
    setSaving(true);
    try {
      const blob = await getCroppedBlob(imageSrc, croppedAreaPixels);
      await storesApi.uploadLogo(blob, "logo.jpg");
      onUpdated();
      setSuccess({
        title: "Logo atualizado!",
        description: "Seu logo foi salvo com sucesso.",
      });
      setTimeout(() => {
        setSuccess(null);
        onClose();
      }, 1500);
    } catch (err) {
      setError(toFriendlyError(err));
      setSaving(false);
    }
  };

  return (
    <EditFieldModal
      open={open}
      title="Logo da loja"
      description={
        imageSrc
          ? "Arraste a foto e use o zoom pra enquadrar."
          : "Escolha uma imagem quadrada de pelo menos 200×200 pixels."
      }
      onClose={onClose}
      successState={success}
    >
      {!imageSrc && (
        <div className="logo-upload-empty">
          <IconeDuo nome="camera" tamanho={48} />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void onFileSelected(e)}
            style={{ display: "none" }}
          />
          <Button
            variant="primary"
            onClick={escolher}
            disabled={saving || abrindo}
            loading={abrindo}
          >
            {abrindo ? "Abrindo a foto..." : "Escolher foto"}
          </Button>
        </div>
      )}

      {imageSrc && (
        <>
          <div className="logo-crop-area">
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="rect"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          </div>

          <div className="logo-crop-controls">
            <label htmlFor="zoom-range" className="logo-crop-label">
              Zoom
            </label>
            <input
              id="zoom-range"
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              disabled={saving}
              className="logo-crop-range"
            />
          </div>
        </>
      )}

      {error && <AvisoErro key={error}>{error}</AvisoErro>}

      <div className="edit-modal-foot">
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Cancelar
        </Button>
        {imageSrc && (
          <>
            <Button
              variant="ghost"
              onClick={() => {
                trocarImagem(null);
                setError(null);
              }}
              disabled={saving}
            >
              Trocar imagem
            </Button>
            <Button
              variant="primary"
              onClick={onSave}
              disabled={!croppedAreaPixels || saving}
              loading={saving}
            >
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </>
        )}
      </div>
    </EditFieldModal>
  );
}

/**
 * Extrai a região cropada da imagem como Blob JPEG.
 * Backend re-processa pra WebP 400x400.
 */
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
