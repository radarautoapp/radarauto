/**
 * /app/meus-veiculos — Veículos da loja do usuário logado.
 *
 * O lojista vê todos os veículos da loja e aprova inline os que estão PENDING (cadastrados por
 * funcionários); o funcionário vê só os que ele cadastrou (10/12/2026 — a API já manda só esses,
 * common/quem-mexe-no-carro.ts).
 *
 * Visual da Flashcar, desenho aprovado "Meus veículos · A · Vitrine da loja": topo próprio (o
 * layout pede semCabecalho), a vitrine (radar vermelho com os carros no ar + cartão preto das
 * visualizações; VitrineLoja), filtros por situação com a contagem, busca nos anúncios (filtra a
 * lista já carregada) e a grade de cards (CardVendedor). A lógica (carregar, aprovar, pausar,
 * vender, excluir) é a de antes.
 */
"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type { VehicleListItem } from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { JanelaConfirmar } from "@/features/flashcar/painel/JanelaConfirmar";
import { ErroDaLista, Vazio } from "@/features/flashcar/painel/Vazio";
import { toFriendlyError } from "@/lib/error-messages";
import { authApi } from "@/lib/auth-api";
import { useAuthStore } from "@/stores/auth.store";

import { vehiclesApi } from "../cadastrar-veiculo/_wizard/vehicles-api";
import { CardVendedor } from "./_components/CardVendedor";
import { JanelaPublicar } from "./_components/JanelaPublicar";
import { VitrineLoja } from "./_components/VitrineLoja";

type StatusFilter = "all" | "ACTIVE" | "PENDING" | "INACTIVE" | "SOLD";

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "ACTIVE", label: "No ar" },
  { key: "PENDING", label: "Aguardando" },
  { key: "INACTIVE", label: "Pausados" },
  { key: "SOLD", label: "Vendidos" },
];

