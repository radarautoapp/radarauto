/**
 * CartaoFechar
 *
 * Propósito: o cartão preto ao lado da foto na página do carro ("Página do carro · A + C
 *   refinado"), em 3 partes: preço + FIPE + economia + WhatsApp · a loja (selos, avaliação, desde
 *   quando) · "Carros da loja".
 * Contexto: /app/catalogo/[id]. No celular a primeira parte some (a barra fixa embaixo faz esse
 *   papel) e o cartão mostra só a loja.
 * Regras importantes: o contato é do plano premium — sem ele o backend nem manda o vendedor
 *   (seller = null): o cartão mostra o nome público da loja, o cadeado e "Desbloquear". O clique
 *   no WhatsApp registra o lead (onWhatsApp) como antes. "Carros da loja" abre a página da loja
 *   (/app/catalogo/loja/<id>, 10/12/2026).
 * Celular (11/12/2026, "o cartão preto da loja ficou muito grande… pelo menos a metade" e "remove o
 *   Avaliação e o desde… mais compacto possível"): uma linha com logo, nome, cidade e "Carros da loja";
 *   os selos, se houver, numa segunda linha; os números (Avaliação, desde) só no computador
 *   (cv-loja-info; no computador o embrulho não muda nada).
 * A11y: WhatsApp é link real (abre em nova aba); os outros são botões.
 */
"use client";

import type { VehicleDetail } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { IconeWhatsApp } from "@/features/flashcar/painel/IconeWhatsApp";

const brl = (cents: number): string =>
  (cents / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

export const ICONE_WHATSAPP = <IconeWhatsApp />;

/** O botão principal (WhatsApp, ligar ou desbloquear): o mesmo no cartão e na barra do celular. */
export function BotaoContato({
  v,
  linkWhatsApp,
  onWhatsApp,
  onUpgrade,
  curto = false,
}: {
  v: VehicleDetail;
  linkWhatsApp: string | null;
  onWhatsApp: () => void;
  onUpgrade: () => void;
  curto?: boolean;
}): JSX.Element | null {
  if (!v.premium || !v.seller) {
    return (
      <button type="button" className="cv-cta" onClick={onUpgrade}>
        <IconeDuo nome="cadeado" tamanho={20} tom="amarelo" />
        {curto ? "Desbloquear" : "Desbloquear contato"}
      </button>
    );
  }
  if (linkWhatsApp) {
    return (
      <a
        className="cv-cta"
        href={linkWhatsApp}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onWhatsApp}
      >
        {ICONE_WHATSAPP}
        {curto ? "WhatsApp" : "Chamar no WhatsApp"}
      </a>
    );
  }
  const tel = v.seller.phone.replace(/\D/g, "");
  if (!tel) return null;
  return (
    <a className="cv-cta" href={`tel:+55${tel}`}>
      <IconeDuo nome="phone" tamanho={20} tom="amarelo" />
      {curto ? "Ligar" : "Ligar para a loja"}
    </a>
  );
}

interface CartaoFecharProps {
  v: VehicleDetail;
  linkWhatsApp: string | null;
  onWhatsApp: () => void;
  onUpgrade: () => void;
  onCarrosDaLoja: () => void;
  /** Abre os freteiros da loja (o selo "Entrega disponível" vira botão quando há freteiro). */
  onEntrega?: () => void;
}

export function CartaoFechar(props: CartaoFecharProps): JSX.Element {
  const { v, onCarrosDaLoja } = props;
  const economia = v.fipe > v.price ? v.fipe - v.price : 0;
  const s = v.premium ? v.seller : null;
  const nome = s?.name || v.storeName;
  const iniciais =
    s?.initials ||
    nome
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase();

  return (
    <aside className={`cv-fechar${s ? "" : " trancado"}`} aria-label="Preço e vendedor">
      <div className="cv-g1">
        <span className="cv-preco">R$ {brl(v.price)}</span>
        <span className="cv-fipe-linha">
          {v.fipe > 0 && (
            <span className="cv-fipe">
              FIPE <s>R$ {brl(v.fipe)}</s>
            </span>
          )}
          {economia > 0 && (
            <span className="cv-economia">
              <IconeDuo nome="money" tamanho={18} tom="verde" />
              R$ {brl(economia)} abaixo da FIPE
            </span>
          )}
        </span>
        <BotaoContato {...props} />
      </div>

      <div className="cv-loja">
        <span className="cv-loja-topo">
          <span className="cv-loja-logo" aria-hidden="true">
            {s?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.logoUrl} alt="" />
            ) : (
              iniciais
            )}
          </span>
          <span className="cv-loja-txt">
            <strong>{nome}</strong>
            <span>{s ? `${s.city} (${s.state})` : `${v.city} (${v.state})`}</span>
          </span>
        </span>
        {s ? (
          <span className="cv-loja-info">
            {(s.verified || v.delivery) && (
              <span className="cv-selos">
                {s.verified && (
                  <span className="cv-selo verde">
                    <IconeDuo nome="check" tamanho={16} tom="verde" />
                    Verificada
                  </span>
                )}
                {v.delivery &&
                  ((v.fretes?.length ?? 0) > 0 && props.onEntrega ? (
                    <button
                      type="button"
                      className="cv-selo cv-selo-botao"
                      onClick={props.onEntrega}
                    >
                      <IconeDuo nome="car" tamanho={16} tom="preto" />
                      Entrega disponível
                    </button>
                  ) : (
                    <span className="cv-selo">
                      <IconeDuo nome="car" tamanho={16} tom="preto" />
                      Entrega disponível
                    </span>
                  ))}
              </span>
            )}
            <span className="cv-stats">
              <span className="cv-stat">
                <span>Avaliação</span>
                <strong>
                  {s.rating > 0 ? `${s.rating.toFixed(1).replace(".", ",")} ★` : "Nova"}
                </strong>
              </span>
              <span className="cv-stat">
                <span>Na Flashcar</span>
                <strong>{s.since > 0 ? `desde ${s.since}` : "—"}</strong>
              </span>
            </span>
          </span>
        ) : (
          <span className="cv-loja-tranca">
            <IconeDuo nome="cadeado" tamanho={20} tom="preto" />
            Telefone, WhatsApp e avaliação da loja ficam no plano Premium.
          </span>
        )}
      </div>

      {s && (
        <div className="cv-g3">
          <button type="button" className="cv-carros" onClick={onCarrosDaLoja}>
            <span>
              <IconeDuo nome="loja" tamanho={20} tom="preto" />
              Carros da loja
            </span>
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
          </button>
        </div>
      )}
    </aside>
  );
}
