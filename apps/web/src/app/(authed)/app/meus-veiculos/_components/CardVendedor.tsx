/**
 * CardVendedor
 *
 * Propósito: o card A do design system virado pro vendedor — a foto é o card, com a etiqueta da
 *   FIPE e a situação do anúncio no lugar do coração; a ficha branca traz nome, ano/km, preço, os
 *   números (visualizações e favoritos) e as ações: o WhatsApp (manda o anúncio pros contatos ou
 *   grupos, sem o link e com a foto junto), editar, pausar/reativar, vender/reverter e excluir.
 *   Vender e excluir ficam à mostra quando cabem na linha; só quando falta espaço (celular) eles
 *   vão pro "⋯" (pedido de 09/12/2026: "o ⋯ só faz sentido se não tiver espaço no card").
 * Contexto: grade de /app/meus-veiculos. Desenho aprovado: "Meus veículos · A · Vitrine da loja".
 *   Classes do card do Radar (pv-*) + as do vendedor (mv-*, em meus-veiculos.css).
 * Regras importantes: só mostra e chama os callbacks da página, com as regras de antes: aprovar só
 *   quem pode (canApprove) e com o carro pendente; pausar/reativar só ativo ou pausado; vender a
 *   partir de ativo/pausado e reverter quando vendido. O backend valida tudo de novo.
 *   Dois preços (10/12/2026): o dono vê o de venda (o que o comprador vê) e, quando é diferente, o do
 *   cliente embaixo; o funcionário só recebe o do cliente (a API não manda o de venda pra ele). Carro
 *   aguardando ainda não tem preço de venda: mostra o do cliente.
 *   WhatsApp (12/12/2026): também pro negociador, logo que ele cadastra. Desde 14/12/2026 a mensagem é
 *   a mesma do "Compartilhar anúncio" da página do carro, sem o link e com a capa junto; só leva o
 *   preço de venda quando quem envia vê esse preço e o carro está no ar (o do cliente nunca vai).
 *   O dono abre o anúncio "como o comprador vê" pela foto ou pelo nome (abreAnuncio).
 * A11y: cada botão diz o nome do carro; o "⋯" tem aria-expanded e fecha com Esc ou clique fora.
 *   O "⋯" abre de baixo no celular e numa janela no meio da tela no computador (FolhaOuBalao).
 * Performance: um ResizeObserver por card mede se tudo cabe (useCabeNoRodape).
 */
"use client";

import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import type { VehicleListItem } from "@radar/types";

import { IconeDuo, type NomeIcone, type TomIcone } from "@/features/flashcar/painel/IconeDuo";
import { usePopAberto } from "@/features/flashcar/painel/usePopAberto";

import { faltaPraSair } from "./VitrineLoja";
import { FolhaOuBalao } from "@/features/flashcar/painel/FolhaOuBalao";
import { IconeWhatsApp } from "@/features/flashcar/painel/IconeWhatsApp";
import {
  linkDoWhatsApp,
  linkDoWhatsAppWeb,
  mensagemDoCarro,
  precoDaMensagem,
  vaiComLink,
} from "@/lib/compartilhar-carro";
import { noCelular, useFotoPraEnviar, useJaApareceu } from "@/lib/useFotoPraEnviar";
import { useAuthStore } from "@/stores/auth.store";

