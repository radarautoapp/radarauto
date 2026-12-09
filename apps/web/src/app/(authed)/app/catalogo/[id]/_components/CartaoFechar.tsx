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
 *   no WhatsApp registra o lead (onWhatsApp) como antes. "Carros da loja" ainda não existe no
 *   sistema (o catálogo não filtra por loja): avisa que abre em breve.
 * A11y: WhatsApp é link real (abre em nova aba); os outros são botões.
 */
"use client";

import type { VehicleDetail } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

const brl = (cents: number): string =>
  (cents / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

export const ICONE_WHATSAPP = (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7c-1.5 0-2.9-.4-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.7 2.6 4.1 3.6 1.5.7 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.2-.2-.2-.5-.3z"
    />
  </svg>
);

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
          <>
            {(s.verified || v.delivery) && (
              <span className="cv-selos">
                {s.verified && (
                  <span className="cv-selo verde">
                    <IconeDuo nome="check" tamanho={16} tom="verde" />
                    Verificada
                  </span>
                )}
                {v.delivery && (
                  <span className="cv-selo">
                    <IconeDuo nome="car" tamanho={16} tom="preto" />
                    Entrega disponível
                  </span>
                )}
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
          </>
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
