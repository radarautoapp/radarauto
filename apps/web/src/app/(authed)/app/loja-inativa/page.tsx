/**
 * /app/loja-inativa — aviso da loja inativa.
 *
 * Propósito: o admin deixou a loja Inativa em Lojistas (sellingStatus != APPROVED); a loja não vende
 *   nem compra (loja só vende — regra de 09/12/2026) e os carros dela saem do ar. Lojista e
 *   funcionário começam aqui (nav-config: inicioDoPapel / destinoSeNaoPode); o lojista ainda tem a
 *   Loja no menu.
 * Visual: o mesmo bloco do "em breve" do painel (pn-embreve), com o selo "Loja inativa".
 * A11y: título real (h2) e link real.
 */
"use client";

import Link from "next/link";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { useAuthStore } from "@/stores/auth.store";

export default function LojaInativaPage(): JSX.Element {
  const dono = useAuthStore((s) => s.user?.role === "lojista");
  return (
    <section className="pn-embreve">
      <span className="pn-embreve-ic">
        <IconeDuo nome="pause" tamanho={44} />
      </span>
      <span className="pn-embreve-selo">Loja inativa</span>
      <h2 className="pn-h2">{dono ? "Sua loja está inativa" : "A loja está inativa"}</h2>
      <p>
        Enquanto isso, os carros dela ficam fora do ar.{" "}
        {dono ? "Fale com a Flashcar pra reativar." : "Fale com o dono da loja."}
      </p>
      {dono && (
        <Link href="/app/configuracao" className="pn-botao">
          Ver a Loja
        </Link>
      )}
    </section>
  );
}
