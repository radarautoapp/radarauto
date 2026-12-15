/**
 * /app/configuracao — Loja: só os dados da EMPRESA (11/12/2026, pedido do Matheus: "os dados pessoais
 * do dono não precisam estar vinculados ali, apenas da empresa"). Os da pessoa (nome, WhatsApp, e-mail,
 * CPF, senha) e os aparelhos conectados foram pra /app/conta (Minha conta, no menu do avatar).
 *
 * Visual: "Loja · A · Vitrine ao vivo" (quadro, 08/12). Uma página só, em blocos: Sua loja, Freteiros e
 * Dados da Receita (cadeado); do lado, a prévia de como a loja aparece no anúncio (PreviaLoja). Sem
 * subtítulos e sem abas.
 *
 * Lógica: só o dono da loja (user.role === "lojista" e storeId) — quem não é vai pra Minha conta;
 * editar abre as mesmas janelas (EditStore*, EditLogo); CNPJ, razão social, nome fantasia e cidade
 * vêm da Receita e não mudam.
 */
"use client";

export const dynamic = "force-dynamic";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { PublicStore } from "@radar/types";

import { toFriendlyError } from "@/lib/error-messages";
import { CHAVE_DA_LOJA, storesApi } from "@/lib/stores-api";
import { useAuthStore } from "@/stores/auth.store";

import { EditStoreDescriptionModal } from "./_components/EditStoreDescriptionModal";
import { EditStoreEmailModal } from "./_components/EditStoreEmailModal";
import { EditStoreNameModal } from "./_components/EditStoreNameModal";
import { BlocoFretes } from "./_components/BlocoFretes";
import { EditStorePhoneModal } from "./_components/EditStorePhoneModal";
import { LinhaDado } from "./_components/LinhaDado";
import { LogoLinha } from "./_components/LogoLinha";
import { PreviaLoja } from "./_components/PreviaLoja";

type Editando =
  | null
  | "loja-nome"
  | "loja-telefone"
  | "loja-whatsapp"
  | "loja-email"
  | "loja-sobre";

