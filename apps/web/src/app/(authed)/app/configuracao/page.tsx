/**
 * /app/configuracao — Loja: os dados da loja, os seus e os aparelhos conectados.
 *
 * Visual: "Loja · A · Vitrine ao vivo" (quadro, 08/12). Uma página só, em blocos: Sua loja, Dados da
 * Receita (cadeado), Você e Aparelhos conectados; do lado, a prévia de como a loja aparece no anúncio
 * (PreviaLoja). Sem subtítulos e sem abas.
 *
 * Lógica: a mesma de antes — os blocos da loja só pro lojista com loja (user.role === "lojista" e
 * storeId); editar abre as mesmas janelas (EditStore*, EditName, EditPhone, EditPassword, EditLogo);
 * CNPJ, razão social, nome fantasia e cidade vêm da Receita e não mudam; e-mail e CPF da pessoa também
 * não. Aparelhos = sessionsApi (sair de um ou de todos os outros).
 */
"use client";

export const dynamic = "force-dynamic";

import { useCallback, useEffect, useState } from "react";

import type { PublicStore } from "@radar/types";

import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";
import { useAuthStore } from "@/stores/auth.store";

import { AparelhosConectados } from "./_components/AparelhosConectados";
import { EditNameModal } from "./_components/EditNameModal";
import { EditPasswordModal } from "./_components/EditPasswordModal";
import { EditPhoneModal } from "./_components/EditPhoneModal";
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
  | "nome"
  | "whatsapp"
  | "senha"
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

/** CPF com o meio escondido (LGPD): 123.***.***-09. */
function cpfEscondido(raw: string | null): string | null {
  if (!raw) return null;
  const c = raw.replace(/\D/g, "");
  if (c.length !== 11) return raw;
  return `${c.slice(0, 3)}.***.***-${c.slice(9)}`;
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

  if (!user) return <div />;

  const fechar = (): void => setEditando(null);
  const atualizou = (): void => void carregarLoja({ silent: true });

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

        <section className="lj-secao" aria-labelledby="lj-voce">
          <h2 id="lj-voce" className="lj-secao-titulo">
            Você
          </h2>
          <LinhaDado
            icone="user"
            rotulo="Nome"
            valor={user.name}
            onEditar={() => setEditando("nome")}
          />
          <LinhaDado
            icone="chat"
            rotulo="WhatsApp"
            valor={telefone(user.phone)}
            onEditar={() => setEditando("whatsapp")}
          />
          <LinhaDado icone="mail" rotulo="E-mail" valor={user.email} />
          <LinhaDado icone="shield" rotulo="CPF" valor={cpfEscondido(user.cpf)} />
          <LinhaDado
            icone="cadeado"
            rotulo="Senha"
            valor="••••••••"
            onEditar={() => setEditando("senha")}
          />
        </section>

        <AparelhosConectados />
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

      <EditNameModal open={editando === "nome"} currentName={user.name} onClose={fechar} />
      <EditPhoneModal open={editando === "whatsapp"} currentPhone={user.phone} onClose={fechar} />
      <EditPasswordModal open={editando === "senha"} onClose={fechar} />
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
