/**
 * BlocoFretes
 *
 * Propósito: os freteiros parceiros da loja (10/12/2026, pedido do Matheus: "quero poder cadastrar um
 *   freteiro"). Com um cadastrado, todos os carros da loja mostram "Entrega disponível" sozinhos e o
 *   comprador abre o WhatsApp do freteiro pela página do carro.
 * Contexto: tela Loja (configuracao), só pro lojista com loja. API: GET/POST/DELETE /stores/me/fretes.
 * Regras importantes: até 5 freteiros; nome e WhatsApp com DDD (a API confere de novo e guarda só os
 *   dígitos). Sem frase de explicação (regra dos subtítulos): o título "Frete" e os campos bastam.
 * A11y: os campos têm rótulo; o botão de tirar diz o nome do freteiro.
 */
"use client";

import { useEffect, useState } from "react";

import type { FreteDaLoja } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { IconeWhatsApp } from "@/features/flashcar/painel/IconeWhatsApp";
import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";
import { telefoneParaLer } from "@/lib/whatsapp";

const MAX_FRETES = 5;

/** "(47) 98888-7777" enquanto digita. */
function mascara(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function BlocoFretes(): JSX.Element {
  const [fretes, setFretes] = useState<FreteDaLoja[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [whats, setWhats] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    storesApi
      .listarFretes()
      .then((r) => setFretes(r.fretes))
      .catch((e: unknown) => setErro(toFriendlyError(e)));
  }, []);

  const digitos = whats.replace(/\D/g, "");
  const podeAdicionar =
    nome.trim().length >= 2 &&
    (digitos.length === 10 || digitos.length === 11) &&
    !ocupado &&
    (fretes?.length ?? 0) < MAX_FRETES;

  const adicionar = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!podeAdicionar) return;
    setOcupado(true);
    setErro(null);
    try {
      const r = await storesApi.adicionarFrete({ name: nome.trim(), whatsapp: digitos });
      setFretes(r.fretes);
      setNome("");
      setWhats("");
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      setOcupado(false);
    }
  };

  const tirar = async (f: FreteDaLoja): Promise<void> => {
    setOcupado(true);
    setErro(null);
    try {
      const r = await storesApi.removerFrete(f.id);
      setFretes(r.fretes);
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section className="lj-secao" aria-labelledby="lj-frete" aria-busy={fretes === null}>
      <h2 id="lj-frete" className="lj-secao-titulo">
        Frete
      </h2>
      {erro && (
        <p className="lj-erro" role="alert">
          {erro}
        </p>
      )}
      {fretes?.map((f) => (
        <div key={f.id} className="lj-linha">
          <span className="lj-linha-icone lj-frete-icone" aria-hidden="true">
            <IconeWhatsApp tamanho={20} />
          </span>
          <span className="lj-linha-txt">
            <span className="lj-rotulo">{f.name}</span>
            <span className="lj-valor">{telefoneParaLer(f.whatsapp)}</span>
          </span>
          <button
            type="button"
            className="lj-tirar"
            onClick={() => void tirar(f)}
            disabled={ocupado}
            aria-label={`Tirar ${f.name}`}
          >
            Tirar
          </button>
        </div>
      ))}
      {fretes !== null && fretes.length < MAX_FRETES && (
        <form className="lj-frete-form" onSubmit={(e) => void adicionar(e)}>
          <label className="lj-campo">
            <span className="lj-rotulo">Nome do freteiro</span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={60}
              placeholder="Nome ou empresa"
            />
          </label>
          <label className="lj-campo">
            <span className="lj-rotulo">WhatsApp</span>
            <input
              value={whats}
              onChange={(e) => setWhats(mascara(e.target.value))}
              inputMode="numeric"
              placeholder="(47) 99999-0000"
            />
          </label>
          <button type="submit" className="lj-adicionar" disabled={!podeAdicionar}>
            <IconeDuo nome="plus" tamanho={18} tom="preto" />
            {ocupado ? "Salvando…" : "Adicionar"}
          </button>
        </form>
      )}
    </section>
  );
}
