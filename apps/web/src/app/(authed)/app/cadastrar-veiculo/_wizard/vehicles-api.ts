/**
 * lib/vehicles-api.ts
 *
 * Cria veículo via multipart (dados JSON + fotos).
 * Usa fetch direto (não apiFetch) porque envia FormData, não JSON.
 */
import type {
  ApproveVehicleRequest,
  ApproveVehicleResponse,
  ListVehiclesResponse,
  RemoveVehicleResponse,
  SetVehicleStatusResponse,
} from "@radar/types";

import { apiFetch, tokenStorage } from "@/lib/api";
import { comprimirFotos } from "@/lib/comprimir-foto";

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
  photos: string[];
  status: string;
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
  ): Promise<{ id: string; photos: string[] }> {
    const fd = new FormData();
    fd.append("data", JSON.stringify({ ...payload, photoOrder }));
    // fotos menores antes de enviar (a API na Vercel aceita até 4,5 MB por envio)
    for (const photo of await comprimirFotos(newPhotos)) {
      fd.append("photos", photo, photo.name);
    }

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

  async create(payload: CreateVehiclePayload, photos: File[]): Promise<CreateVehicleResult> {
    const fd = new FormData();
    fd.append("data", JSON.stringify(payload));
    // fotos menores antes de enviar (a API na Vercel aceita até 4,5 MB por envio)
    for (const photo of await comprimirFotos(photos)) {
      fd.append("photos", photo, photo.name);
    }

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