const brl = (cents: number): string =>
  (cents / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

interface Situacao {
  texto: string;
  classe: string;
  icone?: NomeIcone;
  tom?: TomIcone;
}

function situacao(v: VehicleListItem, podeAprovar: boolean): Situacao {
  switch (v.status) {
    case "ACTIVE": {
      const sai = faltaPraSair(v.expiresAt);
      if (sai?.perto)
        return {
          texto: sai.texto === "agora" ? "Saindo do ar" : `Sai em ${sai.texto}`,
          classe: "urgente",
          icone: "clock",
          tom: "vermelho",
        };
      return {
        texto: sai ? `No ar · ${sai.texto}` : "No ar",
        classe: "ar",
        icone: "clock",
        tom: "verde",
      };
    }
    case "PENDING":
      return { texto: podeAprovar ? "Aguardando você" : "Aguardando aprovação", classe: "espera" };
    case "INACTIVE":
      return { texto: "Pausado", classe: "pausado", icone: "pause", tom: "cinza" };
    case "SOLD":
      return { texto: "Vendido", classe: "vendido" };
    case "EXPIRED":
      return { texto: "Expirado", classe: "alerta" };
    case "BLOCKED":
      return { texto: "Bloqueado", classe: "alerta" };
    default:
      return { texto: "Rascunho", classe: "pausado" };
  }
}

export interface CardVendedorProps {
  vehicle: VehicleListItem;
  canApprove: boolean;
  approving: boolean;
  busy: boolean;
  onApprove: () => void;
  onEdit: () => void;
  onTogglePause: () => void;
  onToggleSold: () => void;
  onDelete: () => void;
  /** Nome da loja, pra mensagem de compartilhar (sem ele, vai "Flashcar"). */
  loja?: string | null;
  /** Dono da loja: a foto e o nome abrem o anúncio como o comprador vê (o funcionário não abre). */
  abreAnuncio?: boolean;
}

/** Link quando tem endereço; senão, o mesmo bloco sem link. */
function Ancora({
  href,
  className,
  children,
}: {
  href: string | null;
  className: string;
  children: ReactNode;
}): JSX.Element {
  return href ? (
    // a foto repete o link do nome: fica fora do Tab e do leitor de tela. Sem prefetch: cada card na tela pedia a
    // página do carro, e esses pedidos passam pela hospedagem do flashcar.store (15/12/2026)
    <Link href={href} className={className} prefetch={false} tabIndex={-1} aria-hidden="true">
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

export function CardVendedor(props: CardVendedorProps): JSX.Element {
  const { vehicle: v, canApprove, approving, busy, onApprove, onEdit, onTogglePause } = props;
  const sit = situacao(v, canApprove);
  const nome = `${v.brand} ${v.model}`;
  const ativo = v.status === "ACTIVE";
  const vendido = v.status === "SOLD";
  const podePausar = ativo || v.status === "INACTIVE";
  const aprovarAqui = canApprove && v.pendingApproval;
  // carro aguardando (ou funcionário): ainda não há preço de venda à vista, vale o do cliente
  const semPrecoDeVenda = v.price === null || v.pendingApproval;
  const preco = semPrecoDeVenda ? (v.clientPrice ?? v.price ?? 0) : (v.price ?? 0);
  const doCliente = !semPrecoDeVenda && v.clientPrice !== null && v.clientPrice !== v.price;
  const diff = v.fipe > 0 && preco > 0 ? Math.round(((preco - v.fipe) / v.fipe) * 100) : 0;
  const linkAnuncio = props.abreAnuncio ? `/app/catalogo/${v.id}` : null;
  // vender/reverter e excluir ficam à mostra quando cabem; senão vão pro "⋯" (com 1 só, nunca há "⋯")
  const pe = useRef<HTMLDivElement>(null);
  const venda = podePausar || vendido;
  // WhatsApp (no ar ou aguardando), Editar e Pausar ficam sempre à mostra
  const fixas = (ativo || v.status === "PENDING" ? 1 : 0) + 1 + (podePausar ? 1 : 0);
  const extras = (venda ? 1 : 0) + 1;
  const cabeTudo = useCabeNoRodape(pe, fixas + extras, `${v.views}-${v.favorites}`);
  const comMais = extras > 1 && !cabeTudo;

  return (
    <article className={`pv-card mv-card${busy ? " ocupada" : ""}${vendido ? " vendido" : ""}`}>
      <Ancora href={linkAnuncio} className="pv-foto">
        {v.coverPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.coverPhoto} alt={`${nome} ${v.year}`} loading="lazy" decoding="async" />
        ) : (
          <IconeDuo nome="car" tamanho={44} tom="cinza" />
        )}
        {vendido && (
          <span className="mv-carimbo" aria-hidden="true">
            VENDIDO
          </span>
        )}
        {diff < 0 && <span className="pv-etiqueta">{diff}% FIPE</span>}
        <span className={`mv-situacao ${sit.classe}`}>
          {sit.icone && <IconeDuo nome={sit.icone} tamanho={16} tom={sit.tom} />}
          {sit.texto}
        </span>
      </Ancora>

      <div className="pv-ficha">
        <h3>
          {linkAnuncio ? (
            <Link
              href={linkAnuncio}
              className="mv-nome-link"
              prefetch={false}
              title="Ver como o comprador vê"
            >
              {nome}
            </Link>
          ) : (
            nome
          )}
        </h3>
        <span className="pv-meta">
          {v.year} · {v.km.toLocaleString("pt-BR")} km
        </span>
        <div className="pv-preco">
          <strong>R$ {brl(preco)}</strong>
          {v.fipe > 0 && <s>FIPE R$ {brl(v.fipe)}</s>}
        </div>
        {semPrecoDeVenda && <span className="mv-preco-cliente">Preço do cliente</span>}
        {doCliente && (
          <span className="mv-preco-cliente">Preço do cliente: R$ {brl(v.clientPrice ?? 0)}</span>
        )}

        <div className="mv-card-pe" ref={pe}>
          {aprovarAqui ? (
            <>
              <span className="mv-quem">
                por <strong>{v.createdByName}</strong>
              </span>
              {/* editar e excluir também (15/12/2026): pra tirar um cadastro repetido era preciso pôr no ar antes */}
              <span className="mv-acoes">
                <button
                  type="button"
                  className="mv-redondo"
                  aria-label={`Editar ${nome}`}
                  title="Editar"
                  onClick={onEdit}
                  disabled={busy || approving}
                >
                  <IconeDuo nome="edit" tamanho={20} />
                </button>
                <button
                  type="button"
                  className="mv-redondo"
                  aria-label={`Excluir ${nome}`}
                  title="Excluir"
                  onClick={props.onDelete}
                  disabled={busy || approving}
                >
                  <IconeDuo nome="trash" tamanho={20} />
                </button>
                <button
                  type="button"
                  className="mv-aprovar"
                  onClick={onApprove}
                  disabled={busy || approving}
                >
                  <IconeDuo nome="check" tamanho={18} tom="fav" />
                  {approving ? "Aprovando…" : "Aprovar"}
                </button>
              </span>
            </>
          ) : (
            <>
              <span className="mv-numeros">
                <span title="Visualizações">
                  <IconeDuo nome="eye" tamanho={18} tom="cinza" />
                  {v.views.toLocaleString("pt-BR")}
                  <span className="sr-only"> visualizações</span>
                </span>
                <span title="Favoritos">
                  <IconeDuo nome="heart" tamanho={18} tom="cinza" />
                  {v.favorites.toLocaleString("pt-BR")}
                  <span className="sr-only"> favoritos</span>
                </span>
              </span>
              <span className="mv-acoes">
                {(ativo || v.status === "PENDING") && (
                  <BotaoWhatsApp carro={v} loja={props.loja} nome={nome} />
                )}
                <button
                  type="button"
                  className="mv-redondo"
                  aria-label={`Editar ${nome}`}
                  title="Editar"
                  onClick={onEdit}
                  disabled={busy}
                >
                  <IconeDuo nome="edit" tamanho={20} />
                </button>
                {podePausar && (
                  <button
                    type="button"
                    className="mv-redondo"
                    aria-label={`${ativo ? "Pausar" : "Reativar"} ${nome}`}
                    title={ativo ? "Pausar anúncio" : "Reativar anúncio"}
                    onClick={onTogglePause}
                    disabled={busy}
                  >
                    <IconeDuo nome={ativo ? "pause" : "bolt"} tamanho={20} />
                  </button>
                )}
                {comMais ? (
                  <MaisAcoes {...props} nome={nome} />
                ) : (
                  <>
                    {venda && (
                      <button
                        type="button"
                        className="mv-redondo"
                        aria-label={
                          vendido ? `Reverter venda de ${nome}` : `Marcar ${nome} como vendido`
                        }
                        title={vendido ? "Reverter venda" : "Marcar como vendido"}
                        onClick={props.onToggleSold}
                        disabled={busy}
                      >
                        <IconeDuo nome="money" tamanho={20} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="mv-redondo"
                      aria-label={`Excluir ${nome}`}
                      title="Excluir"
                      onClick={props.onDelete}
                      disabled={busy}
                    >
                      <IconeDuo nome="trash" tamanho={20} />
                    </button>
                  </>
                )}
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

// no servidor não há layout pra medir (o card só aparece no navegador, mas sem aviso do React)
const useMedida = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * true quando todos os botões de ação cabem numa linha no rodapé do card, ao lado dos números.
 * Mede de verdade (largura do rodapé, dos números e do botão redondo, e os vãos do CSS) e mede de
 * novo quando o card ou os números mudam de tamanho. Começa em false (com o "⋯") e troca antes de
 * a tela pintar.
 */
function useCabeNoRodape(
  pe: RefObject<HTMLDivElement | null>,
  botoes: number,
  conteudo: string,
): boolean {
  const [cabe, setCabe] = useState(false);
  useMedida(() => {
    const el = pe.current;
    const numeros = el?.querySelector<HTMLElement>(".mv-numeros");
    if (!el || !numeros) return;
    const medir = (): void => {
      const acoes = el.querySelector<HTMLElement>(".mv-acoes");
      const botao = acoes?.querySelector<HTMLElement>(".mv-redondo");
      if (!acoes || !botao) return;
      const vaoAcoes = parseFloat(getComputedStyle(acoes).columnGap) || 0;
      const vaoPe = parseFloat(getComputedStyle(el).columnGap) || 0;
      const precisa =
        numeros.scrollWidth + vaoPe + botoes * botao.offsetWidth + (botoes - 1) * vaoAcoes;
      setCabe(precisa <= el.clientWidth);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    ro.observe(numeros);
    return () => ro.disconnect();
  }, [pe, botoes, conteudo]);
  return cabe;
}

/**
 * Manda o anúncio no WhatsApp com a mesma mensagem da página do carro e a foto junto (14/12/2026). O link
 * vai quando o carro está aprovado (no ar), menos pro negociador, que nunca manda link (vaiComLink; 14/12/2026
 * à tarde: "perfil do negociador não gera link em momento algum"); aguardando aprovação, sem o link. No celular, abre o compartilhar do aparelho com
 * a capa e o texto (useFotoPraEnviar) e lá a pessoa toca no WhatsApp; sem a foto pronta, o link direto
 * (o app do celular mantém emojis e quebras de linha). No computador, um clique abre o WhatsApp Web com a
 * mensagem pronta (o aplicativo do computador quebrava emojis e linhas); com o carro no ar a foto vem na
 * prévia do link — foto e texto de uma vez (14/12/2026: "precisa ir tudo junto de uma vez").
 */
function BotaoWhatsApp({
  carro,
  loja,
  nome,
}: {
  carro: VehicleListItem;
  loja?: string | null;
  nome: string;
}): JSX.Element {
  const papel = useAuthStore((s) => s.user?.role);
  // o "Por": dono e gestor = o de venda, só no ar; negociador = o preço do cliente (15/12/2026)
  const dados = { ...carro, price: precoDaMensagem(carro, papel) };
  // no ar vai com o link; aguardando, ou quem manda é o negociador, vai sem (14/12/2026)
  const comLink = vaiComLink(carro.status, papel);
  const texto = mensagemDoCarro(dados, loja, { comLink });
  const link = linkDoWhatsApp(dados, loja, { comLink });
  const [botao, aVista] = useJaApareceu<HTMLAnchorElement>();
  const foto = useFotoPraEnviar(carro.coverPhoto, nome, aVista);

  function enviar(e: React.MouseEvent<HTMLAnchorElement>): void {
    if (noCelular()) {
      if (!foto) return; // celular sem a foto pronta: segue o link direto do WhatsApp
      e.preventDefault();
      navigator.share({ files: [foto], text: texto }).catch((erro: unknown) => {
        // fechou o compartilhar: nada; outro erro: tenta o link direto (só o texto)
        if (erro instanceof DOMException && erro.name === "AbortError") return;
        window.open(link, "_blank", "noopener,noreferrer");
      });
      return;
    }
    // computador: o WhatsApp Web com a mensagem pronta (com o carro no ar, a foto vem na prévia do link)
    e.preventDefault();
    window.open(linkDoWhatsAppWeb(dados, loja, { comLink }), "_blank", "noopener,noreferrer");
  }

  return (
    <a
      ref={botao}
      className="mv-redondo mv-whats"
      href={link}
      onClick={enviar}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Enviar ${nome} no WhatsApp`}
      title="Enviar no WhatsApp"
    >
      <IconeWhatsApp />
    </a>
  );
}

/** O "⋯" de cada carro (só quando vender/reverter e excluir não cabem à mostra). */
function MaisAcoes({
  vehicle: v,
  busy,
  onToggleSold,
  onDelete,
  nome,
}: CardVendedorProps & { nome: string }): JSX.Element {
  const { aberto, setAberto, raiz } = usePopAberto();
  const vendido = v.status === "SOLD";
  const podeVender = v.status === "ACTIVE" || v.status === "INACTIVE";
  const escolher = (acao: () => void) => (): void => {
    setAberto(false);
    acao();
  };

  return (
    <div ref={raiz} className="pn-pop-raiz">
      <button
        type="button"
        className="mv-redondo"
        aria-label={`Mais ações de ${nome}`}
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        disabled={busy}
      >
        <IconeDuo nome="more" tamanho={20} tom="amarelo" />
      </button>
      <FolhaOuBalao
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo={nome}
        classeBalao="pn-pop mv-pop"
        noComputador="janela"
        raiz={raiz}
      >
        <>
          {(podeVender || vendido) && (
            <button
              type="button"
              role="menuitem"
              className="pn-pop-item"
              onClick={escolher(onToggleSold)}
            >
              <IconeDuo nome="money" tamanho={20} />
              {vendido ? "Reverter venda" : "Marcar como vendido"}
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className="pn-pop-item mv-pop-excluir"
            onClick={escolher(onDelete)}
          >
            <IconeDuo nome="trash" tamanho={20} />
            Excluir
          </button>
        </>
      </FolhaOuBalao>
    </div>
  );
}
