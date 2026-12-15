/**
 * /app/cadastrar-veiculo — hospeda o VehicleWizard.
 *
 * Modo cadastro: cria o veículo (vehiclesApi.create).
 * Modo edição (?id=...): carrega o veículo, pré-preenche o wizard e atualiza
 * (vehiclesApi.update), montando o photoOrder a partir das fotos (URLs + novas).
 *
 * Herda cidade/UF da loja do usuário (via stores-api) no modo cadastro.
 */
"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";
import { useAuthStore } from "@/stores/auth.store";

import { VehicleWizard } from "./_wizard/VehicleWizard";
import { BLANK_VEHICLE_FORM, type VehicleFormState } from "./_wizard/form-state";
import { centsToReais, reaisToCents } from "./_wizard/helpers";
import {
  vehiclesApi,
  type CreateVehiclePayload,
  type VehicleEditData,
} from "./_wizard/vehicles-api";

/** Monta o payload (form -> API) compartilhado por create e update. */
function buildPayload(form: VehicleFormState, donoDoPreco: boolean): CreateVehiclePayload {
  // dois preços (10/12/2026): o do cliente sempre; o de venda só o dono da loja manda
  const priceCents = typeof form.priceReais === "number" ? reaisToCents(form.priceReais) : 0;
  const clientCents =
    typeof form.clientPriceReais === "number" ? reaisToCents(form.clientPriceReais) : 0;
  return {
    brand: form.brandName,
    model: form.modelName,
    version: form.yearName || form.modelName,
    year: form.year,
    yearModel: form.yearModel,
    km: typeof form.km === "number" ? form.km : 0,
    fuel: form.fuel,
    transm: form.transm,
    color: form.color,
    colorHex: form.colorHex,
    plate: form.plate || undefined,
    category: form.category || undefined,
    price: donoDoPreco && priceCents > 0 ? priceCents : undefined,
    clientPrice: clientCents,
    fipe: form.fipeCents,
    // o local é o da loja (a API ignora estes; 10/12/2026)
    city: form.city || undefined,
    state: form.state || undefined,
    optionals: form.optionals,
    obs: form.obs || undefined,
    expensesNote: form.expensesNote.trim(),
    // ficha (12/12/2026)
    singleOwner: form.singleOwner,
    dealerServiceKm: typeof form.dealerServiceKm === "number" ? form.dealerServiceKm : null,
  };
}

/** Converte o veículo carregado da API para o estado do formulário. */
function editDataToForm(v: VehicleEditData): VehicleFormState {
  return {
    ...BLANK_VEHICLE_FORM,
    brandName: v.brand,
    modelName: v.model,
    yearName: v.version,
    year: v.year,
    yearModel: v.yearModel,
    category: v.category,
    fuel: v.fuel,
    transm: v.transm,
    color: v.color,
    colorHex: v.colorHex,
    km: v.km,
    plate: v.plate ?? "",
    state: v.state,
    city: v.city,
    fipeCents: v.fipe,
    priceReais: v.price !== null ? centsToReais(v.price) : "",
    clientPriceReais: v.clientPrice !== null ? centsToReais(v.clientPrice) : "",
    optionals: v.optionals,
    delivery: v.delivery,
    obs: v.obs ?? "",
    expensesNote: v.expensesNote ?? "",
    singleOwner: v.singleOwner ?? false,
    dealerServiceKm: v.dealerServiceKm ?? "",
    photos: v.photos,
  };
}

