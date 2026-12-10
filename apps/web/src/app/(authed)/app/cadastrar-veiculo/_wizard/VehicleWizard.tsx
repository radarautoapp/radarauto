/**
 * VehicleWizard — o cadastro de veículo no visual da Flashcar ("A · Passo a passo com prévia",
 * escolhido no quadro em 08/12, com o velocímetro do preço).
 *
 * Tela: voltar pra Meus veículos, título, os passos em pílulas (os feitos voltam com um toque), o
 * passo num cartão branco com a pergunta grande e, no computador, a prévia ao vivo do card do Radar
 * do lado. Barra presa embaixo: Voltar · Rascunho salvo · Continuar / Publicar anúncio.
 * Sem subtítulos (regra de 08/12).
 *
 * Mecânica: useWizard (@radar/ui). Ordem: começa pelas FOTOS (a prévia já nasce com a capa),
 * depois marca → ANO-MODELO → modelo → categoria → ficha → local → opcionais → preço.
 * FIPE real (marcas do nosso banco; anos/modelos/versões/preço via FipeService):
 *  - Anos da marca: GET /fipe/marcas/:code/anos (fallback: WZ_YEARS estático)
 *  - Modelos do ano: GET /fipe/marcas/:code/anos/:year/modelos
 *    (fallback: lista completa da marca, se a rota do filtro falhar)
 *  - Motorização: resolvida sozinha (melhor variante FIPE do ano digitado;
 *    combustível corrigido nas especificações re-busca o preço da variante).
 *
 * Autosave do formulário em localStorage (draft v2); as fotos ficam só na memória.
 * Preço recomendado via backend. Termos aceitos no último passo.
 */
"use client";

