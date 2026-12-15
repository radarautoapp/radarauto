/**
 * /app/favoritos — os carros que o comprador salvou no coração (14/12/2026; antes era "em breve").
 *
 * Lógica: GET /catalog/favoritos (catalogApi.favoritos) traz os salvos que ainda estão no ar, o mexido
 *   por último primeiro, e quantos saíram do ar. Tocar no coração tira na hora (POST /leads/:id/favorite
 *   com false) e a lista volta se a API recusar. Quem pode ter Favoritos o backend decide (só o comprador).
 * Visual: "1 · Vitrine", escolhida pelo Matheus entre 3 (14/12/2026; as outras eram Comparar e Resumo):
 *   o mesmo card do Radar em grade, com o coração cheio; em cima, quantos salvos e quantos saíram do ar.
 *   Sem subtítulos; vazio = "Nenhum carro salvo" com o atalho pro Radar.
 */
"use client";

export const dynamic = "force-dynamic";

import { useCallback, useEffect, useRef, useState } from "react";

import type { CatalogItem, FavoritosResponse } from "@radar/types";

import { ErroDaLista, Vazio } from "@/features/flashcar/painel/Vazio";
import { toFriendlyError } from "@/lib/error-messages";

import { CatalogCard } from "../catalogo/_components/CatalogCard";
import { catalogApi } from "../catalogo/_lib/catalog-api";
import { ERRO_FAVORITO } from "../catalogo/_lib/favoritos";
import "./favoritos.css";

export default function FavoritosPage(): JSX.Element {
  const [data, setData] = useState<FavoritosResponse | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const avisoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      setData(await catalogApi.favoritos());
    } catch (err) {
      setErro(toFriendlyError(err));
    }
  }, []);

  useEffect(() => {
    void carregar();
    return () => {
      if (avisoTimer.current) clearTimeout(avisoTimer.current);
    };
  }, [carregar]);

  const tirar = useCallback(
    async (c: CatalogItem) => {
      setData((d) => d && { ...d, items: d.items.filter((i) => i.id !== c.id) });
      try {
        await catalogApi.favoritar(c.id, false);
      } catch {
        void carregar();
        setAviso(ERRO_FAVORITO);
        if (avisoTimer.current) clearTimeout(avisoTimer.current);
        avisoTimer.current = setTimeout(() => setAviso(null), 2600);
      }
    },
    [carregar],
  );

  let conteudo: JSX.Element;
  if (erro) {
    conteudo = <ErroDaLista mensagem={erro} onTentar={() => void carregar()} />;
  } else if (!data) {
    conteudo = (
      <div className="rd-grade" aria-busy="true">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="pv-card pv-esq" aria-hidden="true">
            <div className="pv-foto" />
            <div className="pv-ficha">
              <span className="pv-esq-linha pv-esq-media" />
              <span className="pv-esq-linha pv-esq-longa" />
              <span className="pv-esq-linha pv-esq-preco" />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (data.items.length === 0) {
    // os salvos podem ter só saído do ar (o anúncio dura 24 h): "Nenhum carro salvo" parecia que tinha perdido tudo
    conteudo = (
      <Vazio
        icone="heart"
        titulo={
          data.sairam === 0
            ? "Nenhum carro salvo"
            : data.sairam === 1
              ? "O carro que você salvou saiu do ar"
              : `Os ${data.sairam} carros que você salvou saíram do ar`
        }
        acao={{ rotulo: "Ver o Radar", icone: "radar", href: "/app/catalogo" }}
      />
    );
  } else {
    const n = data.items.length;
    conteudo = (
      <>
        <div className="fv-contagem">
          <span className="fv-pilula">
            {n} {n === 1 ? "salvo" : "salvos"}
          </span>
          {data.sairam > 0 && (
            <span className="fv-pilula fv-sairam">
              {data.sairam} {data.sairam === 1 ? "saiu" : "saíram"} do ar
            </span>
          )}
        </div>
        <div className="rd-grade">
          {data.items.map((v, idx) => (
            <CatalogCard key={v.id || `trancado-${idx}`} v={v} onFavoritar={tirar} />
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="fv">
      {conteudo}
      {aviso && (
        <div className="rd-toast" role="status">
          {aviso}
        </div>
      )}
    </div>
  );
}
