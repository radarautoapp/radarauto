/**
 * /app/admin/carros — [ADMIN] Todos os carros de todas as lojas.
 *
 * Visual: o mesmo das telas Lojistas e Revendedores (padrão aprovado): busca no topo, pílulas
 * (Todos, No ar, Aguardando, Pausados, Vendidos), um carro por linha (foto, marca/modelo/ano,
 * versão, preço e quanto está abaixo da FIPE, loja e cidade, cadastro) e, à direita, a situação do
 * anúncio, o aviso "Loja inativa" quando for o caso, visitas e interessados.
 * Lógica: GET /admin/carros de 20 em 20, com busca (marca, modelo, versão, placa ou loja) e filtro
 * no servidor (useListaAdmin + Paginacao). Só leitura. O nome abre a página do carro quando ele
 * está na vitrine (no ar e loja ativa); ?filtro=ativos abre filtrado (vem do Painel).
 * Regras importantes: só o admin vê (quem não é admin volta pro /app). Sem subtítulo.
 */
"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { CarroAdmin, CarrosAdminResponse, ListaAdminQuery } from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { carrosAdminApi } from "@/lib/carros-admin-api";
import { useAuthStore } from "@/stores/auth.store";

import { Paginacao } from "../_components/Paginacao";
import { useListaAdmin } from "../_components/useListaAdmin";

type Filtro = "todos" | "ativos" | "aguardando" | "pausados" | "vendidos";

const SITUACAO: Record<NonNullable<CarroAdmin["status"]>, { texto: string; classe: string }> = {
  ACTIVE: { texto: "No ar", classe: "ativo" },
  PENDING: { texto: "Aguardando", classe: "aguardando" },
  INACTIVE: { texto: "Pausado", classe: "pausado" },
  SOLD: { texto: "Vendido", classe: "vendido" },
  DRAFT: { texto: "Rascunho", classe: "outro" },
  EXPIRED: { texto: "Vencido", classe: "outro" },
  BLOCKED: { texto: "Bloqueado", classe: "outro" },
};

const reais = (centavos: number): string =>
  (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
const data = (iso: string): string => new Date(iso).toLocaleDateString("pt-BR");
const mil = (n: number): string => n.toLocaleString("pt-BR");

function filtroDaUrl(): Filtro {
  if (typeof window === "undefined") return "todos";
  const f = new URLSearchParams(window.location.search).get("filtro");
  return f === "ativos" || f === "aguardando" || f === "pausados" || f === "vendidos" ? f : "todos";
}

const buscarCarros = (params: ListaAdminQuery): Promise<CarrosAdminResponse> =>
  carrosAdminApi.listar(params);

function LinhaCarro({ c }: { c: CarroAdmin }): JSX.Element {
  const nome = `${c.brand} ${c.model} ${c.year}`; // um ano só (15/12/2026)
  const naVitrine = c.status === "ACTIVE" && c.loja.ativa;
  const abaixo = c.fipe > 0 ? Math.round(((c.fipe - c.price) / c.fipe) * 100) : 0;
  const situacao = c.status ? SITUACAO[c.status] : { texto: "Sem anúncio", classe: "outro" };
  return (
    <div className="ad-loja ad-carro">
      {c.foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ad-carro-foto" src={c.foto} alt="" loading="lazy" />
      ) : (
        <span className="ad-carro-foto ad-carro-sem-foto" aria-hidden="true">
          <IconeDuo nome="car" tamanho={26} tom="cinza" />
        </span>
      )}
      <span className="ad-loja-txt">
        <span className="ad-loja-nome">
          <span className="ad-carro-titulo">
            {naVitrine ? (
              <Link className="ad-carro-nome" href={`/app/catalogo/${c.id}`} prefetch={false}>
                {nome}
              </Link>
            ) : (
              nome
            )}
          </span>{" "}
          <span className="ad-loja-cid">
            <span className="ad-loja-ponto">· </span>
            {c.version}
          </span>
        </span>
        <span className="ad-loja-dono">
          <span className="ad-carro-preco">{reais(c.price)}</span>
          {abaixo > 0 && <span className="ad-carro-desc"> · {abaixo}% abaixo da FIPE</span>}
          {` · ${mil(c.km)} km`}
        </span>
        <span className="ad-loja-cnpj">
          {c.loja.name} · {c.city}/{c.state} · cadastrado em {data(c.createdAt)}
        </span>
      </span>
      <span className="ad-carro-lado">
        <span className="ad-situacoes">
          <span className={`ad-situacao ${situacao.classe}`}>{situacao.texto}</span>
          {!c.loja.ativa && <span className="ad-situacao loja-inativa">Loja inativa</span>}
        </span>
        <span className="ad-carro-numeros">
          {mil(c.views)} {c.views === 1 ? "visita" : "visitas"} · {mil(c.interessados)}{" "}
          {c.interessados === 1 ? "interessado" : "interessados"}
        </span>
      </span>
    </div>
  );
}

