/**
 * UnidadesNoMenu
 *
 * Propósito: as unidades da pessoa dentro do menu da conta, no jeito do seletor de contas do Instagram
 *   (11/12/2026, pedido do Matheus: o gestor e o dono podem estar em mais de uma unidade). Cada unidade
 *   com a logo (ou as iniciais), o nome, o papel e a cidade; a aberta neste aparelho com o ✓. Tocar noutra
 *   troca a unidade do aparelho e recarrega o painel já nela.
 * Contexto: MenuConta, só pra quem é da loja. Com uma unidade só, não aparece nada (o menu fica como era).
 * Regras importantes: a lista e a troca vêm da API (GET /auth/unidades, POST /auth/unidade); a API só
 *   troca pra unidade em que a pessoa está. A lista é buscada toda vez que o menu abre (pega na hora um
 *   convite aceito em outra aba).
 * A11y: grupo "Unidades"; cada unidade é um menuitemradio com aria-checked.
 */
"use client";

import { useEffect, useState } from "react";

import type { UnidadeDaConta } from "@radar/types";

import { authApi } from "@/lib/auth-api";
import { comBase } from "@/lib/base";
import { useAuthStore } from "@/stores/auth.store";

import { IconeDuo } from "./IconeDuo";

/** O nome de cada papel na tela (o "funcionario" é o Negociador, 11/12/2026). */
const PAPEL: Record<UnidadeDaConta["papel"], string> = {
  lojista: "Dono",
  gestor: "Gestor",
  funcionario: "Negociador",
};

export function UnidadesNoMenu({ aberto }: { aberto: boolean }): JSX.Element | null {
  const [unidades, setUnidades] = useState<UnidadeDaConta[] | null>(null);
  const [trocando, setTrocando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const sessionId = useAuthStore((s) => s.sessionId);
  const setSession = useAuthStore((s) => s.setSession);

  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    authApi
      .unidades()
      .then((r) => {
        if (vivo) setUnidades(r.unidades);
      })
      .catch(() => {
        if (vivo) setUnidades([]);
      });
    return () => {
      vivo = false;
    };
  }, [aberto]);

  if (!unidades || unidades.length < 2) return null;

  const trocar = async (u: UnidadeDaConta): Promise<void> => {
    if (u.ativa || trocando) return;
    setTrocando(u.storeId);
    setErro(null);
    try {
      const r = await authApi.trocarUnidade(u.storeId);
      if (sessionId) setSession(r.user, sessionId);
      // recarrega o painel inteiro já na unidade nova (listas, números, menu e a bolinha da conta)
      window.location.assign(comBase("/app"));
    } catch {
      setErro("Não deu pra trocar de unidade. Tente de novo.");
      setTrocando(null);
    }
  };

  return (
    <div className="pn-unidades" role="group" aria-label="Unidades">
      {unidades.map((u) => (
        <button
          key={u.storeId}
          type="button"
          role="menuitemradio"
          aria-checked={u.ativa}
          className={`pn-unidade${u.ativa ? " ativa" : ""}`}
          onClick={() => void trocar(u)}
          disabled={trocando !== null}
        >
          <span className="pn-unidade-logo" aria-hidden="true">
            {u.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={u.logoUrl} alt="" />
            ) : (
              u.iniciais
            )}
          </span>
          <span className="pn-unidade-txt">
            <strong>{u.nome}</strong>
            <span>
              {trocando === u.storeId ? "Abrindo…" : `${PAPEL[u.papel]} · ${u.cidade} (${u.uf})`}
            </span>
          </span>
          {u.ativa && <IconeDuo nome="check" tamanho={18} tom="verde" />}
        </button>
      ))}
      {erro && (
        <span className="pn-unidades-erro" role="alert">
          {erro}
        </span>
      )}
    </div>
  );
}
