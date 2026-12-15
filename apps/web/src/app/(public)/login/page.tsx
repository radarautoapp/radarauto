/**
 * /login page
 *
 * Visual da Flashcar ("Login · 1 · Vitrine vermelha" do canvas): painel vermelho com a cena da
 * Hilux (AuthFlashcar) e o formulário no branco (FormLogin) — e-mail, senha com olhinho, Entrar,
 * "Criar conta" (o cadastro do site é só de revendedor; lojista entra por convite do admin).
 *
 * Sem lógica de negócio aqui — o FormLogin só chama authApi.login (Regras 5, 6). É o login de todo mundo, inclusive
 * o administrador (o /admin/login saiu em 15/12/2026; quem tem ele salvo cai aqui, next.config.mjs).
 * Volta: com ?next=/app/… (ex.: veio de um link do painel sem estar logado), depois de entrar a
 * pessoa vai pra lá — só caminho interno (destinoSeguro). O link de cadastro leva a mesma volta.
 */
"use client";

import { useEffect, useState } from "react";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import { comVolta, DESTINO_PADRAO, destinoSeguro } from "@/lib/destino-seguro";

import { FormLogin } from "./_components/FormLogin";

export default function LoginPage(): JSX.Element {
  const [expired, setExpired] = useState(false);
  const [destino, setDestino] = useState(DESTINO_PADRAO);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setExpired(q.get("expired") === "1");
    setDestino(destinoSeguro(q.get("next")));
  }, []);

  return (
    <AuthFlashcar>
      <FormLogin
        destino={destino}
        aviso={expired ? "Sessão expirada. Faça login de novo." : null}
        hrefCadastro={comVolta("/cadastro", destino)}
      />
    </AuthFlashcar>
  );
}
