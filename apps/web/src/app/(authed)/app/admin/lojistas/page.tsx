/**
 * /app/admin/lojistas — [ADMIN] As lojas cadastradas e quem pode vender.
 *
 * Visual: desenho aprovado "Admin · A · Torre de controle · Lojistas" — busca no topo, pílulas
 * (Todas, Vendem, Pausadas), uma loja por linha (logo ou iniciais, nome, cidade, selo "Nova" nos
 * primeiros 7 dias, CNPJ, cadastro, dono e e-mail) e a chave "Vende" no fim da linha. Loja só vende
 * (09/12/2026): com a chave desligada a loja fica PAUSADA (não vende nem compra; carros fora do ar).
 * Lógica: a mesma de antes — GET /stores/admin/all e PATCH /stores/admin/:id/selling-status (liga =
 * APPROVED, desliga = NONE; a decisão é 100% do admin, Regra 3.4). Busca pelo nome da loja ou do
 * dono. As pílulas só filtram o que já veio (?filtro=vendem | pausadas abre filtrado, vindo do
 * Painel; o antigo so-compram vale como pausadas). A loja que acabou de mudar fica na lista até trocar o filtro (não some no clique).
 * Convite de lojista (desde 09/12/2026): loja só entra convidada pelo admin — o "Convidar lojista"
 * (ConvitesLoja) fica entre as pílulas e a lista, com os convites abertos logo embaixo. Quem se
 * cadastra pelo convite já entra vendendo.
 * Regras importantes: só o admin vê (quem não é admin volta pro /app). Sem subtítulo.
 */
"use client";

export const dynamic = "force-dynamic";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { AdminStoreItem } from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import { initialsFromName } from "@/lib/nav-config";
import { storesApi } from "@/lib/stores-api";
import { useAuthStore } from "@/stores/auth.store";

import { ConvitesLoja } from "../_components/ConvitesLoja";

type Filtro = "todas" | "vendem" | "pausadas";

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;
const CORES = ["ad-av-amarelo", "ad-av-preto", "ad-av-rosa", "ad-av-verde"];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR");
}

function formatCnpj(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length !== 14) return raw;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

const vende = (s: AdminStoreItem): boolean => s.sellingStatus === "APPROVED";

function LinhaLoja({
  loja,
  indice,
  agora,
  ocupada,
  onAlternar,
}: {
  loja: AdminStoreItem;
  indice: number;
  agora: number;
  ocupada: boolean;
  onAlternar: () => void;
}): JSX.Element {
  const ligada = vende(loja);
  const nova = agora - new Date(loja.createdAt).getTime() < SETE_DIAS;
  return (
    <div className="ad-loja">
      {loja.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ad-av" src={loja.logoUrl} alt="" />
      ) : (
        <span className={`ad-av ${CORES[indice % CORES.length]}`} aria-hidden="true">
          {initialsFromName(loja.name)}
        </span>
      )}
      <span className="ad-loja-txt">
        <span className="ad-loja-nome">
          {loja.name}{" "}
          <span className="ad-loja-cid">
            <span className="ad-loja-ponto">· </span>
            {loja.city}/{loja.state}
          </span>
          {nova && <span className="ad-nova">Nova</span>}
        </span>
        <span className="ad-loja-cnpj">
          CNPJ {formatCnpj(loja.cnpj)} · Cadastrada em {formatDate(loja.createdAt)}
        </span>
        <span className="ad-loja-dono">
          {loja.ownerName ?? "—"}
          {loja.ownerEmail ? ` · ${loja.ownerEmail}` : ""}
        </span>
      </span>
      <span className="ad-venda">
        <span className={`ad-venda-rot${ligada ? " on" : ""}`}>{ligada ? "Vende" : "Pausada"}</span>
        <button
          type="button"
          role="switch"
          aria-checked={ligada}
          aria-label={`${loja.name} pode vender`}
          className="ad-chave"
          disabled={ocupada}
          onClick={onAlternar}
        />
      </span>
    </div>
  );
}