export default function MeusVeiculosPage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  // nome da loja pra mensagem do anúncio no WhatsApp (CardVendedor → linkDoWhatsApp). Vem da unidade
  // aberta, que o negociador também lê (14/12/2026: a /stores/me é só do dono e do gestor, e a
  // mensagem dele saía "Flashcar").
  const [nomeDaLoja, setNomeDaLoja] = useState<string | null>(null);
  useEffect(() => {
    if (!user?.storeId) return;
    let vivo = true;
    authApi
      .unidades()
      .then((r) => {
        const aberta = r.unidades.find((u) => u.ativa);
        if (vivo && aberta) setNomeDaLoja(aberta.nome);
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [user?.storeId]);
  // o dono, o gestor (11/12/2026) e o admin aprovam
  const canApprove = user?.role === "lojista" || user?.role === "gestor" || user?.role === "admin";

  // aviso curto: no computador, o WhatsApp do card copia a mensagem (14/12/2026)
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2600);
    return () => clearTimeout(t);
  }, [aviso]);

  const [vehicles, setVehicles] = useState<VehicleListItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [busca, setBusca] = useState("");
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VehicleListItem | null>(null);
  // carro do funcionário que o dono vai publicar (a janela pede o preço de venda — 10/12/2026)
  const [publicar, setPublicar] = useState<VehicleListItem | null>(null);

  const load = useCallback(async (opts?: { silent?: boolean }): Promise<void> => {
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      const res = await vehiclesApi.list();
      setVehicles(res.vehicles);
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onPublicar = async (v: VehicleListItem, precoDeVenda: number): Promise<void> => {
    setApprovingId(v.id);
    try {
      await vehiclesApi.approve(v.id, precoDeVenda);
      setPublicar(null);
      await load({ silent: true });
    } catch (err) {
      setPublicar(null);
      setError(toFriendlyError(err));
    } finally {
      setApprovingId(null);
    }
  };

  const onEdit = (id: string): void => {
    router.push(`/app/cadastrar-veiculo?id=${id}`);
  };

  const onTogglePause = async (v: VehicleListItem): Promise<void> => {
    setBusyId(v.id);
    setError(null);
    try {
      const action = v.status === "ACTIVE" ? "pause" : "activate";
      await vehiclesApi.setStatus(v.id, action);
      await load({ silent: true });
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  const onToggleSold = async (v: VehicleListItem): Promise<void> => {
    setBusyId(v.id);
    setError(null);
    try {
      const action = v.status === "SOLD" ? "unsell" : "sell";
      await vehiclesApi.setStatus(v.id, action);
      await load({ silent: true });
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  const onConfirmDelete = async (): Promise<void> => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setBusyId(id);
    setDeleteTarget(null);
    setError(null);
    try {
      await vehiclesApi.remove(id);
      await load({ silent: true });
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  // Busca: só filtra o que já veio (marca, modelo e versão); não chama a API.
  const termo = busca.trim().toLowerCase();
  const filtered =
    vehicles?.filter(
      (v) =>
        (filter === "all" || v.status === filter) &&
        (!termo || `${v.brand} ${v.model} ${v.version}`.toLowerCase().includes(termo)),
    ) ?? [];

  // Contagem por filtro: "all" = total; demais = veículos naquele status.
  const countFor = (key: StatusFilter): number => {
    if (!vehicles) return 0;
    if (key === "all") return vehicles.length;
    return vehicles.filter((v) => v.status === key).length;
  };

  // Os atalhos da vitrine filtram a grade e levam até ela.

  return (
    <div className="mv">
      <div className="mv-cab">
        <div className="mv-cab-txt">
          <h1 className="pn-h1">Meus veículos</h1>
        </div>
        <Link href="/app/cadastrar-veiculo" className="mv-novo">
          <IconeDuo nome="plus" tamanho={20} tom="fav" />
          Cadastrar veículo
        </Link>
        <BotaoAvisos className="pn-so-computador" />
      </div>

      {loading ? (
        <>
          <div className="rd-topo" aria-hidden="true">
            <span className="mv-esq-bloco vermelho" />
            <span className="mv-esq-bloco" />
          </div>
          <div className="mv-grade" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="pv-card pv-esq">
                <div className="pv-foto" />
                <div className="pv-ficha">
                  <span className="pv-esq-linha pv-esq-media" />
                  <span className="pv-esq-linha pv-esq-longa" />
                  <span className="pv-esq-linha pv-esq-preco" />
                </div>
              </div>
            ))}
          </div>
        </>
      ) : error ? (
        <ErroDaLista mensagem={error} onTentar={() => void load()} />
      ) : !vehicles || vehicles.length === 0 ? (
        // sem o botão no cartão: o "Cadastrar veículo" do topo já está logo acima
        <Vazio icone="car" titulo="Nenhum carro cadastrado" />
      ) : (
        <>
          <VitrineLoja veiculos={vehicles} linkVisitas="/app/interessados" />

          <div className="mv-secao" id="seus-anuncios">
            <h2 className="pn-h2">Seus anúncios</h2>
            <div className="mv-filtros" role="group" aria-label="Filtrar por situação">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`mv-filtro${filter === f.key ? " on" : ""}`}
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                  <span className="mv-conta">{countFor(f.key)}</span>
                </button>
              ))}
            </div>
            <label className="rd-busca mv-busca">
              <IconeDuo nome="search" tamanho={20} />
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar nos seus anúncios"
                aria-label="Buscar nos seus anúncios"
              />
            </label>
          </div>

          {filtered.length === 0 ? (
            <p className="mv-vazio">
              {termo ? `Nenhum anúncio com “${busca.trim()}”.` : "Nenhum veículo nesse filtro."}
            </p>
          ) : (
            <div className="mv-grade">
              {filtered.map((v) => (
                <CardVendedor
                  key={v.id}
                  vehicle={v}
                  canApprove={canApprove}
                  approving={approvingId === v.id}
                  busy={busyId === v.id}
                  onApprove={() => setPublicar(v)}
                  onEdit={() => onEdit(v.id)}
                  onTogglePause={() => void onTogglePause(v)}
                  onToggleSold={() => void onToggleSold(v)}
                  onDelete={() => setDeleteTarget(v)}
                  loja={nomeDaLoja}
                  onAviso={setAviso}
                  abreAnuncio={user?.role === "lojista" || user?.role === "gestor"}
                />
              ))}
            </div>
          )}
        </>
      )}

      {aviso && (
        <div className="rd-toast" role="status">
          {aviso}
        </div>
      )}

      <JanelaPublicar
        carro={publicar}
        publicando={!!publicar && approvingId === publicar.id}
        onPublicar={(preco) => {
          if (publicar) void onPublicar(publicar, preco);
        }}
        onFechar={() => setPublicar(null)}
      />

      <JanelaConfirmar
        aberta={!!deleteTarget}
        titulo="Excluir veículo?"
        texto={
          deleteTarget
            ? `"${deleteTarget.brand} ${deleteTarget.model}" sai dos seus anúncios. Não dá pra desfazer.`
            : ""
        }
        rotuloConfirmar="Excluir"
        onConfirmar={() => void onConfirmDelete()}
        onCancelar={() => setDeleteTarget(null)}
      />
    </div>
  );
}
