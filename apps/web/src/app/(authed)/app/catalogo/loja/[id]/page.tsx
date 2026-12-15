/**
 * Carros da loja (/app/catalogo/loja/[id])
 *
 * Propósito: a loja como o comprador vê (10/12/2026, desenho escolhido "Carros da loja · A · Faixa
 *   preta"): um cartão preto deitado no topo — logo, nome, cidade, selos, avaliação,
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

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { CatalogItem, CatalogSort, LojaPublica } from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { IconeWhatsApp } from "@/features/flashcar/painel/IconeWhatsApp";
import { ErroDaLista, Vazio } from "@/features/flashcar/painel/Vazio";
import { naoExisteMais, toFriendlyError } from "@/lib/error-messages";
import { linkDaConversa } from "@/lib/whatsapp";
import { useAuthStore } from "@/stores/auth.store";

import { CatalogCard } from "../../_components/CatalogCard";
import { JanelaEntrega } from "../../_components/JanelaEntrega";
import { RadarOrdem, type OpcaoOrdem } from "../../_components/RadarOrdem";
import { catalogApi } from "../../_lib/catalog-api";
import { comFavorito, ERRO_FAVORITO } from "../../_lib/favoritos";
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

  const comprador = useAuthStore((s) => s.user?.role === "revendedor");
  const [loja, setLoja] = useState<LojaPublica | null>(null);
  // "sumiu" = a API disse que a loja não está disponível; senão, a mensagem do que falhou (com Tentar de novo)
  const [erroLoja, setErroLoja] = useState<{ sumiu: boolean; mensagem: string } | null>(null);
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

  const carregarLoja = useCallback((): void => {
    if (!id) return;
    setErroLoja(null);
    catalogApi
      .loja(id)
      .then((r) => setLoja(r.loja))
      .catch((e: unknown) =>
        setErroLoja({ sumiu: naoExisteMais(e), mensagem: toFriendlyError(e) }),
      );
  }, [id]);
  useEffect(() => carregarLoja(), [carregarLoja]);

  // a 1ª página troca a lista; "Ver mais carros" soma a próxima. Só vale a resposta do último pedido: trocando a
  // ordem com o "Ver mais" a caminho, a lista misturava e repetia carros.
  const pedido = useRef(0);
  const carregar = useCallback(
    async (p: number, o: CatalogSort): Promise<void> => {
      if (!id) return;
      const meu = ++pedido.current;
      setCarregando(true);
      setErroCarros(null);
      try {
        const r = await catalogApi.list({ loja: id, sort: o, page: p, pageSize: POR_PAGINA });
        if (meu !== pedido.current) return;
        setCarros((antes) => (p === 1 ? r.items : [...antes, ...r.items]));
        setTotal(r.total);
        setTotalPaginas(r.totalPages);
        setPagina(p);
      } catch (e) {
        if (meu === pedido.current) setErroCarros(toFriendlyError(e));
      } finally {
        if (meu === pedido.current) setCarregando(false);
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

  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    if (avisoTimer.current) clearTimeout(avisoTimer.current);
    avisoTimer.current = setTimeout(() => setAviso(null), 2600);
  }, []);

  // O coração salva nos Favoritos na hora (14/12/2026, igual ao Radar); se der erro, volta e avisa.
  const alternarFavorito = useCallback(
    async (c: CatalogItem) => {
      const novo = !c.favoritado;
      setCarros((antes) => comFavorito(antes, c.id, novo));
      try {
        await catalogApi.favoritar(c.id, novo);
      } catch {
        setCarros((antes) => comFavorito(antes, c.id, !novo));
        avisar(ERRO_FAVORITO);
      }
    },
    [avisar],
  );

  const voltar = (): void => {
    if (window.history.length > 1) router.back();
    else router.push("/app/catalogo");
  };

  if (erroLoja && !erroLoja.sumiu) {
    return (
      <div className="cl">
        <ErroDaLista mensagem={erroLoja.mensagem} onTentar={carregarLoja} />
      </div>
    );
  }
  if (erroLoja) {
    return (
      <div className="cl">
        <Vazio
          icone="loja"
          titulo="Essa loja não está disponível"
          acao={{ rotulo: "Voltar ao Radar", icone: "voltar", href: "/app/catalogo" }}
        />
      </div>
    );
  }

  const fretes = loja?.fretes ?? [];

  return (
    <div className="cl">
      <div className="cl-barra">
        <button type="button" className="cl-voltar" onClick={voltar}>
          <IconeDuo nome="voltar" tamanho={20} tom="tinta" />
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
              {/* o ano da loja ("Na Flashcar desde") saiu em 12/12/2026: o comprador vê só a cidade */}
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
                <span>
                  Chamar <span className="cl-wa-loja">a loja </span>no WhatsApp
                </span>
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
              onFavoritar={comprador ? alternarFavorito : undefined}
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