export default function CadastrarVeiculoPage(): JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const papel = useAuthStore((st) => st.user?.role);
  // dono, gestor (11/12/2026) e admin cuidam do preço de venda
  const donoDoPreco = papel === "lojista" || papel === "gestor" || papel === "admin";
  const [storeCity, setStoreCity] = useState<string>();
  // a entrega é automática (a loja tem freteiro): só pra prévia do card (10/12/2026)
  const [temFrete, setTemFrete] = useState(false);
  useEffect(() => {
    storesApi
      .listarFretes()
      .then((r) => setTemFrete(r.fretes.length > 0))
      .catch(() => setTemFrete(false));
  }, []);
  const [storeState, setStoreState] = useState<string>();
  // fotos subindo (12/12/2026): quantas já foram, de quantas
  const [envioFotos, setEnvioFotos] = useState<{ feitas: number; total: number } | null>(null);

  // Modo edição: carrega o veículo.
  const [editForm, setEditForm] = useState<VehicleFormState | null>(null);
  const [editPhotos, setEditPhotos] = useState<string[]>([]);
  const [loadingEdit, setLoadingEdit] = useState(!!editId);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoadingEdit(true);
    vehiclesApi
      .findOne(editId)
      .then((v) => {
        if (!active) return;
        setEditForm(editDataToForm(v));
        setEditPhotos(v.photos);
      })
      .catch((e: unknown) => {
        // o motivo da API (ex.: funcionário abrindo carro que outra pessoa cadastrou → "Você não tem
        // permissão para editar este veículo.", 10/12/2026); sem motivo, o aviso de sempre
        if (active)
          setEditError(toFriendlyError(e) || "Não foi possível carregar o veículo para edição.");
      })
      .finally(() => {
        if (active) setLoadingEdit(false);
      });
    return () => {
      active = false;
    };
  }, [editId]);

  // Cadastro novo: herda cidade/UF da loja.
  useEffect(() => {
    if (editId) return;
    storesApi
      .resumo()
      .then((res) => {
        setStoreCity(res.store.city);
        setStoreState(res.store.state);
      })
      .catch(() => {
        /* a prévia fica sem a cidade; a API põe a da loja no carro de qualquer jeito */
      });
  }, [editId]);

  const handleComplete = async (
    form: VehicleFormState,
    photos: (File | string)[],
  ): Promise<void> => {
    const payload = buildPayload(form, donoDoPreco);

    // Separa o array misto em: ordem (URLs ou "new:N") + arquivos novos.
    const photoOrder: string[] = [];
    const newPhotos: File[] = [];
    for (const item of photos) {
      if (typeof item === "string") {
        photoOrder.push(item); // URL existente
      } else {
        photoOrder.push(`new:${newPhotos.length}`);
        newPhotos.push(item);
      }
    }

    // as fotos sobem antes, em lotes (até 30; 12/12/2026): o botão mostra quantas já foram
    const progresso = (feitas: number, total: number): void => setEnvioFotos({ feitas, total });
    try {
      if (editId) {
        await vehiclesApi.update(editId, payload, photoOrder, newPhotos, progresso);
      } else {
        await vehiclesApi.create(payload, newPhotos, progresso);
      }
    } catch (e) {
      // o motivo em português ("Uma das fotos não abriu", "Sem conexão"…) em vez de "Algo deu errado" pra tudo
      throw new Error(toFriendlyError(e));
    } finally {
      setEnvioFotos(null);
    }
    // quem abre Meus veículos depois é o próprio cadastro (useVoltarDoCelular)
  };

  // Edição: enquanto o carro carrega (ou se não carregar), a tela já tem o título e o voltar.
  if (editId && (loadingEdit || editError)) {
    return (
      <div className="cad">
        <div className="cad-topo">
          <button
            type="button"
            className="cad-voltar"
            onClick={() => router.push("/app/meus-veiculos")}
          >
            Voltar pra Meus veículos
          </button>
        </div>
        <h1 className="pn-h1">Editar veículo</h1>
        {editError ? (
          <p className="cad-erro" role="alert">
            {editError}
          </p>
        ) : (
          <p className="cad-carregando" role="status">
            Carregando o carro…
          </p>
        )}
      </div>
    );
  }

  return (
    <VehicleWizard
      storeCity={storeCity}
      storeState={storeState}
      temFrete={temFrete}
      mode={editId ? "edit" : "create"}
      initialForm={editForm ?? undefined}
      initialPhotoUrls={editId ? editPhotos : undefined}
      onSair={() => router.replace("/app/meus-veiculos")}
      onComplete={handleComplete}
      envioFotos={envioFotos}
    />
  );
}
