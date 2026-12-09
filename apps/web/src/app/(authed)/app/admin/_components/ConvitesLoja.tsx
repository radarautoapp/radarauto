/**
 * ConvitesLoja
 *
 * Propósito: em Lojistas, o admin convida um lojista por e-mail e acompanha os convites abertos.
 *   Loja só entra assim (o site só cadastra revendedor): o lojista recebe o link /convite-loja/<token>.
 * Visual: no padrão da Equipe ("Equipe · A · Crachás"): faixa tracejada com o e-mail e o "Enviar
 *   convite" ali mesmo, sem janela; embaixo, os convites abertos em linhas como as das lojas, com
 *   "vence em N dias" (ou "Vencido"), Reenviar e Cancelar.
 * Contexto: app/(authed)/app/admin/lojistas/page.tsx, entre as pílulas e a lista de lojas.
 * Regras importantes: quem decide é o back-end (e-mail que já tem conta, um convite aberto por
 *   e-mail, 7 dias, "vencido"); aqui só o formato do e-mail libera o botão.
 * A11y: campo com rótulo (escondido na tela), Enter envia, retorno com role="status"/"alert".
 */
"use client";

import { useCallback, useEffect, useState } from "react";

import type { ConviteLoja } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UM_DIA = 24 * 60 * 60 * 1000;

function situacao(c: ConviteLoja): string {
  if (c.vencido) return "Convite vencido";
  const dias = Math.max(1, Math.ceil((new Date(c.expiresAt).getTime() - Date.now()) / UM_DIA));
  const enviado = new Date(c.createdAt).toLocaleDateString("pt-BR");
  return `Enviado em ${enviado} · vence em ${dias} ${dias === 1 ? "dia" : "dias"}`;
}

export function ConvitesLoja(): JSX.Element {
  const [convites, setConvites] = useState<ConviteLoja[]>([]);
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null);

  const carregar = useCallback(async (): Promise<void> => {
    try {
      const res = await storesApi.listarConvites();
      setConvites(res.invites);
    } catch (err) {
      setErro(toFriendlyError(err));
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const limpo = email.trim().toLowerCase();
  const pode = EMAIL_OK.test(limpo) && !enviando;

  const enviar = async (): Promise<void> => {
    if (!pode) return;
    setErro(null);
    setEnviadoPara(null);
    setEnviando(true);
    try {
      await storesApi.convidarLoja(limpo);
      setEmail("");
      setEnviadoPara(limpo);
      await carregar();
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      setEnviando(false);
    }
  };

  const agir = async (c: ConviteLoja, acao: "reenviar" | "cancelar"): Promise<void> => {
    if (ocupado) return;
    setErro(null);
    setEnviadoPara(null);
    setOcupado(c.id);
    try {
      if (acao === "reenviar") {
        await storesApi.reenviarConvite(c.id);
        setEnviadoPara(c.email);
      } else {
        await storesApi.cancelarConvite(c.id);
      }
      await carregar();
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      setOcupado(null);
    }
  };

  return (
    <>
      <section className="ad-convidar" aria-labelledby="ad-convidar-titulo">
        <span className="ad-convidar-mais" aria-hidden="true">
          <IconeDuo nome="plus" tamanho={26} />
        </span>
        <h2 id="ad-convidar-titulo" className="ad-convidar-titulo">
          Convidar lojista
        </h2>
        <label className="ad-convidar-campo">
          <span className="sr-only">E-mail do lojista</span>
          <IconeDuo nome="mail" tamanho={20} tom="cinza" />
          <input
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="E-mail do lojista"
            value={email}
            disabled={enviando}
            onChange={(e) => {
              setEmail(e.target.value);
              if (erro) setErro(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void enviar();
              }
            }}
          />
        </label>
        <button
          type="button"
          className="ad-convidar-enviar"
          disabled={!pode}
          aria-busy={enviando || undefined}
          onClick={() => void enviar()}
        >
          {enviando ? "Enviando…" : "Enviar convite"}
        </button>
      </section>

      {erro && (
        <p className="ad-convidar-erro" role="alert">
          {erro}
        </p>
      )}
      {enviadoPara && !erro && (
        <p className="ad-convidar-ok" role="status">
          Convite enviado pra {enviadoPara}.
        </p>
      )}

      {convites.length > 0 && (
        <section className="ad-lista" aria-label="Convites abertos">
          {convites.map((c) => (
            <div key={c.id} className={`ad-loja ad-convite${c.vencido ? " vencido" : ""}`}>
              <span className="ad-av ad-av-convite" aria-hidden="true">
                <IconeDuo nome="mail" tamanho={24} tom="cinza" />
              </span>
              <span className="ad-loja-txt">
                <span className="ad-loja-nome">{c.email}</span>
                <span className="ad-convite-sit">{situacao(c)}</span>
              </span>
              <span className="ad-convite-acoes">
                <button
                  type="button"
                  className="ad-convite-botao"
                  disabled={ocupado === c.id}
                  onClick={() => void agir(c, "reenviar")}
                >
                  Reenviar
                </button>
                <button
                  type="button"
                  className="ad-convite-botao ad-convite-cancelar"
                  disabled={ocupado === c.id}
                  aria-label={`Cancelar o convite de ${c.email}`}
                  onClick={() => void agir(c, "cancelar")}
                >
                  Cancelar
                </button>
              </span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
