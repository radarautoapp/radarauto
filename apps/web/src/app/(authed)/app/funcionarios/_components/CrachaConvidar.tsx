/**
 * CrachaConvidar
 *
 * Propósito: o último "crachá" da grade — tracejado, com o campo de e-mail e o "Enviar convite" ali
 *   mesmo, sem abrir janela ("Equipe · A · Crachás").
 * Contexto: /app/funcionarios. Substitui o InviteEmployeeModal.
 * Regras importantes: mesma chamada de antes (employeesApi.invite com o e-mail em minúsculas); o
 *   botão só libera com e-mail válido; o erro do backend aparece embaixo do botão.
 * A11y: campo com rótulo (escondido na tela, lido pelo leitor); Enter envia; erro com role="alert".
 */
"use client";

import { useState } from "react";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import { employeesApi } from "@/lib/employees-api";

export interface CrachaConvidarProps {
  /** Chamado com o e-mail depois que o convite sai. */
  onConvidado: (email: string) => void;
}

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function CrachaConvidar({ onConvidado }: CrachaConvidarProps): JSX.Element {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const limpo = email.trim().toLowerCase();
  const pode = EMAIL_OK.test(limpo) && !enviando;

  const enviar = async (): Promise<void> => {
    if (!pode) return;
    setErro(null);
    setEnviando(true);
    try {
      await employeesApi.invite({ email: limpo });
      setEmail("");
      onConvidado(limpo);
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="eq-convidar" aria-labelledby="eq-convidar-titulo">
      <span className="eq-convidar-mais" aria-hidden="true">
        <IconeDuo nome="plus" tamanho={34} />
      </span>
      <h2 id="eq-convidar-titulo" className="eq-convidar-titulo">
        Convidar funcionário
      </h2>
      <label className="eq-campo">
        <span className="sr-only">E-mail do funcionário</span>
        <IconeDuo nome="users" tamanho={20} tom="cinza" />
        <input
          type="email"
          aria-label="E-mail do funcionário"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void enviar();
          }}
          placeholder="email@exemplo.com"
          autoComplete="email"
          disabled={enviando}
        />
      </label>
      <button type="button" className="eq-enviar" onClick={() => void enviar()} disabled={!pode}>
        {enviando ? "Enviando…" : "Enviar convite"}
      </button>
      {erro && (
        <p className="eq-erro" role="alert">
          {erro}
        </p>
      )}
    </section>
  );
}