export default function AdminStoresPage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [stores, setStores] = useState<AdminStoreItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [agora] = useState(() => Date.now());
  // loja que o admin acabou de ligar/desligar fica na lista até trocar o filtro (não some no clique)
  const [fixas, setFixas] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const f = new URLSearchParams(window.location.search).get("filtro");
    if (f === "vendem" || f === "pausadas") setFiltro(f);
    else if (f === "so-compram") setFiltro("pausadas");
  }, []);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await storesApi.listAllForAdmin();
      setStores(res.stores);
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role !== "admin") {
      router.replace("/app");
      return;
    }
    if (user) void load();
  }, [user, router, load]);

  const contagem = useMemo(() => {
    const todas = stores ?? [];
    const vendem = todas.filter(vende).length;
    return { todas: todas.length, vendem, pausadas: todas.length - vendem };
  }, [stores]);

  const filtered = useMemo(() => {
    if (!stores) return [];
    const q = query.trim().toLowerCase();
    return stores.filter((s) => {
      const fica = fixas.has(s.id);
      if (filtro === "vendem" && !vende(s) && !fica) return false;
      if (filtro === "pausadas" && vende(s) && !fica) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || (s.ownerName ?? "").toLowerCase().includes(q);
    });
  }, [stores, query, filtro, fixas]);

  const toggle = async (store: AdminStoreItem): Promise<void> => {
    if (togglingId) return;
    setTogglingId(store.id);
    setFixas((prev) => new Set(prev).add(store.id));
    const nextApproved = store.sellingStatus !== "APPROVED";
    try {
      await storesApi.setSellingStatus(store.id, nextApproved);
      setStores((prev) =>
        prev
          ? prev.map((s) =>
              s.id === store.id ? { ...s, sellingStatus: nextApproved ? "APPROVED" : "NONE" } : s,
            )
          : prev,
      );
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setTogglingId(null);
    }
  };

  if (!user || user.role !== "admin") {
    return <div className="ad" />;
  }

  const pilulas: [Filtro, string, number][] = [
    ["todas", "Todas", contagem.todas],
    ["vendem", "Vendem", contagem.vendem],
    ["pausadas", "Pausadas", contagem.pausadas],
  ];

  return (
    <div className="ad">
      <div className="rd-cab">
        <div className="rd-cab-txt">
          <h1 className="pn-h1">Lojistas</h1>
        </div>
        <label className="rd-busca">
          <IconeDuo nome="search" tamanho={20} />
          <input
            type="search"
            aria-label="Buscar loja ou dono"
            placeholder="Buscar loja ou dono"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <BotaoAvisos className="pn-so-computador" />
      </div>

      <nav className="ad-pilulas" aria-label="Filtrar lojas">
        {pilulas.map(([id, rotulo, n]) => (
          <button
            key={id}
            type="button"
            className={`ad-pilula${filtro === id ? " on" : ""}`}
            aria-pressed={filtro === id}
            onClick={() => {
              setFiltro(id);
              setFixas(new Set());
            }}
          >
            {rotulo}
            <span>{stores ? n : "…"}</span>
          </button>
        ))}
      </nav>

      <ConvitesLoja />

      {error && (
        <div className="ad-erro" role="alert">
          <span>{error}</span>
          {!stores && (
            <button type="button" className="ad-erro-botao" onClick={() => void load()}>
              Tentar de novo
            </button>
          )}
        </div>
      )}

      {loading && !stores && (
        <div className="ad-lista" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ad-loja">
              <span className="ad-av ad-esq" />
              <span className="ad-loja-txt">
                <span className="ad-esq ad-esq-linha" />
                <span className="ad-esq ad-esq-linha ad-esq-curta" />
              </span>
            </div>
          ))}
        </div>
      )}

      {stores && stores.length === 0 && (
        <p className="ad-vazio-grande">Nenhuma loja cadastrada ainda.</p>
      )}

      {stores && stores.length > 0 && filtered.length === 0 && (
        <p className="ad-vazio-grande">
          {query.trim() ? `Nenhuma loja com "${query.trim()}".` : "Nenhuma loja aqui."}
        </p>
      )}

      {filtered.length > 0 && (
        <section className="ad-lista" aria-label="Lojas">
          {filtered.map((loja) => (
            <LinhaLoja
              key={loja.id}
              loja={loja}
              indice={(stores ?? []).indexOf(loja)}
              agora={agora}
              ocupada={togglingId === loja.id}
              onAlternar={() => void toggle(loja)}
            />
          ))}
        </section>
      )}
    </div>
  );
}
