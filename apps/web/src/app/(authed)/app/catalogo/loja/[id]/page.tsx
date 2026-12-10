/**
 * Carros da loja (/app/catalogo/loja/[id])
 *
 * Propósito: a loja como o comprador vê (10/12/2026, desenho escolhido "Carros da loja · A · Faixa
 *   preta"): um cartão preto deitado no topo — logo, nome, cidade, selos, avaliação, desde quando,
 *   quantos carros no ar e o WhatsApp da loja — e, embaixo, os carros dela no card do Radar, com a
 *   mesma ordem (e lista/grade) do Radar.
 * Contexto: aberta pelo "Carros da loja" da página do carro. Só pro comprador: loja não compra
 *   (lib/nav-config manda loja de volta pro início; a API recusa).
 * Regras importantes: a loja vem do GET /catalog/lojas/:id (só loja liberada pra vender); os carros do
 *   GET /catalog?loja=<id> (as mesmas regras da vitrine), de 24 em 24 com "Ver mais carros". "Entrega
 *   disponível" abre os freteiros (JanelaEntrega). Não gera interessado: os interessados nascem na
 *   página do carro.
 * A11y: o nome da loja é o h1; selos e botões dizem o que fazem; o WhatsApp é link de verdade.
 */
"use client";

import { ArrowLeft, Store } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { CatalogItem, CatalogSort, LojaPublica } from "@radar/types";
import { EmptyState } from "@radar/ui";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { IconeWhatsApp } from "@/features/flashcar/painel/IconeWhatsApp";
import { toFriendlyError } from "@/lib/error-messages";
import { linkDaConversa } from "@/lib/whatsapp";

import { CatalogCard } from "../../_components/CatalogCard";
import { JanelaEntrega } from "../../_components/JanelaEntrega";
import { RadarOrdem, type OpcaoOrdem } from "../../_components/RadarOrdem";
import { catalogApi } from "../../_lib/catalog-api";
import "./loja-publica.css";

const POR_PAGINA = 24;

const ORDENS: OpcaoOrdem[] = [
  { id: "relevance", label: "Relevância", hint: "Radar Score" },
  { id: "price_asc", label: "Menor preço" },
  { id: "price_desc", label: "Maior preço" },
  { id: "recent", label: "Mais recentes" },
];

