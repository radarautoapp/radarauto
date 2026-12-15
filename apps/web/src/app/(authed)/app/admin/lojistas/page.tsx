/**
 * /app/admin/lojistas — [ADMIN] As lojas cadastradas e quem está ativo.
 *
 * Visual: desenho aprovado "Admin · A · Torre de controle · Lojistas" — busca no topo, pílulas
 * (Todos, Ativos, Inativos), uma loja por linha (logo ou iniciais, nome, cidade, selo "Nova" nos
 * primeiros 7 dias, CNPJ, cadastro e o e-mail de entrada; o nome do dono saiu em 15/12/2026) e a chave
 * Ativo/Inativo no fim da linha. Loja só
 * vende (09/12/2026): ativo = vende (APPROVED); inativo = a loja para (não vende nem compra; carros
 * fora do ar) e vê o aviso de loja inativa.
 * Lógica: a mesma de antes — GET /stores/admin/all e PATCH /stores/admin/:id/selling-status (liga =
 * APPROVED, desliga = NONE; a decisão é 100% do admin, Regra 3.4). Busca pelo nome da loja ou do
 * dono, CNPJ ou e-mail. A lista vem da API de 20 em 20 (useListaAdmin + Paginacao), com busca e
 * filtro no servidor (?filtro=ativos | inativos abre filtrado, vindo do Painel; os antigos vendem,
 * pausadas e so-compram ainda valem). A loja que acabou de mudar fica na página até recarregar.
 * Convite de lojista (desde 09/12/2026): loja só entra convidada pelo admin — o "Convidar lojista"
 * (ConvitesLoja) fica entre as pílulas e a lista, com os convites abertos logo embaixo. Quem se
 * cadastra pelo convite já entra vendendo.
 * "⋯" de cada loja (15/12/2026, MenuLoja): trocar o e-mail de entrada do dono e excluir a loja.
 * Regras importantes: só o admin vê (quem não é admin volta pro /app). Sem subtítulo.
 */
"use client";

export const dynamic = "force-dynamic";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type {
  AdminStoreItem,
  ListaAdminQuery,
  ListStoresForAdminResponse,
  TrocarEmailDoDonoResponse,
} from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import { initialsFromName } from "@/lib/nav-config";
import { storesApi } from "@/lib/stores-api";
import { useAuthStore } from "@/stores/auth.store";

import { ConvitesLoja } from "../_components/ConvitesLoja";
import { MenuLoja } from "../_components/MenuLoja";
import { Paginacao } from "../_components/Paginacao";
import { useListaAdmin } from "../_components/useListaAdmin";

type Filtro = "todos" | "ativos" | "inativos";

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
  onEmailTrocado,
  onExcluida,
}: {
  loja: AdminStoreItem;
  indice: number;
  agora: number;
  ocupada: boolean;
  onAlternar: () => void;
  onEmailTrocado: (resposta: TrocarEmailDoDonoResponse) => void;
  onExcluida: () => void;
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
        <span className="ad-loja-dono">{loja.ownerEmail ?? "—"}</span>
      </span>
      <span className="ad-venda">
        <span className={`ad-venda-rot${ligada ? " on" : ""}`}>{ligada ? "Ativo" : "Inativo"}</span>
        <button
          type="button"
          role="switch"
          aria-checked={ligada}
          aria-label={`${loja.name} ativo`}
          className="ad-chave"
          disabled={ocupada}
          onClick={onAlternar}
        />
        <MenuLoja
          loja={loja}
          ocupada={ocupada}
          onEmailTrocado={onEmailTrocado}
          onExcluida={onExcluida}
        />
      </span>
    </div>
  );
}

/** ?filtro= da URL (o Painel abre filtrado); os nomes antigos ainda valem. */
function filtroDaUrl(): Filtro {
  if (typeof window === "undefined") return "todos";
  const f = new URLSearchParams(window.location.search).get("filtro");
  if (f === "ativos" || f === "vendem") return "ativos";
  if (f === "inativos" || f === "pausadas" || f === "so-compram") return "inativos";
  return "todos";
}

const buscarLojas = (params: ListaAdminQuery): Promise<ListStoresForAdminResponse> =>
  storesApi.listAllForAdmin(params);

