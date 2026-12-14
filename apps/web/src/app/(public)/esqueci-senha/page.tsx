/**
 * /esqueci-senha — "Esqueceu a senha?" (14/12/2026, versão B · código no e-mail, escolhida pelo Matheus).
 *
 * Visual: a moldura do login e do cadastro (AuthFlashcar) com os três passos no branco (EsqueciSenha):
 * o e-mail, o código de 6 números (o mesmo do cadastro) e a senha nova — e já entra.
 * Volta: o ?next= que veio do login (só caminho interno, destinoSeguro) vale depois de criar a senha.
 */
"use client";

import { useEffect, useState } from "react";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import { comVolta, DESTINO_PADRAO, destinoSeguro } from "@/lib/destino-seguro";

import { EsqueciSenha } from "./_components/EsqueciSenha";

export default function EsqueciSenhaPage(): JSX.Element {
  const [destino, setDestino] = useState(DESTINO_PADRAO);
  useEffect(() => {
    setDestino(destinoSeguro(new URLSearchParams(window.location.search).get("next")));
  }, []);

  return (
    <AuthFlashcar>
      <EsqueciSenha destino={destino} hrefLogin={comVolta("/login", destino)} />
    </AuthFlashcar>
  );
}
