/**
 * CatalogCard — card de carro no Radar (catálogo do mercado).
 *
 * Propósito: o card A do design system da Flashcar — a foto é o card e a ficha branca flutua
 *   embaixo: etiqueta amarela "-X% FIPE", nome, versão, ano/km/cidade, preço e a FIPE riscada.
 * Contexto: /app/catalogo (CatalogPage). Clicável → leva ao detalhe do veículo (4.6).
 * Regras importantes: o card bloqueado (sem plano) já vem mascarado do backend — o front só
 *   desenha o borrão e manda pra /app/planos. O coração só aparece se a página passar onFavoritar;
 *   cheio (vermelho) quando o carro está nos Favoritos (v.favoritado, 14/12/2026).
 * A11y: role="link" com Enter; o coração é um botão próprio (não abre o carro).
 */
"use client";

import { useRouter } from "next/navigation";

import type { CatalogItem } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { FAIXAS_FIPE } from "@/lib/faixas-fipe";

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

interface CatalogCardProps {
  v: CatalogItem;
  list?: boolean;
  onFavoritar?: (v: CatalogItem) => void;
}

export function CatalogCard({ v, list, onFavoritar }: CatalogCardProps) {
  const router = useRouter();
  const isOpportunity = v.diff <= FAIXAS_FIPE.oportunidade;
  const savings = v.fipe > v.price ? v.fipe - v.price : 0;
  const classe = `pv-card${list ? " lista" : ""}`;

  // Card bloqueado (free): anúncio realista borrado + chamada pro plano.
  // Conteúdo é genérico (mascarado) — dados reais e id NÃO vêm do backend.
  if (v.locked) {
    const irPlanos = () => router.push("/app/planos");
    return (
      <div
        className={`${classe} pv-card-trancado`}
        onClick={irPlanos}
        role="link"
        tabIndex={0}
        aria-label="Veículo Premium: assine para ver todos os anúncios"
        onKeyDown={(e) => {
          if (e.key === "Enter") irPlanos();
        }}
      >
        <div className="pv-foto">
          {v.coverPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.coverPhoto} alt="" />
          ) : (
            <IconeDuo nome="car" tamanho={44} tom="cinza" />
          )}
        </div>
        <div className="pv-ficha" aria-hidden="true">
          <h3>Volkswagen Nivus</h3>
          <span className="pv-versao">Highline 1.0 TSI Automático</span>
          <span className="pv-meta">•••• · •• mil km · ••••••</span>
          <div className="pv-preco">
            <strong>R$ •••.•••</strong>
            <s>FIPE R$ •••.•••</s>
          </div>
        </div>
        <div className="pv-trancado">
          <span className="pv-cadeado">
            <IconeDuo nome="cadeado" tamanho={26} tom="preto" />
          </span>
          <strong>Veículo Premium</strong>
          <span>Assine para ver todos os anúncios</span>
          <span className="pv-desbloquear">Desbloquear</span>
        </div>
      </div>
    );
  }

  const abrir = () => router.push(`/app/catalogo/${v.id}`);
  return (
    <div
      className={classe}
      onClick={abrir}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") abrir();
      }}
    >
      <div className="pv-foto">
        {v.coverPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={v.coverPhoto}
            alt={`${v.brand} ${v.model} ${v.year}`}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <IconeDuo nome="car" tamanho={44} tom="cinza" />
        )}
        {v.diff < 0 && <span className="pv-etiqueta">{v.diff}% FIPE</span>}
        {v.photoCount > 1 && <span className="pv-fotos">{v.photoCount} fotos</span>}
        {onFavoritar && (
          <button
            type="button"
            className={`pv-fav${v.favoritado ? " on" : ""}`}
            aria-pressed={!!v.favoritado}
            aria-label={
              v.favoritado
                ? `Tirar ${v.brand} ${v.model} dos Favoritos`
                : `Salvar ${v.brand} ${v.model} nos Favoritos`
            }
            onClick={(e) => {
              e.stopPropagation();
              onFavoritar(v);
            }}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <IconeDuo nome="heart" tamanho={22} tom={v.favoritado ? "fav" : undefined} />
          </button>
        )}
      </div>
      <div className="pv-ficha">
        <div className="pv-ficha-topo">
          <h3>
            {v.brand} {v.model}
          </h3>
          {v.delivery && <span className="pv-pilula">Entrega</span>}
        </div>
        <span className="pv-versao">{v.version}</span>
        <span className="pv-meta">
          {v.year} · {v.km.toLocaleString("pt-BR")} km · {v.city} - {v.state}
        </span>
        <div className="pv-preco">
          <strong>R$ {brl(v.price)}</strong>
          {v.fipe > 0 && <s>FIPE R$ {brl(v.fipe)}</s>}
        </div>
        {isOpportunity && savings > 0 && (
          <span className="pv-economia">R$ {brl(savings)} abaixo da FIPE</span>
        )}
      </div>
    </div>
  );
}