export default function AdminStoresPage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const admin = user?.role === "admin";
  const [filtroInicial] = useState<Filtro>(filtroDaUrl);
  const lista = useListaAdmin(buscarLojas, { filtroInicial, ativo: admin });
  const { dados, setDados } = lista;
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [agora] = useState(() => Date.now());

  useEffect(() => {
    if (user && user.role !== "admin") router.replace("/app");
  }, [user, router]);

  // Liga/desliga e atualiza a linha e as pílulas ali mesmo (a loja fica na página até recarregar).
  const toggle = async (store: AdminStoreItem): Promise<void> => {
    if (togglingId) return;
    setTogglingId(store.id);
    const nextApproved = store.sellingStatus !== "APPROVED";
    try {
      await storesApi.setSellingStatus(store.id, nextApproved);
      const passo = nextApproved ? 1 : -1;
      setDados((prev) =>
        prev
          ? {
              ...prev,
              stores: prev.stores.map((s) =>
                s.id === store.id ? { ...s, sellingStatus: nextApproved ? "APPROVED" : "NONE" } : s,
              ),
              contagem: {
                ...prev.contagem,
                ativos: prev.contagem.ativos + passo,
                inativos: prev.contagem.inativos - passo,
              },
            }
          : prev,
      );
    } catch (err) {
      lista.setErro(toFriendlyError(err));
    } finally {
      setTogglingId(null);
    }
  };

  // O e-mail é um só pra todas as unidades do dono: muda em cada linha dele.
  const emailTrocado = (
    antigo: string | null,
    { email, avisoEnviado }: TrocarEmailDoDonoResponse,
  ) => {
    setDados((prev) =>
      prev
        ? {
            ...prev,
            stores: prev.stores.map((s) =>
              s.ownerEmail === antigo ? { ...s, ownerEmail: email } : s,
            ),
          }
        : prev,
    );
    lista.setErro(
      avisoEnviado ? null : "O e-mail foi trocado, mas o aviso não saiu. Avise a pessoa.",
    );
  };

  // Busca a página de novo (as pílulas e o rodapé mudam); se era a única da página, volta uma.
  const lojaExcluida = (): void => {
    if (dados?.stores.length === 1 && lista.page > 1) lista.irPara(lista.page - 1);
    else void lista.recarregar();
  };

  if (!user || !admin) {
    return <div className="ad" />;
  }

  const pilulas: [Filtro, string, number | undefined][] = [
    ["todos", "Todos", dados?.contagem.todos],
    ["ativos", "Ativos", dados?.contagem.ativos],
    ["inativos", "Inativos", dados?.contagem.inativos],
  ];
  const stores = dados?.stores ?? null;
  const buscando = lista.buscaValendo.length > 0;

  return (
    <div className="ad">
      <div className="rd-cab">
        <div className="rd-cab-txt">
          <h1 className="pn-h1">Unidades</h1>
        </div>
        <label className="rd-busca">
          <IconeDuo nome="search" tamanho={20} />
          <input
            type="search"
            aria-label="Buscar loja, CNPJ ou e-mail"
            placeholder="Buscar loja, CNPJ ou e-mail"
            value={lista.busca}
            onChange={(e) => lista.setBusca(e.target.value)}
          />
        </label>
        <BotaoAvisos className="pn-so-computador" />
      </div>

      <nav className="ad-pilulas" aria-label="Filtrar lojas">
        {pilulas.map(([id, rotulo, n]) => (
          <button
            key={id}
            type="button"
            className={`ad-pilula${lista.filtro === id ? " on" : ""}`}
            aria-pressed={lista.filtro === id}
            onClick={() => lista.setFiltro(id)}
          >
            {rotulo}
            <span>{n ?? "…"}</span>
          </button>
        ))}
      </nav>

      <ConvitesLoja />

      {lista.erro && (
        <div className="ad-erro" role="alert">
          <span>{lista.erro}</span>
          {!stores && (
            <button type="button" className="ad-erro-botao" onClick={() => void lista.recarregar()}>
              Tentar de novo
            </button>
          )}
        </div>
      )}

      {lista.carregando && !stores && (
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
        <p className="ad-vazio-grande">
          {buscando
            ? `Nenhuma loja com "${lista.buscaValendo}".`
            : lista.filtro === "todos"
              ? "Nenhuma loja cadastrada ainda."
              : "Nenhuma loja aqui."}
        </p>
      )}

      {stores && stores.length > 0 && (
        <section
          className={`ad-lista${lista.carregando ? " atualizando" : ""}`}
          aria-label="Lojas"
          aria-busy={lista.carregando || undefined}
        >
          {stores.map((loja, i) => (
            <LinhaLoja
              key={loja.id}
              loja={loja}
              indice={(lista.page - 1) * 20 + i}
              agora={agora}
              ocupada={togglingId === loja.id}
              onAlternar={() => void toggle(loja)}
              onEmailTrocado={(r) => emailTrocado(loja.ownerEmail, r)}
              onExcluida={lojaExcluida}
            />
          ))}
        </section>
      )}

      {dados && <Paginacao info={dados} onIr={lista.irPara} ocupado={lista.carregando} />}
    </div>
  );
}
