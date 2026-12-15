/**
 * LinkDoCarro
 *
 * Propósito: o que a pessoa vê ao abrir o link de um carro (/v/[id]). Quem já entrou vai direto pro
 *   anúncio, como antes. Quem não entrou vê o login com o carro na vitrine ("Entre pra ver o
 *   anúncio") e, depois de entrar ou de criar a conta, volta pro carro.
 * Contexto: desenho aprovado "Link do carro · C · Login com o carro". Usado por app/(public)/v/[id].
 * Regras importantes: o conteúdo do anúncio continua só no app (/app/catalogo/[id], com login e
 *   paywall); aqui só aparecem os dados públicos da prévia. A decisão "já entrou?" olha o token
 *   guardado; se ele tiver vencido, o guarda do painel manda pro login com a volta pro carro.
 *   Carro que saiu do ar (o anúncio dura 24 h): diz isso e leva pro Radar. Antes pedia pra entrar "pra ver o
 *   anúncio", e a pessoa criava a conta inteira pra descobrir que o carro não estava mais lá (15/12/2026).
 */
"use client";

import { useEffect, useState } from "react";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import type { CarroDoLink } from "@/features/flashcar/components/CarroNaVitrine";
import { tokenStorage } from "@/lib/api";
import { comBase } from "@/lib/base";
import { comVolta } from "@/lib/destino-seguro";

import { FormLogin } from "../../login/_components/FormLogin";

export function LinkDoCarro({
  id,
  carro,
  saiuDoAr = false,
}: {
  id: string;
  carro: CarroDoLink | null;
  saiuDoAr?: boolean;
}): JSX.Element {
  const anuncio = `/app/catalogo/${encodeURIComponent(id)}`;
  const destino = saiuDoAr ? "/app/catalogo" : anuncio;
  const [entrar, setEntrar] = useState(false);

  useEffect(() => {
    // quem já entrou vai pro anúncio mesmo fora do ar: a loja dona dele ainda vê o carro, e o comprador
    // recebe o aviso da própria página
    if (tokenStorage.get()) {
      window.location.replace(comBase(anuncio));
      return;
    }
    setEntrar(true);
  }, [anuncio]);

  return (
    <AuthFlashcar carro={carro ?? undefined}>
      {entrar ? (
        <FormLogin
          destino={destino}
          titulo={
            saiuDoAr ? "Esse carro saiu do ar. Entre pra ver os outros" : "Entre pra ver o anúncio"
          }
          textoCadastro="Criar conta"
          hrefCadastro={comVolta("/cadastro", destino)}
        />
      ) : (
        <p className="fc-abrindo" role="status">
          Abrindo o anúncio…
        </p>
      )}
    </AuthFlashcar>
  );
}
