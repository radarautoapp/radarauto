/**
 * /app/conta — Minha conta: os seus dados (nome, WhatsApp, e-mail, CPF, senha) e os aparelhos conectados.
 *
 * Por quê (11/12/2026, pedido do Matheus): "os dados pessoais do dono da empresa não precisam estar
 *   vinculados ali [na tela Loja], apenas da empresa". A Loja ficou só com a empresa; o que é da pessoa
 *   veio pra cá, pra todo mundo (dono, gestor, funcionário e comprador), pelo menu da conta (o avatar).
 * Visual: os mesmos blocos de antes ("Você" e "Aparelhos conectados", estilos lj-* do loja.css). Sem
 *   subtítulos.
 * Lógica: a mesma de antes — editar abre EditName, EditPhone e EditPassword; e-mail e CPF não mudam;
 *   Aparelhos = sessionsApi (sair de um ou de todos os outros).
 * Conta da loja (14/12/2026, pedido do Matheus: "nome e cpf não precisa também… apenas para a loja"):
 *   com a loja aberta como dono (role lojista) não aparecem Nome nem CPF, igual ao cadastro da loja, que
 *   não pede mais esses dados. Comprador, gestor e negociador continuam vendo os dois.
 * A11y: cada bloco é uma section com título; os botões de editar têm rótulo próprio (LinhaDado).
 */
"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";

import { telefoneParaLer } from "@/lib/whatsapp";
import { useAuthStore } from "@/stores/auth.store";

import { AparelhosConectados } from "../configuracao/_components/AparelhosConectados";
import { EditNameModal } from "../configuracao/_components/EditNameModal";
import { EditPasswordModal } from "../configuracao/_components/EditPasswordModal";
import { EditPhoneModal } from "../configuracao/_components/EditPhoneModal";
import { LinhaDado } from "../configuracao/_components/LinhaDado";

type Editando = null | "nome" | "whatsapp" | "senha";

/** CPF com o meio escondido (LGPD): 123.***.***-09. */
function cpfEscondido(raw: string | null): string | null {
  if (!raw) return null;
  const c = raw.replace(/\D/g, "");
  if (c.length !== 11) return raw;
  return `${c.slice(0, 3)}.***.***-${c.slice(9)}`;
}

export default function MinhaContaPage(): JSX.Element {
  const user = useAuthStore((s) => s.user);
  const [editando, setEditando] = useState<Editando>(null);

  if (!user) return <div />;
  const fechar = (): void => setEditando(null);
  const contaDaLoja = user.role === "lojista";

  return (
    <div className="lj">
      <div className="lj-blocos">
        <section className="lj-secao" aria-labelledby="lj-voce">
          <h2 id="lj-voce" className="lj-secao-titulo">
            Você
          </h2>
          {!contaDaLoja && (
            <LinhaDado
              icone="user"
              rotulo="Nome"
              valor={user.name}
              onEditar={() => setEditando("nome")}
            />
          )}
          <LinhaDado
            icone="chat"
            rotulo="WhatsApp"
            valor={user.phone ? telefoneParaLer(user.phone) : null}
            onEditar={() => setEditando("whatsapp")}
          />
          <LinhaDado icone="mail" rotulo="E-mail" valor={user.email} />
          {!contaDaLoja && <LinhaDado icone="shield" rotulo="CPF" valor={cpfEscondido(user.cpf)} />}
          <LinhaDado
            icone="cadeado"
            rotulo="Senha"
            valor="••••••••"
            onEditar={() => setEditando("senha")}
          />
        </section>

        <AparelhosConectados />
      </div>

      <EditNameModal open={editando === "nome"} currentName={user.name} onClose={fechar} />
      <EditPhoneModal open={editando === "whatsapp"} currentPhone={user.phone} onClose={fechar} />
      <EditPasswordModal open={editando === "senha"} onClose={fechar} />
    </div>
  );
}
