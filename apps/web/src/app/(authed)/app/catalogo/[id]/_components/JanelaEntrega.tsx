/**
 * JanelaEntrega
 *
 * Propósito: a "Entrega disponível" da página do carro (10/12/2026): os freteiros parceiros da loja,
 *   cada um com o botão que abre a conversa no WhatsApp com uma mensagem pronta sobre o carro.
 * Contexto: página do carro (CartaoFechar → o selo vira botão quando a loja tem freteiro). Janela no
 *   meio da tela no computador, folha de baixo no celular (FolhaOuBalao).
 * Regras importantes: a lista vem do backend (VehicleDetail.fretes, a loja que cadastra em Loja →
 *   Frete). Link api.whatsapp.com (lib/whatsapp.ts), que não estraga o texto.
 * A11y: cada botão diz com quem abre a conversa; Esc, o X e o fundo fecham.
 */
"use client";

import type { VehicleDetail } from "@radar/types";

import { FolhaOuBalao } from "@/features/flashcar/painel/FolhaOuBalao";
import { IconeWhatsApp } from "@/features/flashcar/painel/IconeWhatsApp";
import { linkDaConversa, telefoneParaLer } from "@/lib/whatsapp";

export function JanelaEntrega({
  carro,
  aberta,
  onFechar,
}: {
  carro: VehicleDetail;
  aberta: boolean;
  onFechar: () => void;
}): JSX.Element | null {
  const fretes = carro.fretes ?? [];
  if (fretes.length === 0) return null;
  const loja = carro.storeName ? ` da ${carro.storeName}` : "";
  const texto = `Olá! Vi o ${carro.brand} ${carro.model} ${carro.year}${loja} na Flashcar e queria saber do frete.`;

  return (
    <FolhaOuBalao
      aberto={aberta}
      onFechar={onFechar}
      titulo="Entrega disponível"
      classeBalao=""
      papel="dialog"
      noComputador="janela"
    >
      <ul className="cv-fretes">
        {fretes.map((f) => (
          <li key={f.whatsapp} className="cv-frete">
            <span className="cv-frete-txt">
              <strong>{f.name}</strong>
              <span>{telefoneParaLer(f.whatsapp)}</span>
            </span>
            <a
              className="cv-frete-whats"
              href={linkDaConversa(f.whatsapp, texto)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Chamar ${f.name} no WhatsApp`}
            >
              <IconeWhatsApp tamanho={20} />
              WhatsApp
            </a>
          </li>
        ))}
      </ul>
    </FolhaOuBalao>
  );
}
