/**
 * GaleriaCarro
 *
 * Propósito: a galeria da página do carro no desenho aprovado ("Página do carro · A + C
 *   refinado"): a foto grande com a ficha branca por cima (vem em `children`), a etiqueta da FIPE,
 *   o contador, setas, as miniaturas embaixo (até 5; a última mostra "+N") e a tela cheia no clique.
 * Contexto: /app/catalogo/[id]. O índice da foto é controlado pela página.
 * Regras importantes: para quem não é premium o backend manda só as primeiras fotos
 *   (freePhotoLimit); os lugares que faltam viram o cadeado "Galeria completa é Premium" e levam
 *   ao onUpgrade — o dado nem chega ao navegador.
 * A11y: setas, miniaturas e fechar são botões com aria-label; Esc fecha a tela cheia.
 */
"use client";

import { useEffect, useState } from "react";

import type { VehicleDetail } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

const MINIATURAS = 5;

interface GaleriaCarroProps {
  v: VehicleDetail;
  i: number;
  setI: (n: number) => void;
  onUpgrade: () => void;
  children?: React.ReactNode;
}

function Seta({ lado, onClick }: { lado: "esq" | "dir"; onClick: () => void }): JSX.Element {
  return (
    <button
      type="button"
      className={`cv-seta ${lado}`}
      aria-label={lado === "esq" ? "Foto anterior" : "Próxima foto"}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d={lado === "esq" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function GaleriaCarro({ v, i, setI, onUpgrade, children }: GaleriaCarroProps): JSX.Element {
  const [telaCheia, setTelaCheia] = useState(false);
  const total = v.photoCount;
  const carregadas = v.photos.length;
  const trancada = (idx: number): boolean => !v.premium && idx >= carregadas;
  const atual = v.photos[i] ?? null;
  const ir = (d: number): void => {
    if (total > 0) setI((i + d + total) % total);
  };

  useEffect(() => {
    if (!telaCheia) return;
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setTelaCheia(false);
      if (e.key === "ArrowLeft") setI((i - 1 + carregadas) % carregadas);
      if (e.key === "ArrowRight") setI((i + 1) % carregadas);
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [telaCheia, i, carregadas, setI]);

  const abrir = (): void => {
    if (trancada(i)) onUpgrade();
    else if (atual) setTelaCheia(true);
  };

  const sobra = total - MINIATURAS;

  return (
    <div className="cv-galeria">
      <div className="cv-foto">
        <button
          type="button"
          className="cv-palco"
          onClick={abrir}
          aria-label={trancada(i) ? "Desbloquear a galeria completa" : "Ver a foto em tela cheia"}
        >
          <span className="cv-trilho" style={{ transform: `translateX(-${i * 100}%)` }}>
            {Array.from({ length: Math.max(total, 1) }).map((_, idx) => {
              const src = v.photos[idx] ?? null;
              return (
                <span key={idx} className="cv-slide">
                  {trancada(idx) ? (
                    <span className="cv-tranca">
                      <span className="cv-cadeado">
                        <IconeDuo nome="cadeado" tamanho={26} tom="preto" />
                      </span>
                      <strong>Galeria completa é Premium</strong>
                      <span>+{total - carregadas} fotos</span>
                    </span>
                  ) : src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    // a da vez e as do lado carregam já; as outras (até 30), quando a pessoa chega perto
                    <img
                      src={src}
                      alt={`${v.brand} ${v.model}, foto ${idx + 1}`}
                      loading={Math.abs(idx - i) <= 1 ? "eager" : "lazy"}
                      decoding="async"
                    />
                  ) : (
                    <IconeDuo nome="car" tamanho={56} tom="cinza" />
                  )}
                </span>
              );
            })}
          </span>
        </button>
        {v.diff < 0 && <span className="pv-etiqueta cv-etiqueta">{v.diff}% FIPE</span>}
        {total > 0 && (
          <span className="cv-conta">
            {i + 1} / {total}
          </span>
        )}
        {total > 1 && (
          <>
            <Seta lado="esq" onClick={() => ir(-1)} />
            <Seta lado="dir" onClick={() => ir(1)} />
          </>
        )}
        {children}
      </div>

      {total > 1 && (
        <div className="cv-miniaturas">
          {Array.from({ length: Math.min(total, MINIATURAS) }).map((_, idx) => {
            const src = v.photos[idx] ?? null;
            const mais = idx === MINIATURAS - 1 && sobra > 0;
            return (
              <button
                key={idx}
                type="button"
                className={`cv-mini${i === idx ? " on" : ""}`}
                aria-label={mais ? `Ver mais ${sobra} fotos` : `Foto ${idx + 1}`}
                aria-pressed={i === idx}
                onClick={() => {
                  if (mais) {
                    if (trancada(idx + 1)) onUpgrade();
                    else {
                      setI(idx);
                      setTelaCheia(true);
                    }
                    return;
                  }
                  setI(idx);
                  if (trancada(idx)) onUpgrade();
                }}
              >
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" />
                ) : (
                  <IconeDuo nome={trancada(idx) ? "cadeado" : "car"} tamanho={22} tom="cinza" />
                )}
                {mais && <span className="cv-mini-mais">+{sobra}</span>}
              </button>
            );
          })}
        </div>
      )}

      {telaCheia && atual && (
        <div
          className="cv-tela"
          role="dialog"
          aria-label="Fotos do carro"
          onClick={() => setTelaCheia(false)}
        >
          <button type="button" className="cv-tela-fechar" aria-label="Fechar">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={atual}
            alt={`${v.brand} ${v.model}, foto ${i + 1}`}
            onClick={(e) => e.stopPropagation()}
          />
          {carregadas > 1 && (
            <>
              <Seta lado="esq" onClick={() => setI((i - 1 + carregadas) % carregadas)} />
              <Seta lado="dir" onClick={() => setI((i + 1) % carregadas)} />
            </>
          )}
          <span className="cv-conta">
            {i + 1} / {carregadas}
          </span>
        </div>
      )}
    </div>
  );
}
