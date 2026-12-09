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
 */
"use client";

import { useEffect, useState } from "react";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import type { CarroDoLink } from "@/features/flashcar/components/CarroNaVitrine";
import { tokenStorage } from "@/lib/api";
import { comVolta } from "@/lib/destino-seguro";

import { FormLogin } from "../../login/_components/FormLogin";

export function LinkDoCarro({ id, carro }: { id: string; carro: CarroDoLink | null }): JSX.Element {
  const destino = `/app/catalogo/${encodeURIComponent(id)}`;
  const [entrar, setEntrar] = useState(false);

  useEffect(() => {
    if (tokenStorage.get()) {
      window.location.replace(destino);
      return;
    }
    setEntrar(true);
  }, [destino]);

  return (
    <AuthFlashcar carro={carro ?? undefined}>
      {entrar ? (
        <FormLogin
          destino={destino}
          titulo="Entre pra ver o anúncio"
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
