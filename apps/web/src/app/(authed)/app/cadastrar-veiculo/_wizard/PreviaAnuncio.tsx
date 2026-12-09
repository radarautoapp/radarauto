/**
 * PreviaAnuncio
 *
 * Propósito: a prévia ao vivo do anúncio no cadastro — o mesmo card A do Radar (classes pv-*),
 *   montado com o que o lojista já preencheu, mudando a cada tecla.
 * Contexto: coluna da direita do VehicleWizard no computador (no celular fica escondida).
 * Regras importantes: espelha o CatalogCard (selo "-X% FIPE" só abaixo da FIPE; economia só em
 *   Oportunidade, pela FAIXAS_FIPE). Não é clicável nem tem favorito: é só a prévia.
 * A11y: fica dentro de um <aside> com rótulo; a foto da capa tem alt com o carro.
 */
"use client";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { diffFipe, FAIXAS_FIPE } from "@/lib/faixas-fipe";

import { brl } from "./helpers";

export interface PreviaAnuncioProps {
  foto?: string;
  totalFotos: number;
  marca: string;
  modelo: string;
  versao: string;
  ano: number;
  km: number | "";
  cidade: string;
  uf: string;
  precoCents: number;
  fipeCents: number;
  entrega: boolean;
}

export function PreviaAnuncio(p: PreviaAnuncioProps): JSX.Element {
  const diff = p.fipeCents > 0 && p.precoCents > 0 ? diffFipe(p.precoCents, p.fipeCents) : 0;
  const economia = p.fipeCents > p.precoCents && p.precoCents > 0 ? p.fipeCents - p.precoCents : 0;
  const nome = [p.marca, p.modelo].filter(Boolean).join(" ");
  const meta = [
    p.ano ? String(p.ano) : "",
    typeof p.km === "number" ? `${p.km.toLocaleString("pt-BR")} km` : "",
    p.cidade ? `${p.cidade}${p.uf ? ` - ${p.uf}` : ""}` : "",
  ].filter(Boolean);

  return (
    <div className="pv-card cad-previa-card">
      <div className="pv-foto">
        {p.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.foto} alt={nome ? `Capa: ${nome}` : "Capa do anúncio"} />
        ) : (
          <IconeDuo nome="car" tamanho={44} tom="cinza" />
        )}
        {diff < 0 && <span className="pv-etiqueta">{diff}% FIPE</span>}
        {p.totalFotos > 1 && <span className="pv-fotos">{p.totalFotos} fotos</span>}
      </div>
      <div className="pv-ficha">
        <div className="pv-ficha-topo">
          <h3>{nome || "Seu carro"}</h3>
          {p.entrega && <span className="pv-pilula">Entrega</span>}
        </div>
        {p.versao && <span className="pv-versao">{p.versao}</span>}
        <span className="pv-meta">{meta.length ? meta.join(" · ") : "Ano · km · cidade"}</span>
        <div className="pv-preco">
          <strong>{p.precoCents > 0 ? `R$ ${brl(p.precoCents)}` : "R$ —"}</strong>
          {p.fipeCents > 0 && <s>FIPE R$ {brl(p.fipeCents)}</s>}
        </div>
        {diff <= FAIXAS_FIPE.oportunidade && economia > 0 && (
          <span className="pv-economia">R$ {brl(economia)} abaixo da FIPE</span>
        )}
      </div>
    </div>
  );
}