export default function CarrosDaLojaPage(): JSX.Element {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [loja, setLoja] = useState<LojaPublica | null>(null);
  const [erroLoja, setErroLoja] = useState<string | null>(null);
  const [carros, setCarros] = useState<CatalogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erroCarros, setErroCarros] = useState<string | null>(null);
  const [ordem, setOrdem] = useState<CatalogSort>("relevance");
  const [vista, setVista] = useState<"grid" | "list">("grid");
  const [entregaAberta, setEntregaAberta] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const avisoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!id) return;
    catalogApi
      .loja(id)
      .then((r) => setLoja(r.loja))
      .catch((e: unknown) => setErroLoja(toFriendlyError(e)));
  }, [id]);

  // a 1ª página troca a lista; "Ver mais carros" soma a próxima
  const carregar = useCallback(
    async (p: number, o: CatalogSort): Promise<void> => {
      if (!id) return;
      setCarregando(true);
      setErroCarros(null);
      try {
        const r = await catalogApi.list({ loja: id, sort: o, page: p, pageSize: POR_PAGINA });
        setCarros((antes) => (p === 1 ? r.items : [...antes, ...r.items]));
        setTotal(r.total);
        setTotalPaginas(r.totalPages);
        setPagina(p);
      } catch (e) {
        setErroCarros(toFriendlyError(e));
      } finally {
        setCarregando(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void carregar(1, ordem);
  }, [carregar, ordem]);

  useEffect(
    () => () => {
      if (avisoTimer.current) clearTimeout(avisoTimer.current);
    },
    [],
  );

  // Favoritos ainda não existe: o coração avisa (igual ao Radar)
  const avisarFavoritos = useCallback(() => {
    setAviso("Favoritos abre em breve.");
    if (avisoTimer.current) clearTimeout(avisoTimer.current);
    avisoTimer.current = setTimeout(() => setAviso(null), 2600);
  }, []);

  const voltar = (): void => {
    if (window.history.length > 1) router.back();
    else router.push("/app/catalogo");
  };

  if (erroLoja) {
    return (
      <div className="cl">
        <EmptyState
          icon={Store}
          title="Loja indisponível"
          description={erroLoja}
          cta={{
            label: "Voltar ao Radar",
            onClick: () => router.push("/app/catalogo"),
            icon: ArrowLeft,
          }}
        />
      </div>
    );
  }

  const fretes = loja?.fretes ?? [];

  return (
    <div className="cl">
      <div className="cl-barra">
        <button type="button" className="cl-voltar" onClick={voltar}>
          <ArrowLeft size={20} aria-hidden="true" />
          Voltar
        </button>
        <span className="cl-barra-fim">
          <BotaoAvisos className="pn-so-computador" />
        </span>
      </div>

      {loja ? (
        <section className="cl-loja" aria-label="A loja">
          <div className="cl-loja-esq">
            <div className="cl-loja-id">
              {loja.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="cl-avatar" src={loja.logoUrl} alt="" />
              ) : (
                <span className="cl-avatar" aria-hidden="true">
                  {loja.initials}
                </span>
              )}
              <div className="cl-loja-nome">
                <h1 className="cl-nome">{loja.name}</h1>
                <span className="cl-cidade">
                  {loja.city} ({loja.state})
                </span>
              </div>
            </div>
            {(loja.verified || loja.delivery) && (
              <div className="cl-selos">
                {loja.verified && (
                  <span className="cl-selo verde">
                    <IconeDuo nome="shield" tamanho={16} tom="verde" />
                    Verificada
                  </span>
                )}
                {loja.delivery &&
                  (fretes.length > 0 ? (
                    <button
                      type="button"
                      className="cl-selo cl-selo-botao"
                      onClick={() => setEntregaAberta(true)}
                    >
                      <IconeDuo nome="car" tamanho={16} tom="amarelo" />
                      Entrega disponível
                    </button>
                  ) : (
                    <span className="cl-selo">
                      <IconeDuo nome="car" tamanho={16} tom="amarelo" />
                      Entrega disponível
                    </span>
                  ))}
              </div>
            )}
          </div>
          <div className="cl-loja-dir">
            <div className="cl-tiles">
              <span className="cl-tile">
                <span className="cl-tile-rot">Avaliação</span>
                <span className="cl-tile-valor">
                  {loja.rating > 0 ? `${loja.rating.toFixed(1).replace(".", ",")} ★` : "Nova"}
                </span>
              </span>
              <span className="cl-tile">
                <span className="cl-tile-rot">Na Flashcar</span>
                <span className="cl-tile-valor">
                  {loja.since > 0 ? `desde ${loja.since}` : "—"}
                </span>
              </span>
              <span className="cl-tile">
                <span className="cl-tile-rot">No ar</span>
                <span className="cl-tile-valor">
                  {loja.carrosNoAr} {loja.carrosNoAr === 1 ? "carro" : "carros"}
                </span>
              </span>
            </div>
            {loja.whatsapp && (
              <a
                className="cl-wa"
                href={linkDaConversa(
                  loja.whatsapp,
                  `Olá! Vi os carros da ${loja.name} na Flashcar.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconeWhatsApp />
                Chamar a loja no WhatsApp
              </a>
            )}
          </div>
        </section>
      ) : (
        <div className="cl-loja cl-esqueleto" aria-hidden="true" />
      )}

      <div className="cl-secao">
        <h2 className="cl-titulo">
          Carros da loja
          {!carregando || carros.length > 0 ? <span className="cl-conta">{total}</span> : null}
        </h2>
        <RadarOrdem
          opcoes={ORDENS}
          ordem={ordem}
          onOrdem={setOrdem}
          vista={vista}
          onVista={setVista}
        />
      </div>

      {erroCarros ? (
        <p className="cl-vazio" role="alert">
          {erroCarros}
        </p>
      ) : !carregando && carros.length === 0 ? (
        <p className="cl-vazio">Essa loja não tem carro no ar agora.</p>
      ) : (
        <div className={`rd-grade${vista === "list" ? " lista" : ""}`}>
          {carros.map((v, idx) => (
            <CatalogCard
              key={v.id || `locked-${idx}`}
              v={v}
              list={vista === "list"}
              onFavoritar={avisarFavoritos}
            />
          ))}
        </div>
      )}

      {pagina < totalPaginas && (
        <div className="cl-mais">
          <button
            type="button"
            className="cl-mais-botao"
            onClick={() => void carregar(pagina + 1, ordem)}
            disabled={carregando}
          >
            {carregando ? "Carregando…" : "Ver mais carros"}
          </button>
        </div>
      )}

      {aviso && (
        <div className="rd-toast" role="status">
          {aviso}
        </div>
      )}

      {loja && (
        <JanelaEntrega
          fretes={fretes}
          loja={loja.name}
          aberta={entregaAberta}
          onFechar={() => setEntregaAberta(false)}
        />
      )}
    </div>
  );
}