function telefone(raw: string | null): string | null {
  const d = (raw ?? "").replace(/\D/g, "").slice(0, 11);
  if (!d) return null;
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function cnpj(raw: string): string {
  const c = raw.replace(/\D/g, "");
  if (c.length !== 14) return raw;
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}

function resumo(texto: string | null, max = 90): string | null {
  if (!texto) return null;
  return texto.length > max ? `${texto.slice(0, max)}…` : texto;
}

export default function LojaPage(): JSX.Element {
  const user = useAuthStore((s) => s.user);
  const [editando, setEditando] = useState<Editando>(null);
  const [loja, setLoja] = useState<PublicStore | null>(null);
  const [carregandoLoja, setCarregandoLoja] = useState(false);
  const [erroLoja, setErroLoja] = useState<string | null>(null);

  const temLoja = !!user && user.role === "lojista" && !!user.storeId;
  const router = useRouter();
  const queryClient = useQueryClient();

  // a Loja é só do dono; quem não é vai pros dados dele (Minha conta)
  useEffect(() => {
    if (user && !temLoja) router.replace("/app/conta");
  }, [user, temLoja, router]);

  const carregarLoja = useCallback(async (opts?: { silent?: boolean }): Promise<void> => {
    if (!opts?.silent) setCarregandoLoja(true);
    setErroLoja(null);
    try {
      const res = await storesApi.getMine();
      setLoja(res.store);
    } catch (err) {
      setErroLoja(toFriendlyError(err));
    } finally {
      if (!opts?.silent) setCarregandoLoja(false);
    }
  }, []);

  useEffect(() => {
    if (temLoja) void carregarLoja();
  }, [temLoja, carregarLoja]);

  if (!user || !temLoja) return <div />;

  const fechar = (): void => setEditando(null);
  const atualizou = (): void => {
    void carregarLoja({ silent: true });
    // o nome e a logo do menu são os da loja
    void queryClient.invalidateQueries({ queryKey: CHAVE_DA_LOJA });
  };

  return (
    <div className={`lj${temLoja ? " com-previa" : ""}`}>
      <div className="lj-blocos">
        {temLoja && (
          <>
            <section className="lj-secao" aria-labelledby="lj-sua-loja" aria-busy={carregandoLoja}>
              <h2 id="lj-sua-loja" className="lj-secao-titulo">
                Sua loja
              </h2>
              {carregandoLoja && <span className="lj-esqueleto" aria-hidden="true" />}
              {erroLoja && !loja && (
                <p className="lj-erro" role="alert">
                  {erroLoja}
                </p>
              )}
              {loja && (
                <>
                  <LogoLinha store={loja} onUpdated={atualizou} />
                  <LinhaDado
                    icone="loja"
                    rotulo="Nome na vitrine"
                    valor={loja.name}
                    onEditar={() => setEditando("loja-nome")}
                  />
                  <LinhaDado
                    icone="phone"
                    rotulo="Telefone"
                    valor={telefone(loja.phone)}
                    onEditar={() => setEditando("loja-telefone")}
                  />
                  <LinhaDado
                    icone="chat"
                    rotulo="WhatsApp"
                    valor={telefone(loja.whatsapp)}
                    onEditar={() => setEditando("loja-whatsapp")}
                  />
                  <LinhaDado
                    icone="mail"
                    rotulo="E-mail"
                    valor={loja.email}
                    onEditar={() => setEditando("loja-email")}
                  />
                  <LinhaDado
                    icone="edit"
                    rotulo="Sobre a loja"
                    valor={resumo(loja.description)}
                    rotuloAdicionar="Escrever"
                    onEditar={() => setEditando("loja-sobre")}
                  />
                </>
              )}
            </section>

            <BlocoFretes />

            {loja && (
              <section className="lj-secao" aria-labelledby="lj-receita">
                <h2 id="lj-receita" className="lj-secao-titulo">
                  Dados da Receita
                </h2>
                <LinhaDado
                  icone="shield"
                  rotulo="CNPJ"
                  valor={cnpj(loja.cnpj)}
                  porQueTravado="Vem da Receita"
                />
                {loja.legalName && (
                  <LinhaDado
                    icone="loja"
                    rotulo="Razão social"
                    valor={loja.legalName}
                    porQueTravado="Vem da Receita"
                  />
                )}
                {loja.tradeName && (
                  <LinhaDado
                    icone="tag"
                    rotulo="Nome fantasia"
                    valor={loja.tradeName}
                    porQueTravado="Vem da Receita"
                  />
                )}
                <LinhaDado
                  icone="pin"
                  rotulo="Cidade"
                  valor={`${loja.city} · ${loja.state}`}
                  porQueTravado="Vem da Receita"
                />
              </section>
            )}
          </>
        )}
      </div>

      {temLoja && loja && (
        <aside className="lj-previa" aria-label="Como aparece no anúncio">
          <span className="lj-previa-rot">
            <span className="lj-vivo" aria-hidden="true" />
            Como aparece no anúncio
          </span>
          <PreviaLoja store={loja} />
        </aside>
      )}

      {loja && (
        <>
          <EditStoreNameModal
            open={editando === "loja-nome"}
            currentName={loja.name}
            onClose={fechar}
            onUpdated={atualizou}
          />
          <EditStorePhoneModal
            open={editando === "loja-telefone"}
            kind="phone"
            currentValue={loja.phone}
            onClose={fechar}
            onUpdated={atualizou}
          />
          <EditStorePhoneModal
            open={editando === "loja-whatsapp"}
            kind="whatsapp"
            currentValue={loja.whatsapp}
            onClose={fechar}
            onUpdated={atualizou}
          />
          <EditStoreEmailModal
            open={editando === "loja-email"}
            currentEmail={loja.email}
            onClose={fechar}
            onUpdated={atualizou}
          />
          <EditStoreDescriptionModal
            open={editando === "loja-sobre"}
            currentDescription={loja.description}
            onClose={fechar}
            onUpdated={atualizou}
          />
        </>
      )}
    </div>
  );
}
