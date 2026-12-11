/**
 * CrachaConvidar
 *
 * Propósito: o último "crachá" da grade — tracejado, com o campo de e-mail e o "Enviar convite" ali
 *   mesmo, sem abrir janela ("Equipe · A · Crachás").
 * Contexto: /app/funcionarios. Substitui o InviteEmployeeModal.
 * Regras importantes: mesma chamada de antes (employeesApi.invite com o e-mail em minúsculas); o
 *   botão só libera com e-mail válido; o erro do backend aparece embaixo do botão. O dono escolhe se
 *   convida negociador (o papel "funcionario") ou gestor (11/12/2026); o gestor só convida negociador
 *   (a API confere).
 * A11y: campo com rótulo (escondido na tela, lido pelo leitor); Enter envia; erro com role="alert".
 */
"use client";

import { useState } from "react";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import type { PapelDaEquipe } from "@radar/types";

import { employeesApi } from "@/lib/employees-api";

export interface CrachaConvidarProps {
  /** Chamado com o e-mail (e o papel) depois que o convite sai. */
  onConvidado: (email: string, papel: PapelDaEquipe) => void;
  /** O dono pode convidar gestor (11/12/2026); o gestor só funcionário. */
  podeConvidarGestor?: boolean;
}

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function CrachaConvidar({
  onConvidado,
  podeConvidarGestor = false,
}: CrachaConvidarProps): JSX.Element {
  const [email, setEmail] = useState("");
  const [papel, setPapel] = useState<PapelDaEquipe>("funcionario");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const limpo = email.trim().toLowerCase();
  const pode = EMAIL_OK.test(limpo) && !enviando;

  const enviar = async (): Promise<void> => {
    if (!pode) return;
    setErro(null);
    setEnviando(true);
    try {
      const papelDoConvite: PapelDaEquipe = podeConvidarGestor ? papel : "funcionario";
      await employeesApi.invite({ email: limpo, role: papelDoConvite });
      setEmail("");
      onConvidado(limpo, papelDoConvite);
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
        {podeConvidarGestor ? "Convidar pra equipe" : "Convidar negociador"}
      </h2>
      {podeConvidarGestor && (
        <div className="eq-papeis" role="radiogroup" aria-label="Papel na equipe">
          {(["funcionario", "gestor"] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={papel === p}
              className={papel === p ? "on" : ""}
              onClick={() => setPapel(p)}
              disabled={enviando}
            >
              {p === "gestor" ? "Gestor" : "Negociador"}
            </button>
          ))}
        </div>
      )}
      <label className="eq-campo">
        <span className="sr-only">E-mail de quem vai entrar na equipe</span>
        <IconeDuo nome="users" tamanho={20} tom="cinza" />
        <input
          type="email"
          aria-label="E-mail de quem vai entrar na equipe"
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
