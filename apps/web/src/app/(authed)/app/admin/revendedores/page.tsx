/**
 * /app/admin/revendedores — [ADMIN] Quem compra na Flashcar (só o revendedor compra).
 *
 * Visual: o mesmo da tela Lojistas ("Admin · A · Torre de controle · Lojistas"), que ele aprovou:
 * busca no topo, pílulas (Todos, Ativos, Inativos), um revendedor por linha (iniciais, nome, selo
 * "Novo" nos primeiros 7 dias, cadastro, último acesso, carros de interesse, e-mail e telefone) e a
 * chave Ativo/Inativo no fim da linha.
 * Lógica: GET /users/admin/revendedores (de 20 em 20, com busca por nome ou e-mail e filtro no
 * servidor — useListaAdmin + Paginacao) e PATCH /users/admin/revendedores/:id/active. Inativar derruba
 * as sessões dele na hora e o login passa a dizer "Sua conta está inativa". Quem acabou de mudar fica
 * na página até recarregar.
 * Regras importantes: só o admin vê (quem não é admin volta pro /app). A lista não traz CPF. Sem
 * subtítulo.
 */
"use client";

export const dynamic = "force-dynamic";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { ListaAdminQuery, RevendedorAdmin, RevendedoresAdminResponse } from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import { initialsFromName } from "@/lib/nav-config";
import { revendedoresApi } from "@/lib/revendedores-api";
import { useAuthStore } from "@/stores/auth.store";

import { Paginacao } from "../_components/Paginacao";
import { useListaAdmin } from "../_components/useListaAdmin";

type Filtro = "todos" | "ativos" | "inativos";

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;
const CORES = ["ad-av-amarelo", "ad-av-preto", "ad-av-rosa", "ad-av-verde"];

const data = (iso: string): string => new Date(iso).toLocaleDateString("pt-BR");

function telefone(raw: string | null): string {
  const d = (raw ?? "").replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return raw ?? "";
}

function Linha({
  r,
  indice,
  agora,
  ocupado,
  onAlternar,
}: {
  r: RevendedorAdmin;
  indice: number;
  agora: number;
  ocupado: boolean;
  onAlternar: () => void;
}): JSX.Element {
  const novo = agora - new Date(r.createdAt).getTime() < SETE_DIAS;
  const acesso = r.ultimoAcesso ? `último acesso ${data(r.ultimoAcesso)}` : "nunca entrou";
  const interesse = `${r.interesses} ${r.interesses === 1 ? "carro" : "carros"} de interesse`;
  return (
    <div className="ad-loja">
      <span className={`ad-av ${CORES[indice % CORES.length]}`} aria-hidden="true">
        {initialsFromName(r.name)}
      </span>
      <span className="ad-loja-txt">
        <span className="ad-loja-nome">
          {r.name}
          {novo && <span className="ad-nova ad-nova-ao-lado">Novo</span>}
        </span>
        <span className="ad-loja-cnpj">
          Cadastrado em {data(r.createdAt)} · {acesso} · {interesse}
        </span>
        <span className="ad-loja-dono">
          {r.email}
          {r.phone ? ` · ${telefone(r.phone)}` : ""}
        </span>
      </span>
      <span className="ad-venda">
        <span className={`ad-venda-rot${r.active ? " on" : ""}`}>
          {r.active ? "Ativo" : "Inativo"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={r.active}
          aria-label={`${r.name} ativo`}
          className="ad-chave"
          disabled={ocupado}
          onClick={onAlternar}
        />
      </span>
    </div>
  );
}

const buscarRevendedores = (params: ListaAdminQuery): Promise<RevendedoresAdminResponse> =>
  revendedoresApi.listar(params);

export default function AdminRevendedoresPage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const admin = user?.role === "admin";
  const lista = useListaAdmin(buscarRevendedores, { filtroInicial: "todos", ativo: admin });
  const { dados, setDados } = lista;
  const [mudandoId, setMudandoId] = useState<string | null>(null);
  const [agora] = useState(() => Date.now());

  useEffect(() => {
    if (user && user.role !== "admin") router.replace("/app");
  }, [user, router]);

  // Ativa/inativa e atualiza a linha e as pílulas ali mesmo (fica na página até recarregar).
  const alternar = async (r: RevendedorAdmin): Promise<void> => {
    if (mudandoId) return;
    setMudandoId(r.id);
    try {
      const res = await revendedoresApi.definirAtivo(r.id, !r.active);
      const ativo = res.revendedor.active;
      const passo = ativo === r.active ? 0 : ativo ? 1 : -1;
      setDados((prev) =>
        prev
          ? {
              ...prev,
              revendedores: prev.revendedores.map((x) =>
                x.id === r.id ? { ...x, active: ativo } : x,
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
      setMudandoId(null);
    }
  };

  if (!user || !admin) {
    return <div className="ad" />;
  }

  const pilulas: [Filtro, string, number | undefined][] = [
    ["todos", "Todos", dados?.contagem.todos],
    ["ativos", "Ativos", dados?.contagem.ativos],
    ["inativos", "Inativos", dados?.contagem.inativos],
  ];
  const revendedores = dados?.revendedores ?? null;
  const buscando = lista.buscaValendo.length > 0;

  return (
    <div className="ad">
      <div className="rd-cab">
        <div className="rd-cab-txt">
          <h1 className="pn-h1">Revendedores</h1>
        </div>
        <label className="rd-busca">
          <IconeDuo nome="search" tamanho={20} />
          <input
            type="search"
            aria-label="Buscar nome ou e-mail"
            placeholder="Buscar nome ou e-mail"
            value={lista.busca}
            onChange={(e) => lista.setBusca(e.target.value)}
          />
        </label>
        <BotaoAvisos className="pn-so-computador" />
      </div>

      <nav className="ad-pilulas" aria-label="Filtrar revendedores">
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

      {lista.erro && (
        <div className="ad-erro" role="alert">
          <span>{lista.erro}</span>
          {!revendedores && (
            <button type="button" className="ad-erro-botao" onClick={() => void lista.recarregar()}>
              Tentar de novo
            </button>
          )}
        </div>
      )}

      {lista.carregando && !revendedores && (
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

      {revendedores && revendedores.length === 0 && (
        <p className="ad-vazio-grande">
          {buscando
            ? `Ninguém com "${lista.buscaValendo}".`
            : lista.filtro === "todos"
              ? "Nenhum revendedor cadastrado ainda."
              : "Ninguém aqui."}
        </p>
      )}

      {revendedores && revendedores.length > 0 && (
        <section
          className={`ad-lista${lista.carregando ? " atualizando" : ""}`}
          aria-label="Revendedores"
          aria-busy={lista.carregando || undefined}
        >
          {revendedores.map((r, i) => (
            <Linha
              key={r.id}
              r={r}
              indice={(lista.page - 1) * 20 + i}
              agora={agora}
              ocupado={mudandoId === r.id}
              onAlternar={() => void alternar(r)}
            />
          ))}
        </section>
      )}

      {dados && <Paginacao info={dados} onIr={lista.irPara} ocupado={lista.carregando} />}
    </div>
  );
}
