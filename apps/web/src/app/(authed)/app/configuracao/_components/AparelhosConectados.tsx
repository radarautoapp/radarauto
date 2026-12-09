/**
 * AparelhosConectados
 *
 * Propósito: o bloco "Aparelhos conectados" da tela Loja: cada aparelho com a conta aberta
 *   (navegador + sistema, quando usou por último), "Este aparelho" no atual e "Sair" nos outros,
 *   e "Sair de todos os outros" no fim.
 * Contexto: /app/configuracao. Substitui SessionsTab/SessionCard; mesma lógica (sessionsApi.list,
 *   revoke, revokeOthers, com confirmação).
 * A11y: o botão "Sair" diz de qual aparelho; carregando com aria-busy; erro com role="alert".
 */
"use client";

import { useCallback, useEffect, useState } from "react";

import type { PublicSession } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import { parseUserAgent, relativeTime } from "@/lib/session-helpers";
import { sessionsApi } from "@/lib/sessions-api";

import { ConfirmModal } from "./ConfirmModal";

type Confirmacao = { tipo: "um"; id: string; nome: string } | { tipo: "outros" } | null;

export function AparelhosConectados(): JSX.Element {
  const [sessoes, setSessoes] = useState<PublicSession[] | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao>(null);
  const [agindo, setAgindo] = useState(false);

  const carregar = useCallback(async (): Promise<void> => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await sessionsApi.list();
      setSessoes(res.sessions);
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const sair = async (): Promise<void> => {
    if (!confirmacao) return;
    setAgindo(true);
    try {
      if (confirmacao.tipo === "um") await sessionsApi.revoke(confirmacao.id);
      else await sessionsApi.revokeOthers();
      setConfirmacao(null);
      await carregar();
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      setAgindo(false);
    }
  };

  const outros = sessoes?.filter((s) => !s.isCurrent).length ?? 0;

  return (
    <section className="lj-secao" aria-labelledby="lj-aparelhos" aria-busy={carregando}>
      <h2 id="lj-aparelhos" className="lj-secao-titulo">
        Aparelhos conectados
      </h2>
      {carregando && <span className="lj-esqueleto" aria-hidden="true" />}
      {erro && !carregando && (
        <p className="lj-erro" role="alert">
          {erro}
        </p>
      )}
      {!carregando &&
        sessoes?.map((s) => {
          const ua = parseUserAgent(s.userAgent);
          const nome = `${ua.browser} no ${ua.os}`;
          return (
            <div key={s.id} className="lj-linha">
              <span className="lj-linha-icone" aria-hidden="true">
                <IconeDuo nome={ua.deviceType === "desktop" ? "laptop" : "phone"} tamanho={22} />
              </span>
              <span className="lj-linha-txt">
                <span className="lj-valor">{nome}</span>
                <span className="lj-rotulo">{relativeTime(s.lastSeenAt)}</span>
              </span>
              {s.isCurrent ? (
                <span className="lj-este">Este aparelho</span>
              ) : (
                <button
                  type="button"
                  className="lj-sair"
                  aria-label={`Sair do ${nome}`}
                  onClick={() => setConfirmacao({ tipo: "um", id: s.id, nome })}
                  disabled={agindo}
                >
                  Sair
                </button>
              )}
            </div>
          );
        })}
      {!carregando && outros > 1 && (
        <button
          type="button"
          className="lj-sair-todos"
          onClick={() => setConfirmacao({ tipo: "outros" })}
          disabled={agindo}
        >
          Sair de todos os outros ({outros})
        </button>
      )}

      <ConfirmModal
        open={confirmacao !== null}
        title={
          confirmacao?.tipo === "um"
            ? `Sair do ${confirmacao.nome}?`
            : "Sair de todos os outros aparelhos?"
        }
        description={
          confirmacao?.tipo === "um"
            ? "Ele vai precisar entrar de novo."
            : `Vamos desconectar ${outros} ${outros === 1 ? "aparelho" : "aparelhos"}. Este continua conectado.`
        }
        confirmLabel={confirmacao?.tipo === "um" ? "Sair" : "Sair de todos"}
        variant="danger"
        loading={agindo}
        onConfirm={() => void sair()}
        onCancel={() => setConfirmacao(null)}
      />
    </section>
  );
}
