/**
 * lib/vehicles-api.ts
 *
 * Cria veículo via multipart (dados JSON + fotos).
 * Usa fetch direto (não apiFetch) porque envia FormData, não JSON.
 * Fotos (12/12/2026, até 30 por carro): sobem antes, em lotes de até 6 / 3,5 MB pelo POST /vehicles/photos
 *   (a API na Vercel aceita 4,5 MB por envio); o cadastro e a edição mandam só as URLs.
 */
import type {
  ApproveVehicleRequest,
  ApproveVehicleResponse,
  ListVehiclesResponse,
  RemoveVehicleResponse,
  SetVehicleStatusResponse,
} from "@radar/types";

import { apiFetch, tokenStorage } from "@/lib/api";
import { comprimirFoto } from "@/lib/comprimir-foto";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export interface CreateVehiclePayload {
  brand: string;
  model: string;
  version: string;
  year: number;
  yearModel: number;
  km: number;
  fuel: string;
  transm: string;
  color: string;
  colorHex: string;
  plate?: string;
  /** Opcional (10/12/2026): sem ela, a API põe a do nome do modelo da FIPE ou deixa vazia. */
  category?: string;
  /** Preço de venda (centavos): só o dono da loja manda (o do funcionário a API ignora). */
  price?: number;
  /** Preço do cliente (centavos): o que o dono do carro pede. */
  clientPrice: number;
  fipe: number; // centavos
  /** A API ignora (10/12/2026): o local do carro é o da loja. */
  city?: string;
  state?: string;
  optionals: string[];
  obs?: string;
  /** Avaliação (10/12/2026): os gastos do carro; vazio apaga na edição. */
  expensesNote?: string;
  /** Ficha (12/12/2026): único dono. */
  singleOwner?: boolean;
  /** Ficha (12/12/2026): "Revisado na concessionária até", em km (null = não informado). */
  dealerServiceKm?: number | null;
}

export interface CreateVehicleResult {
  id: string;
  status: string;
  photos: string[];
}

export interface VehicleEditData {
  id: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  yearModel: number;
  km: number;
  fuel: string;
  transm: string;
  color: string;
  colorHex: string;
  plate: string | null;
  category: string;
  /** Preço de venda: null pro funcionário (só o dono da loja recebe). */
  price: number | null;
  clientPrice: number | null;
  fipe: number;
  city: string;
  state: string;
  optionals: string[];
  obs: string | null;
  /** Avaliação (10/12/2026): os gastos do carro (só a loja recebe). */
  expensesNote: string | null;
  delivery: boolean;
  /** Ficha (12/12/2026). */
  singleOwner: boolean;
  dealerServiceKm: number | null;
  photos: string[];
  status: string;
}

/** Progresso do envio das fotos (12/12/2026): quantas já subiram, de quantas. */
export type ProgressoFotos = (feitas: number, total: number) => void;

/** Um envio: até 6 fotos e até 3,5 MB (a API na Vercel aceita 4,5 MB por envio). */
const FOTOS_POR_ENVIO = 6;
const BYTES_POR_ENVIO = 3.5 * 1024 * 1024;

async function enviarLote(fotos: File[]): Promise<string[]> {
  const fd = new FormData();
  for (const foto of fotos) fd.append("photos", foto, foto.name);
  const token = tokenStorage.get();
  const res = await fetch(`${API_URL}/api/v1/vehicles/photos`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: fd,
  });
  if (!res.ok) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = { code: "UNKNOWN", message: "Falha ao enviar as fotos." };
    }
    throw body;
  }
  return ((await res.json()) as { urls: string[] }).urls;
}

/** Sobe as fotos novas em lotes (cada uma menor antes) e devolve as URLs na mesma ordem. */
export async function subirFotos(fotos: File[], onProgresso?: ProgressoFotos): Promise<string[]> {
  if (fotos.length === 0) return [];
  const urls: string[] = [];
  let lote: File[] = [];
  let bytes = 0;
  onProgresso?.(0, fotos.length);
  const enviar = async (): Promise<void> => {
    if (lote.length === 0) return;
    urls.push(...(await enviarLote(lote)));
    onProgresso?.(urls.length, fotos.length);
    lote = [];
    bytes = 0;
  };
  // uma foto por vez (no celular, abrir muitas fotos grandes juntas estoura a memória)
  for (const original of fotos) {
    const foto = await comprimirFoto(original, original.name);
    const cheio =
      lote.length >= FOTOS_POR_ENVIO || (lote.length > 0 && bytes + foto.size > BYTES_POR_ENVIO);
    if (cheio) await enviar();
    lote.push(foto);
    bytes += foto.size;
  }
  await enviar();
  return urls;
}

export const vehiclesApi = {
  async list(): Promise<ListVehiclesResponse> {
    return apiFetch<ListVehiclesResponse>("/vehicles", { method: "GET" });
  },

  /** Publica o carro do funcionário com o preço de venda que o dono escolheu (centavos). */
  async approve(id: string, price: number): Promise<ApproveVehicleResponse> {
    const body: ApproveVehicleRequest = { price };
    return apiFetch<ApproveVehicleResponse>(`/vehicles/${id}/approve`, {
      method: "POST",
      body,
    });
  },

  async setStatus(
    id: string,
    action: "pause" | "activate" | "sell" | "unsell",
  ): Promise<SetVehicleStatusResponse> {
    return apiFetch<SetVehicleStatusResponse>(`/vehicles/${id}/status`, {
      method: "PATCH",
      body: { action },
    });
  },

  async remove(id: string): Promise<RemoveVehicleResponse> {
    return apiFetch<RemoveVehicleResponse>(`/vehicles/${id}`, {
      method: "DELETE",
    });
  },

  async findOne(id: string): Promise<VehicleEditData> {
    return apiFetch<VehicleEditData>(`/vehicles/${id}`, { method: "GET" });
  },

  async update(
    id: string,
    payload: CreateVehiclePayload,
    photoOrder: string[],
    newPhotos: File[],
    onProgresso?: ProgressoFotos,
  ): Promise<{ id: string; photos: string[] }> {
    // as fotos novas sobem antes (em lotes); na ordem, cada "new:N" vira a URL da foto N
    const novas = await subirFotos(newPhotos, onProgresso);
    const ordem = photoOrder.map((item) =>
      item.startsWith("new:") ? (novas[Number(item.slice(4))] ?? item) : item,
    );
    const fd = new FormData();
    fd.append("data", JSON.stringify({ ...payload, photoOrder: ordem }));

    const token = tokenStorage.get();
    const res = await fetch(`${API_URL}/api/v1/vehicles/${id}`, {
      method: "PATCH",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });

    if (!res.ok) {
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        body = { code: "UNKNOWN", message: "Falha ao atualizar veículo." };
      }
      throw body;
    }

    return (await res.json()) as { id: string; photos: string[] };
  },

  async create(
    payload: CreateVehiclePayload,
    photos: File[],
    onProgresso?: ProgressoFotos,
  ): Promise<CreateVehicleResult> {
    // as fotos sobem antes (em lotes); o cadastro leva só as URLs
    const photoUrls = await subirFotos(photos, onProgresso);
    const fd = new FormData();
    fd.append("data", JSON.stringify({ ...payload, photoUrls }));

    const token = tokenStorage.get();
    const res = await fetch(`${API_URL}/api/v1/vehicles`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });

    if (!res.ok) {
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        body = { code: "UNKNOWN", message: "Falha ao cadastrar veículo." };
      }
      throw body;
    }

    return (await res.json()) as CreateVehicleResult;
  },
};