export default function AdminCarrosPage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const admin = user?.role === "admin";
  const [filtroInicial] = useState<Filtro>(filtroDaUrl);
  const lista = useListaAdmin(buscarCarros, { filtroInicial, ativo: admin });
  const { dados } = lista;

  useEffect(() => {
    if (user && user.role !== "admin") router.replace("/app");
  }, [user, router]);

  if (!user || !admin) {
    return <div className="ad" />;
  }

  const pilulas: [Filtro, string, number | undefined][] = [
    ["todos", "Todos", dados?.contagem.todos],
    ["ativos", "No ar", dados?.contagem.ativos],
    ["aguardando", "Aguardando", dados?.contagem.aguardando],
    ["pausados", "Pausados", dados?.contagem.pausados],
    ["vendidos", "Vendidos", dados?.contagem.vendidos],
  ];
  const carros = dados?.carros ?? null;
  const buscando = lista.buscaValendo.length > 0;

  return (
    <div className="ad">
      <div className="rd-cab">
        <div className="rd-cab-txt">
          <h1 className="pn-h1">Carros</h1>
        </div>
        <label className="rd-busca">
          <IconeDuo nome="search" tamanho={20} />
          <input
            type="search"
            aria-label="Buscar marca, modelo, placa ou loja"
            placeholder="Buscar marca, modelo, placa ou loja"
            value={lista.busca}
            onChange={(e) => lista.setBusca(e.target.value)}
          />
        </label>
        <BotaoAvisos className="pn-so-computador" />
      </div>

      <nav className="ad-pilulas" aria-label="Filtrar carros">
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
          {!carros && (
            <button type="button" className="ad-erro-botao" onClick={() => void lista.recarregar()}>
              Tentar de novo
            </button>
          )}
        </div>
      )}

      {lista.carregando && !carros && (
        <div className="ad-lista" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ad-loja">
              <span className="ad-carro-foto ad-esq" />
              <span className="ad-loja-txt">
                <span className="ad-esq ad-esq-linha" />
                <span className="ad-esq ad-esq-linha ad-esq-curta" />
              </span>
            </div>
          ))}
        </div>
      )}

      {carros && carros.length === 0 && (
        <p className="ad-vazio-grande">
          {buscando
            ? `Nenhum carro com "${lista.buscaValendo}".`
            : lista.filtro === "todos"
              ? "Nenhum carro cadastrado ainda."
              : "Nenhum carro aqui."}
        </p>
      )}

      {carros && carros.length > 0 && (
        <section
          className={`ad-lista${lista.carregando ? " atualizando" : ""}`}
          aria-label="Carros"
          aria-busy={lista.carregando || undefined}
        >
          {carros.map((c) => (
            <LinhaCarro key={c.id} c={c} />
          ))}
        </section>
      )}

      {dados && <Paginacao info={dados} onIr={lista.irPara} ocupado={lista.carregando} />}
    </div>
  );
}