import { Check, ImagePlus, Plus, Truck, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import type { Brand, CityItem, FipeBrandYear, StateItem } from "@radar/types";
import { useWizard } from "@radar/ui";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { apelidoModelo } from "@/lib/apelido-modelo";
import { brandsApi } from "@/lib/brands-api";
import { fipeApi } from "@/lib/fipe-api";
import { pricingApi } from "@/lib/pricing-api";
import { locationsApi } from "@/lib/locations-api";
import { useAuthStore } from "@/stores/auth.store";

import { FipeCombobox, type FipeOption } from "./components/FipeCombobox";
import { PhotoCropperModal } from "./PhotoCropperModal";
import { KmInput } from "./components/MoneyKmInput";
import {
  BLANK_VEHICLE_FORM,
  clearDraft,
  loadDraft,
  saveDraft,
  type VehicleFormState,
} from "./form-state";
import {
  CATEGORIES,
  COLORS,
  FIPE_ZERO_KM_YEAR,
  FUELS,
  inferCategory,
  inferFuel,
  inferTransm,
  OPTIONALS_ALL,
  reaisToCents,
  TRANSMISSIONS,
  WZ_YEARS,
} from "./helpers";
import { PassoPreco, type Recomendado } from "./PassoPreco";
import { PreviaAnuncio } from "./PreviaAnuncio";

/** Rótulo curto (as pílulas) e a pergunta grande de cada passo. Sem subtítulo. */
const PASSOS: Record<StepKey, { rotulo: string; pergunta: string }> = {
  photos: { rotulo: "Fotos", pergunta: "Fotos do carro" },
  brand: { rotulo: "Marca", pergunta: "Qual a marca?" },
  year: { rotulo: "Ano", pergunta: "Qual o ano-modelo?" },
  model: { rotulo: "Modelo", pergunta: "Qual o modelo?" },
  category: { rotulo: "Categoria", pergunta: "Qual a categoria?" },
  specs: { rotulo: "Ficha", pergunta: "Ficha técnica" },
  location: { rotulo: "Local", pergunta: "Onde o carro está?" },
  optionals: { rotulo: "Opcionais", pergunta: "Opcionais e entrega" },
  price: { rotulo: "Preço", pergunta: "Quanto você quer pelo carro?" },
};

type StepKey =
  | "brand"
  | "year"
  | "model"
  | "category"
  | "specs"
  | "location"
  | "price"
  | "optionals"
  | "photos";

// Começa pelas fotos: a prévia do card já nasce com a capa (tela A, 08/12).
const STEP_KEYS: StepKey[] = [
  "photos",
  "brand",
  "year",
  "model",
  "category",
  "specs",
  "location",
  "optionals",
  "price",
];

export interface VehicleWizardProps {
  /** Estado inicial do formulário (modo edição). */
  initialForm?: VehicleFormState;
  /** URLs das fotos já existentes (modo edição). */
  initialPhotoUrls?: string[];
  /** "create" (padrão) ou "edit". */
  mode?: "create" | "edit";
  /** Cidade/UF da loja (herdadas como default na localização) */
  storeCity?: string;
  storeState?: string;
  onCancel: () => void;
  onComplete: (form: VehicleFormState, photos: (File | string)[]) => Promise<void>;
}

export function VehicleWizard({
  storeCity,
  storeState,
  onCancel,
  onComplete,
  initialForm,
  initialPhotoUrls,
  mode = "create",
}: VehicleWizardProps): JSX.Element {
  const [form, setForm] = useState<VehicleFormState>(() => {
    if (initialForm) return initialForm;
    const draft = loadDraft();
    if (draft) return draft;
    return {
      ...BLANK_VEHICLE_FORM,
      city: storeCity ?? "",
      state: storeState ?? "",
    };
  });

  // Dois preços (10/12/2026): o dono da loja (lojista/admin) digita o do cliente e o de venda; o
  // funcionário só o do cliente (o de venda ele nem vê).
  const papel = useAuthStore((st) => st.user?.role);
  const donoDoPreco = papel === "lojista" || papel === "admin";

  const set = <K extends keyof VehicleFormState>(key: K, value: VehicleFormState[K]): void =>
    setForm((p) => ({ ...p, [key]: value }));

  /** Ano usado pra filtrar os modelos na FIPE (0 = não escolhido; 32000 = 0 km). */
  const yearFilter = form.fipeYearFilter ?? 0;

  // A loja chega depois (busca assíncrona na página): herda cidade/UF se o formulário ainda não tem.
  useEffect(() => {
    if (mode === "edit" || !storeState) return;
    setForm((p) => (p.state || p.city ? p : { ...p, state: storeState, city: storeCity ?? "" }));
  }, [storeCity, storeState, mode]);

  // Autosave a cada mudança (só no cadastro novo; edição não usa draft).
  useEffect(() => {
    if (mode === "edit") return;
    saveDraft(form);
  }, [form, mode]);

  // ---- Dados externos ----
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandsLoading, setBrandsLoading] = useState(true);
  const [brandSearch, setBrandSearch] = useState("");

  const [brandYears, setBrandYears] = useState<FipeBrandYear[]>([]);
  const [brandYearsLoading, setBrandYearsLoading] = useState(false);
  /** Texto digitado no input de ano-modelo (pré-preenchido ao restaurar draft). */
  const [yearInput, setYearInput] = useState<string>(() =>
    form.yearModel ? String(form.yearModel) : "",
  );

  const [models, setModels] = useState<FipeOption[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsFallback, setModelsFallback] = useState(false);

  const [years, setYears] = useState<FipeOption[]>([]);
  const [yearsLoading, setYearsLoading] = useState(false);

  const [states, setStates] = useState<StateItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(false);

  const [fipeLoading, setFipeLoading] = useState(false);

  // Fotos: ficam como File[] no estado (NAO no autosave/localStorage).
  // Em edição, item pode ser URL existente (string) ou File novo.
  const [photoFiles, setPhotoFiles] = useState<(File | string)[]>(() => initialPhotoUrls ?? []);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>(() => initialPhotoUrls ?? []);
  const [cropperSrc, setCropperSrc] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recommended, setRecommended] = useState<Recomendado | null>(null);

  // Carrega marcas (1x)
  useEffect(() => {
    let active = true;
    brandsApi
      .list()
      .then((res) => {
        if (active) setBrands(res.brands);
      })
      .catch(() => {
        /* silencioso; grid fica vazio */
      })
      .finally(() => {
        if (active) setBrandsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Carrega estados (1x)
  useEffect(() => {
    locationsApi
      .states()
      .then((res) => setStates(res.states))
      .catch(() => setStates([]));
  }, []);

  // Carrega os anos disponíveis da marca (novo step de Ano).
  // Se a rota falhar (FIPE oficial fora do ar), cai pra lista estática.
  useEffect(() => {
    if (!form.brandCode) {
      setBrandYears([]);
      return;
    }
    let active = true;
    setBrandYearsLoading(true);
    fipeApi
      .brandYears(form.brandCode)
      .then((res) => {
        if (active) setBrandYears(res.years);
      })
      .catch(() => {
        if (active) setBrandYears(WZ_YEARS.map((y) => ({ year: y, label: String(y) })));
      })
      .finally(() => {
        if (active) setBrandYearsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [form.brandCode]);

  // Carrega modelos filtrados por marca + ano escolhido.
  // Se a rota do filtro falhar (FIPE oficial fora do ar), cai pra lista
  // completa de modelos da marca — o wizard nunca trava aqui.
  useEffect(() => {
    if (!form.brandCode || !yearFilter) {
      setModels([]);
      return;
    }
    let active = true;
    setModelsLoading(true);
    setModelsFallback(false);
    fipeApi
      .modelsByYear(form.brandCode, yearFilter)
      .then((res) => {
        if (active) setModels(res.models.map((m) => ({ code: m.code, name: m.name })));
      })
      .catch(() =>
        fipeApi
          .models(form.brandCode)
          .then((res) => {
            if (active) {
              setModels(res.models.map((m) => ({ code: m.code, name: m.name })));
              setModelsFallback(true);
            }
          })
          .catch(() => {
            if (active) setModels([]);
          }),
      )
      .finally(() => {
        if (active) setModelsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [form.brandCode, yearFilter]);

  // Carrega anos/versões quando o modelo muda
  useEffect(() => {
    if (!form.brandCode || !form.modelCode) {
      setYears([]);
      return;
    }
    let active = true;
    setYearsLoading(true);
    fipeApi
      .years(form.brandCode, form.modelCode)
      .then((res) => {
        if (active) setYears(res.years.map((y) => ({ code: y.code, name: y.name })));
      })
      .catch(() => {
        if (active) setYears([]);
      })
      .finally(() => {
        if (active) setYearsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [form.brandCode, form.modelCode]);

  // Carrega TODAS as cidades do estado (1x quando o estado muda).
  // Filtro é local no combobox — sem busca por tecla (evita perda de foco).
  useEffect(() => {
    if (!form.state) {
      setCities([]);
      return;
    }
    setCitiesLoading(true);
    locationsApi
      .cities(form.state)
      .then((res) => setCities(res.cities))
      .catch(() => setCities([]))
      .finally(() => setCitiesLoading(false));
  }, [form.state]);

  // ---- Fotos ----
  const onPhotoPicked = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (photoFiles.length >= 8) return;
    const reader = new FileReader();
    reader.addEventListener("load", () => setCropperSrc(reader.result as string));
    reader.readAsDataURL(file);
  };

  const onCropConfirm = (blob: Blob): void => {
    const file = new File([blob], `foto-${Date.now()}.jpg`, { type: "image/jpeg" });
    const preview = URL.createObjectURL(blob);
    setPhotoFiles((prev) => [...prev, file]);
    setPhotoPreviews((prev) => [...prev, preview]);
    setCropperSrc(null);
  };

  const removePhoto = (index: number): void => {
    setPhotoFiles((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviews((prev) => {
      const url = prev[index];
      // Só revoga objectURL de foto nova (blob:); URLs existentes (http) são reais.
      if (url && url.startsWith("blob:")) URL.revokeObjectURL(url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const reorderPhotos = (from: number, to: number): void => {
    if (from === to) return;
    setPhotoFiles((prev) => {
      const next = [...prev];
      const [m] = next.splice(from, 1);
      next.splice(to, 0, m!);
      return next;
    });
    setPhotoPreviews((prev) => {
      const next = [...prev];
      const [m] = next.splice(from, 1);
      next.splice(to, 0, m!);
      return next;
    });
  };

  // ---- Validação por step ----
  // FIPE sem variantes pro modelo (erro/vazio): não trava o Continuar —
  // o step de preço já lida com fipeCents = 0 (preço manual).
  const fipeUnavailable = !!form.modelCode && !yearsLoading && years.length === 0;

  const validateStep = (key: StepKey): boolean => {
    switch (key) {
      case "brand":
        return !!form.brandCode;
      case "year":
        return !!yearFilter && !!form.year && !!form.yearModel;
      case "model":
        // modelo + motorização resolvidos juntos (auto quando só há uma)
        return !!form.modelCode && (!!form.yearCode || fipeUnavailable);
      case "category":
        return !!form.category;
      case "specs":
        return !!form.fuel && !!form.color && form.km !== "";
      case "location":
        return !!form.state && !!form.city.trim();
      case "price": {
        const cliente = typeof form.clientPriceReais === "number" && form.clientPriceReais > 0;
        const venda = typeof form.priceReais === "number" && form.priceReais > 0;
        return donoDoPreco ? cliente && venda : cliente;
      }
      case "optionals":
        return true;
      case "photos":
        return photoFiles.length >= 1;
      default:
        return false;
    }
  };

  // Anos válidos da marca (validação do input) + faixa exibida.
  const availableYearSet = useMemo(() => new Set(brandYears.map((y) => y.year)), [brandYears]);
  const yearRange = useMemo(() => {
    const ys = brandYears.map((y) => y.year).filter((y) => y !== FIPE_ZERO_KM_YEAR);
    if (ys.length === 0) return null;
    return { min: Math.min(...ys), max: Math.max(...ys) };
  }, [brandYears]);
  const typedInvalid = yearInput.length === 4 && !availableYearSet.has(parseInt(yearInput, 10));

  // Aplica o ano-modelo digitado. Na FIPE o "ano" É o ano-modelo, então o
  // filtro usa o valor direto; a fabricação (year) espelha por simplicidade.
  const applyYear = (fipeYear: number): void => {
    setForm((p) => ({
      ...p,
      fipeYearFilter: fipeYear,
      year: fipeYear, // fabricação espelha o ano-modelo (sem passo próprio)
      yearModel: fipeYear,
      // reset cascata (modelo/versão dependem do ano)
      modelCode: "",
      modelName: "",
      yearCode: "",
      yearName: "",
      fipeCents: 0,
    }));
  };

  const resetYear = (): void => {
    setForm((p) =>
      p.fipeYearFilter || p.year
        ? {
            ...p,
            fipeYearFilter: 0,
            year: 0,
            yearModel: 0,
            modelCode: "",
            modelName: "",
            yearCode: "",
            yearName: "",
            fipeCents: 0,
          }
        : p,
    );
  };

  const onYearInput = (raw: string): void => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    setYearInput(digits);
    if (digits.length === 4) {
      const y = parseInt(digits, 10);
      if (availableYearSet.has(y)) {
        applyYear(y);
        return;
      }
    }
    resetYear(); // incompleto ou fora da faixa: trava o Continuar
  };

  // Se os anos da marca chegarem depois do usuário já ter digitado
  // (rede lenta), valida o input sem exigir redigitação.
  useEffect(() => {
    if (yearInput.length !== 4) return;
    const y = parseInt(yearInput, 10);
    if (availableYearSet.has(y) && yearFilter !== y) applyYear(y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableYearSet]);

  // Busca preço FIPE ao escolher a versão (ano FIPE = versão/combustível).
  // year/yearModel NÃO são tocados aqui — já foram definidos no step de Ano.
  const onPickFipeYear = async (opt: FipeOption | null): Promise<void> => {
    if (!opt) {
      set("yearCode", "");
      set("yearName", "");
      return;
    }
    set("yearCode", opt.code);
    set("yearName", opt.name);
    // infere câmbio/combustível pelo nome
    set("transm", inferTransm(form.modelName + " " + opt.name));
    set("fuel", inferFuel(form.modelName + " " + opt.name));
    // busca preço FIPE
    setFipeLoading(true);
    try {
      const res = await fipeApi.price(form.brandCode, form.modelCode, opt.code);
      set("fipeCents", res.price.priceCents);
    } catch {
      // se falhar, mantém sem fipe (usuário digita preço manual)
      set("fipeCents", 0);
    } finally {
      setFipeLoading(false);
    }
    // infere categoria
    if (!form.category) {
      const cat = inferCategory(form.modelName);
      if (cat) set("category", cat);
    }
  };

  /** Sufixo FIPE por combustível (pra casar a variante certa). */
  const FUEL_SUFFIX: Record<string, string> = {
    Flex: "5",
    Gasolina: "1",
    Diesel: "3",
    Elétrico: "4",
    Etanol: "2",
  };
  const FUEL_PREF = ["5", "1", "3", "2", "4"];

  // Melhor variante FIPE pro ano-modelo digitado (ano mais próximo primeiro,
  // combustível pela preferência) — mesma regra do step antigo, agora invisível.
  const pickBestVariant = (opts: FipeOption[]): FipeOption | null => {
    const score = (o: FipeOption): [number, number] => {
      const [y, f] = o.code.split("-");
      const dist = Math.abs(parseInt(y ?? "0", 10) - (yearFilter || 0));
      const pref = FUEL_PREF.indexOf(f ?? "");
      return [dist, pref === -1 ? 99 : pref];
    };
    return (
      [...opts].sort((a, b) => {
        const [da, pa] = score(a);
        const [db, pb] = score(b);
        return da - db || pa - pb;
      })[0] ?? null
    );
  };

  // Resolve a motorização sozinho assim que as variantes chegam (sem UI).
  useEffect(() => {
    if (yearsLoading || form.yearCode || years.length === 0) return;
    void onPickFipeYear(pickBestVariant(years));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [years, yearsLoading, form.yearCode]);

  // Combustível corrigido nas especificações: se existir variante FIPE daquele
  // combustível no mesmo ano, re-busca só o preço (não mexe na escolha dele).
  useEffect(() => {
    if (!form.modelCode || !form.yearCode || years.length === 0) return;
    const suffix = FUEL_SUFFIX[form.fuel];
    if (!suffix) return;
    const prefix = (form.yearCode.split("-")[0] ?? "") + "-";
    const target = years.find((y) => y.code.startsWith(prefix) && y.code.endsWith("-" + suffix));
    if (!target || target.code === form.yearCode) return;
    set("yearCode", target.code);
    set("yearName", target.name);
    setFipeLoading(true);
    fipeApi
      .price(form.brandCode, form.modelCode, target.code)
      .then((res) => set("fipeCents", res.price.priceCents))
      .catch(() => set("fipeCents", 0))
      .finally(() => setFipeLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.fuel]);

  // Em edição, só permite alterar fotos, opcionais e preço (o restante define
  // o veículo e é imutável). No cadastro, usa o fluxo completo.
  const stepKeys: StepKey[] = mode === "edit" ? ["photos", "optionals", "price"] : STEP_KEYS;

  // Busca preço recomendado ao entrar no step de preço
  const wizard = useWizard<StepKey>({
    steps: stepKeys,
    validateStep,
    onComplete: async () => {
      await onComplete(form, photoFiles);
      clearDraft();
    },
  });

  useEffect(() => {
    if (wizard.currentStep === "price" && form.fipeCents > 0 && !recommended) {
      setRecLoading(true);
      pricingApi
        .recommend({
          fipeCents: form.fipeCents,
          brand: form.brandName,
          model: form.modelName,
          category: form.category,
          year: form.year,
          optionals: form.optionals,
        })
        .then((res) =>
          setRecommended({
            priceCents: res.priceCents,
            diffPercent: res.diffPercent,
            source: res.source,
            sampleSize: res.sampleSize,
          }),
        )
        .catch(() => setRecommended(null))
        .finally(() => setRecLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wizard.currentStep, form.fipeCents]);

  const stepIndex = wizard.stepIndex;
  const isLast = wizard.isLastStep;

  // a prévia mostra o que o comprador vai ver: o preço de venda, que é do dono da loja (pro
  // funcionário ela fica com "R$ —": o preço do cliente não é o que o comprador vê)
  const priceCents =
    donoDoPreco && typeof form.priceReais === "number" ? reaisToCents(form.priceReais) : 0;

  // O botão do fim diz o que acontece: funcionário manda pro lojista aprovar (o anúncio fica
  // "Aguardando"); lojista e admin publicam direto (regra do backend, vehicles.service).
  const rotuloFinal =
    mode === "edit"
      ? "Salvar alterações"
      : papel === "funcionario"
        ? "Enviar pra aprovação"
        : "Publicar anúncio";
  const rotuloOcupado =
    mode === "edit" ? "Salvando…" : papel === "funcionario" ? "Enviando…" : "Publicando…";

  // As pílulas dos passos rolam de lado no celular: mantém a do passo atual à vista.
  const trilhaRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const trilha = trilhaRef.current;
    const atual = trilha?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!trilha || !atual) return;
    trilha.scrollLeft = atual.offsetLeft - (trilha.clientWidth - atual.offsetWidth) / 2;
  }, [stepIndex]);

  const toggleOpt = (o: string): void =>
    setForm((p) => ({
      ...p,
      optionals: p.optionals.includes(o) ? p.optionals.filter((x) => x !== o) : [...p.optionals, o],
    }));

  // Busca no backend com debounce: sem texto = grid com logo;
  // com texto = busca todas (alcança marcas raras sem logo).
  useEffect(() => {
    const q = brandSearch.trim();
    const handle = setTimeout(
      () => {
        brandsApi
          .list(q || undefined)
          .then((res) => setBrands(res.brands))
          .catch(() => {
            /* mantém lista atual */
          });
      },
      q ? 300 : 0,
    );
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandSearch]);

  const filteredBrands = brands;

  const pergunta =
    wizard.currentStep === "price" && form.modelName
      ? donoDoPreco
        ? `Os preços do ${apelidoModelo(form.modelName)}`
        : `Quanto o cliente pede pelo ${apelidoModelo(form.modelName)}?`
      : PASSOS[wizard.currentStep].pergunta;

  return (
    <div className="cad">
      <div className="cad-topo">
        <button type="button" className="cad-voltar" onClick={onCancel}>
          <SetaEsquerda />
          Meus veículos
        </button>
        <BotaoAvisos className="pn-so-computador" />
      </div>

      <h1 className="pn-h1">{mode === "edit" ? "Editar veículo" : "Cadastrar veículo"}</h1>

      <ol className="cad-passos" ref={trilhaRef} aria-label="Passos do cadastro">
        {stepKeys.map((k, i) => (
          <li key={k}>
            {i < stepIndex ? (
              <button
                type="button"
                className="cad-chip feito"
                onClick={() => wizard.goTo(i, "back")}
                disabled={wizard.busy}
                aria-label={`${PASSOS[k].rotulo}: feito. Voltar pra esse passo`}
              >
                <span className="cad-chip-bola">
                  <Visto />
                </span>
                {PASSOS[k].rotulo}
              </button>
            ) : (
              <span
                className={`cad-chip${i === stepIndex ? " atual" : ""}`}
                aria-current={i === stepIndex ? "step" : undefined}
              >
                <span className="cad-chip-bola">{i + 1}</span>
                {PASSOS[k].rotulo}
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className="cad-corpo">
        <section className="cad-passo" aria-labelledby="cad-pergunta">
          <h2 id="cad-pergunta" className="cad-pergunta">
            {pergunta}
          </h2>

          <div className="cad-anim" key={stepIndex}>
            {/* STEP 0 — MARCA */}
            {wizard.currentStep === "brand" && (
              <div className="card card-p">
                <div className="vwz-search">
                  <input
                    className="inp"
                    placeholder="Buscar marca..."
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                  />
                </div>
                {brandsLoading ? (
                  <div className="muted" style={{ textAlign: "center", padding: 30 }}>
                    Carregando marcas...
                  </div>
                ) : (
                  <div className="vwz-choicegrid">
                    {filteredBrands.map((b) => (
                      <button
                        key={b.id}
                        className={`vwz-choice vwz-brand${form.brandCode === b.fipeCode ? " on" : ""}`}
                        onClick={() => {
                          setForm((p) => ({
                            ...p,
                            brandCode: b.fipeCode,
                            brandName: b.name,
                            brandLogoUrl: b.logoUrl,
                            // reset cascata
                            fipeYearFilter: 0,
                            year: 0,
                            yearModel: 0,
                            modelCode: "",
                            modelName: "",
                            yearCode: "",
                            yearName: "",
                            fipeCents: 0,
                          }));
                          setYearInput("");
                        }}
                      >
                        {b.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img className="vwz-brand-logo" src={b.logoUrl} alt={b.name} />
                        ) : (
                          <span className="vwz-brand-initials">
                            {b.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="vwz-brand-name">{b.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STEP 1 — ANO-MODELO (filtra os modelos na FIPE) */}
            {wizard.currentStep === "year" && (
              <>
                <div className="vwz-year-display">
                  <span className={`vwz-year-slot${form.yearModel ? " filled" : ""}`}>
                    {form.yearModel || "____"}
                  </span>
                </div>
                <div className="card card-p">
                  <span className="micro" style={{ display: "block", marginBottom: 10 }}>
                    Ano-modelo
                  </span>
                  <input
                    className="inp"
                    inputMode="numeric"
                    maxLength={4}
                    autoFocus
                    placeholder={brandYearsLoading ? "Carregando..." : "Ex: 2020"}
                    disabled={brandYearsLoading}
                    value={yearInput}
                    onChange={(e) => onYearInput(e.target.value)}
                  />
                  {typedInvalid ? (
                    <div
                      className="muted"
                      style={{ fontSize: 11.5, marginTop: 8, color: "var(--danger)" }}
                    >
                      A {form.brandName} não tem modelos de {yearInput} na FIPE
                      {yearRange ? ` — disponível de ${yearRange.min} a ${yearRange.max}` : ""}.
                    </div>
                  ) : (
                    yearRange && (
                      <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>
                        Anos disponíveis pra {form.brandName}: {yearRange.min} a {yearRange.max}.
                      </div>
                    )
                  )}
                </div>
              </>
            )}

            {/* STEP 2 — MODELO (filtrado pelo ano; preço FIPE resolve sozinho) */}
            {wizard.currentStep === "model" && (
              <div className="card card-p">
                <label className="lbl">Modelo</label>
                <FipeCombobox
                  options={models}
                  value={form.modelCode}
                  loading={modelsLoading}
                  onSelect={(o) =>
                    setForm((p) => ({
                      ...p,
                      modelCode: o?.code ?? "",
                      modelName: o?.name ?? "",
                      yearCode: "",
                      yearName: "",
                      fipeCents: 0,
                    }))
                  }
                  placeholder="Busque e selecione o modelo"
                  emptyText="Nenhum modelo encontrado"
                />
                {modelsFallback && (
                  <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>
                    Não deu pra filtrar por ano agora: mostrando todos os modelos da{" "}
                    {form.brandName}.
                  </div>
                )}
                {form.modelCode && (yearsLoading || fipeLoading) && (
                  <div className="muted" style={{ fontSize: 12, marginTop: 12 }}>
                    Buscando preço FIPE...
                  </div>
                )}
              </div>
            )}

            {/* STEP 3 — CATEGORIA */}
            {wizard.currentStep === "category" && (
              <div className="card card-p">
                <div className="vwz-choicegrid">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c}
                      className={`vwz-choice${form.category === c ? " on" : ""}`}
                      onClick={() => set("category", c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 4 — ESPECIFICAÇÕES */}
            {wizard.currentStep === "specs" && (
              <div className="card card-p">
                <label className="lbl">Combustível</label>
                <div className="vwz-choicegrid" style={{ marginBottom: 20 }}>
                  {FUELS.map((f) => (
                    <button
                      key={f}
                      className={`vwz-choice${form.fuel === f ? " on" : ""}`}
                      onClick={() => set("fuel", f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <label className="lbl">Câmbio</label>
                <div className="vwz-choicegrid" style={{ marginBottom: 20 }}>
                  {TRANSMISSIONS.map((t) => (
                    <button
                      key={t}
                      className={`vwz-choice${form.transm === t ? " on" : ""}`}
                      onClick={() => set("transm", t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <label className="lbl">Cor</label>
                <div className="vwz-colors" style={{ marginBottom: 20 }}>
                  {COLORS.map((c) => (
                    <button
                      key={c.name}
                      title={c.name}
                      className={`vwz-color${form.color === c.name ? " on" : ""}`}
                      style={{ background: c.hex }}
                      onClick={() => {
                        set("color", c.name);
                        set("colorHex", c.hex);
                      }}
                    />
                  ))}
                </div>
                {form.color && (
                  <div
                    className="muted"
                    style={{ fontSize: 12.5, marginTop: -12, marginBottom: 18 }}
                  >
                    Cor selecionada: <strong style={{ color: "var(--text)" }}>{form.color}</strong>
                  </div>
                )}

                <div className="vwz-fgrid">
                  <div>
                    <label className="lbl">Quilometragem</label>
                    <KmInput value={form.km} onChange={(v) => set("km", v)} placeholder="48.000" />
                  </div>
                  <div>
                    <label className="lbl">Final da placa (opcional)</label>
                    <input
                      className="inp"
                      placeholder="Ex: 7"
                      inputMode="numeric"
                      maxLength={1}
                      value={form.plate}
                      onChange={(e) => set("plate", e.target.value.replace(/\D/g, "").slice(0, 1))}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5 — LOCALIZAÇÃO */}
            {wizard.currentStep === "location" && (
              <div className="card card-p">
                <div className="vwz-fgrid">
                  <div>
                    <label className="lbl">Estado</label>
                    <select
                      className="inp"
                      value={form.state}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, state: e.target.value, city: "" }));
                      }}
                    >
                      <option value="">Selecione</option>
                      {states.map((st) => (
                        <option key={st.uf} value={st.uf}>
                          {st.uf} — {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="lbl">Cidade</label>
                    <FipeCombobox
                      options={cities.map((c) => ({ code: c.name, name: c.name }))}
                      value={form.city}
                      loading={citiesLoading}
                      disabled={!form.state}
                      onSelect={(o) => set("city", o?.name ?? "")}
                      placeholder={form.state ? "Busque a cidade" : "Escolha um estado primeiro"}
                      emptyText="Nenhuma cidade encontrada"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* PREÇO — caixa grande, velocímetro (termômetro 1 do quadro) e as referências */}
            {wizard.currentStep === "price" && (
              <PassoPreco
                donoDoPreco={donoDoPreco}
                clientePrecoReais={form.clientPriceReais ?? ""}
                onClientePreco={(v) => set("clientPriceReais", v)}
                precoReais={form.priceReais}
                onPreco={(v) => set("priceReais", v)}
                fipeCents={form.fipeCents}
                recomendado={recommended}
                recCarregando={recLoading}
              />
            )}

            {/* STEP 7 — OPCIONAIS + ENTREGA */}
            {wizard.currentStep === "optionals" && (
              <>
                <div
                  className="card card-p"
                  style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: form.delivery ? "var(--success-t)" : "var(--muted-t, #eef2f7)",
                      color: form.delivery ? "var(--success)" : "var(--muted)",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Truck size={22} />
                  </div>
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>
                      Oferecer entrega (Car Delivery)
                    </div>
                  </div>
                  <button
                    onClick={() => set("delivery", !form.delivery)}
                    className={`toggle${form.delivery ? " on" : ""}`}
                    style={{
                      width: 46,
                      height: 27,
                      borderRadius: 999,
                      border: "none",
                      cursor: "pointer",
                      background: form.delivery ? "var(--success)" : "#cbd5e1",
                      position: "relative",
                      flexShrink: 0,
                      transition: "background .2s",
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        top: 3,
                        left: form.delivery ? 22 : 3,
                        width: 21,
                        height: 21,
                        borderRadius: "50%",
                        background: "#fff",
                        transition: "left .2s",
                      }}
                    />
                  </button>
                </div>
                <div className="card card-p" style={{ marginTop: 16 }}>
                  <span className="micro">Opcionais</span>
                  <div className="vwz-optsel" style={{ marginTop: 14 }}>
                    {OPTIONALS_ALL.map((o) => (
                      <button
                        key={o}
                        className={form.optionals.includes(o) ? "on" : ""}
                        onClick={() => toggleOpt(o)}
                      >
                        {form.optionals.includes(o) ? <Check size={14} /> : <Plus size={14} />}
                        {o}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="card card-p" style={{ marginTop: 16 }}>
                  <label className="micro" htmlFor="cad-obs">
                    Observações (opcional)
                  </label>
                  <textarea
                    id="cad-obs"
                    className="inp"
                    value={form.obs}
                    onChange={(e) => set("obs", e.target.value)}
                    maxLength={1000}
                    rows={5}
                    placeholder="Ex: Único dono, todas as revisões na concessionária, IPVA 2025 pago, pneus novos, aceito troca..."
                    style={{
                      resize: "vertical",
                      minHeight: 110,
                      fontFamily: "inherit",
                      lineHeight: 1.5,
                    }}
                  />
                  <div className="muted" style={{ fontSize: 12, textAlign: "right", marginTop: 6 }}>
                    {form.obs.length}/1000
                  </div>
                </div>
              </>
            )}

            {/* STEP 8 — FOTOS */}
            {wizard.currentStep === "photos" && (
              <div className="card card-p">
                <div className="vwz-photo-grid">
                  {photoPreviews.map((src, i) => (
                    <div
                      key={src}
                      className={`vwz-photo-tile${dragIndex === i ? " dragging" : ""}`}
                      draggable
                      onDragStart={() => setDragIndex(i)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null) reorderPhotos(dragIndex, i);
                        setDragIndex(null);
                      }}
                      onDragEnd={() => setDragIndex(null)}
                    >
                      <img src={src} alt={`Foto ${i + 1}`} />
                      {i === 0 && <span className="vwz-photo-cover">Capa</span>}
                      <button
                        type="button"
                        className="vwz-photo-remove"
                        onClick={() => removePhoto(i)}
                        aria-label="Remover foto"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}

                  {photoFiles.length < 8 && (
                    <button
                      type="button"
                      className="vwz-photo-add"
                      onClick={() => photoInputRef.current?.click()}
                    >
                      <ImagePlus size={24} />
                      <span>{photoFiles.length === 0 ? "Adicionar fotos" : "Adicionar"}</span>
                      <span className="cad-fotos-conta">{photoFiles.length} de 8</span>
                    </button>
                  )}
                </div>

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onPhotoPicked}
                  style={{ display: "none" }}
                />
              </div>
            )}
          </div>
        </section>

        <aside className="cad-previa" aria-label="Prévia do anúncio">
          <span className="cad-previa-rot">
            <span className="cad-vivo" aria-hidden="true" />
            Como vai aparecer no Radar
          </span>
          <PreviaAnuncio
            foto={photoPreviews[0]}
            totalFotos={photoPreviews.length}
            marca={form.brandName}
            modelo={form.modelName}
            versao={form.yearName || form.modelName}
            ano={form.yearModel || form.year}
            km={form.km}
            cidade={form.city}
            uf={form.state}
            precoCents={priceCents}
            fipeCents={form.fipeCents}
            entrega={form.delivery}
          />
        </aside>
      </div>

      {wizard.error && (
        <p className="cad-erro" role="alert">
          {wizard.error}
        </p>
      )}

      <div className="cad-rodape">
        <button
          type="button"
          className="cad-btn-voltar"
          onClick={() => (wizard.isFirstStep ? onCancel() : wizard.goBack())}
          disabled={wizard.busy}
        >
          <SetaEsquerda />
          {wizard.isFirstStep ? "Cancelar" : "Voltar"}
        </button>
        {mode !== "edit" && stepIndex > 0 && (
          <span className="cad-salvo">
            <Visto />
            Rascunho salvo
          </span>
        )}
        <button
          type="button"
          className="cad-btn-seguir"
          onClick={() => void wizard.goNext()}
          disabled={!wizard.canAdvance || wizard.busy}
          aria-busy={wizard.busy}
        >
          {isLast ? (wizard.busy ? rotuloOcupado : rotuloFinal) : "Continuar"}
          {!wizard.busy && <SetaDireita />}
        </button>
      </div>

      {cropperSrc && (
        <PhotoCropperModal
          imageSrc={cropperSrc}
          onCancel={() => setCropperSrc(null)}
          onConfirm={onCropConfirm}
        />
      )}
    </div>
  );
}

const SetaEsquerda = (): JSX.Element => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M19 12H5M11 6l-6 6 6 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const SetaDireita = (): JSX.Element => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12h14M13 6l6 6-6 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const Visto = (): JSX.Element => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
