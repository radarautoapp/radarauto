/**
 * CartaoInteressado
 *
 * Propósito: um interessado num carro da loja, no visual "Visualizações · B · Quentes primeiro":
 *   iniciais na cor da temperatura, nome, quando viu por último, os pontos (0–100) com a barra,
 *   o carro que ele olhou, o que ele fez e o número, que abre a conversa no WhatsApp (10/12/2026).
 * Contexto: colunas Quentes / Mornos / Frios de /app/interessados.
 * Regras importantes: o telefone vem do backend pros quentes e mornos e pra quem tentou contato
 *   (14/12/2026; o frio fica sem); o botão do WhatsApp só aparece com ele. Temperatura e pontos vêm
 *   prontos do backend (lead-score.ts).
 * A11y: o link do WhatsApp diz com quem abre a conversa; a barra é decorativa (os pontos estão em texto).
 */
"use client";

import type { LeadItem, LeadVehicleGroup } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { IconeWhatsApp } from "@/features/flashcar/painel/IconeWhatsApp";
import { linkDaConversa, telefoneParaLer } from "@/lib/whatsapp";

import { brl, iniciais, tempoNaTela, tempOf, vistoHa } from "./formato";

export interface CartaoInteressadoProps {
  lead: LeadItem;
  carro: LeadVehicleGroup;
}

export function CartaoInteressado({ lead, carro }: CartaoInteressadoProps): JSX.Element {
  const temp = tempOf(lead.score);
  const pontos = Math.round(lead.points);
  return (
    <article className={`vs-card vs-${temp}`}>
      <div className="vs-card-topo">
        <span className="vs-ini" aria-hidden="true">
          {iniciais(lead.name)}
          {temp === "hot" && (
            <span className="vs-ini-raio">
              <IconeDuo nome="bolt" tamanho={12} tom="amarelo" />
            </span>
          )}
        </span>
        <span className="vs-quem">
          <span className="vs-nome">{lead.name}</span>
          <span className="vs-quando">{vistoHa(lead.lastSeen)}</span>
        </span>
        <span className="vs-pontos" title="Pontos de interesse (0 a 100)">
          {pontos}
        </span>
      </div>
      <span className="vs-barra" aria-hidden="true">
        <span style={{ width: `${Math.min(100, Math.max(0, pontos))}%` }} />
      </span>
      <div className="vs-carro">
        <span className="vs-carro-foto">
          {carro.coverPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={carro.coverPhoto} alt="" />
          ) : (
            <IconeDuo nome="car" tamanho={22} tom="cinza" />
          )}
        </span>
        <span className="vs-carro-txt">
          <span className="vs-carro-nome">
            {carro.brand} {carro.model}
          </span>
          <span className="vs-carro-preco">R$ {brl(carro.price)}</span>
        </span>
      </div>
      <ul className="vs-sinais" aria-label="O que a pessoa fez">
        <li>
          <IconeDuo nome="eye" tamanho={16} tom="cinza" />
          {lead.clicks} {lead.clicks === 1 ? "visita" : "visitas"}
        </li>
        <li>
          <IconeDuo nome="clock" tamanho={16} tom="cinza" />
          {tempoNaTela(lead.timeSeconds)}
        </li>
        {lead.favorited && (
          <li>
            <IconeDuo nome="heart" tamanho={16} />
            Favoritou
          </li>
        )}
        {lead.whatsappClicked && (
          <li>
            <IconeDuo nome="chat" tamanho={16} tom="verde" />
            WhatsApp
          </li>
        )}
        {lead.telegramClicked && (
          <li>
            <IconeDuo nome="chat" tamanho={16} tom="cinza" />
            Telegram
          </li>
        )}
      </ul>
      {lead.phone && (
        <a
          className="vs-ligar vs-whats"
          href={linkDaConversa(lead.phone)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chamar ${lead.name} no WhatsApp, ${telefoneParaLer(lead.phone)}`}
        >
          <IconeWhatsApp tamanho={18} />
          {telefoneParaLer(lead.phone)}
        </a>
      )}
    </article>
  );
}
