/**
 * /app/funcionarios — Equipe: quem trabalha na loja.
 *
 * Visual: "Equipe · A · Crachás" (quadro, 08/12). Cada pessoa num crachá da loja (Cracha): você
 * primeiro (faixa preta), depois os funcionários ativos (vermelha) e os convites ainda não aceitos
 * (cinza, com os dias que faltam pro convite vencer). O último crachá é o de convidar, com o e-mail
 * ali mesmo (CrachaConvidar). Sem subtítulos.
 *
 * Lógica: a mesma de antes — só o lojista entra (os outros voltam pro /app); GET /employees lista;
 * convidar, reenviar, cancelar convite e remover chamam o employeesApi; cancelar e remover pedem
 * confirmação (ConfirmModal).
 */
"use client";

export const dynamic = "force-dynamic";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { Employee } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import { employeesApi } from "@/lib/employees-api";
import { storesApi } from "@/lib/stores-api";
import { useAuthStore } from "@/stores/auth.store";

import { ConfirmModal } from "../configuracao/_components/ConfirmModal";
import { Cracha } from "./_components/Cracha";
import { CrachaConvidar } from "./_components/CrachaConvidar";

type Remocao = { tipo: "remover" | "cancelar"; pessoa: Employee } | null;

const DIA = 24 * 60 * 60 * 1000;

function haQuanto(iso: string): string {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / DIA);
  if (dias < 1) return "hoje";
  if (dias === 1) return "ontem";
  if (dias < 14) return `há ${dias} dias`;
  if (dias < 60) return `há ${Math.floor(dias / 7)} semanas`;
  const meses = Math.floor(dias / 30);
  return meses < 12
    ? `há ${meses} meses`
    : `há ${Math.floor(meses / 12)} ano${meses >= 24 ? "s" : ""}`;
}

function iniciaisDe(texto: string): string {
  const partes = texto.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "??";
  if (partes.length === 1) return partes[0]!.slice(0, 2).toUpperCase();
  return `${partes[0]![0]}${partes[partes.length - 1]![0]}`.toUpperCase();
}

/** O anel dos dias que faltam pro convite vencer (o convite vale 7 dias). */
function AnelDias({ dias }: { dias: number }): JSX.Element {
  const graus = Math.round((360 * Math.max(0, Math.min(7, dias))) / 7);
  return (
    <span
      className="eq-anel"
      aria-hidden="true"
      style={{
        background: `conic-gradient(var(--fc-amarelo) 0 ${graus}deg, #e3e0d9 ${graus}deg 360deg)`,
      }}
    >
      <span>
        <b>{Math.max(0, dias)}</b>
        dias
      </span>
    </span>
  );
}

export default function EquipePage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [pessoas, setPessoas] = useState<Employee[] | null>(null);
  const [loja, setLoja] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [remocao, setRemocao] = useState<Remocao>(null);
  const [removendo, setRemovendo] = useState(false);
  const [erroRemocao, setErroRemocao] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const timerAviso = useRef<ReturnType<typeof setTimeout> | null>(null);

  const avisar = useCallback((texto: string): void => {
    if (timerAviso.current) clearTimeout(timerAviso.current);
    setAviso(texto);
    timerAviso.current = setTimeout(() => setAviso(null), 3500);
  }, []);
  useEffect(
    () => () => {
      if (timerAviso.current) clearTimeout(timerAviso.current);
    },
    [],
  );

  const load = useCallback(async (opts?: { silent?: boolean }): Promise<void> => {
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      const res = await employeesApi.list();
      setPessoas(res.employees);
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Só o lojista entra aqui.
    if (user && user.role !== "lojista") {
      router.replace("/app");
      return;
    }
    void load();
    storesApi
      .getMine()
      .then((res) => setLoja(res.store.name))
      .catch(() => setLoja(null));
  }, [user, router, load]);

  const confirmarRemocao = async (): Promise<void> => {
    if (!remocao) return;
    setErroRemocao(null);
    setRemovendo(true);
    try {
      await employeesApi.remove(remocao.pessoa.id);
      setRemocao(null);
      void load({ silent: true });
    } catch (err) {
      setErroRemocao(toFriendlyError(err));
    } finally {
      setRemovendo(false);
    }
  };

  const reenviar = async (pessoa: Employee): Promise<void> => {
    try {
      await employeesApi.resend(pessoa.id);
      avisar(`Convite reenviado pra ${pessoa.email}.`);
      void load({ silent: true });
    } catch (err) {
      setError(toFriendlyError(err));
    }
  };

  if (user && user.role !== "lojista") return <div />;

  const ativos = pessoas?.filter((p) => p.status === "ACTIVE") ?? [];
  const convites = pessoas?.filter((p) => p.status === "PENDING_ACTIVATION") ?? [];

  return (
    <div className="eq">
      {loading ? (
        <div className="eq-grade" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="eq-esqueleto" aria-hidden="true" />
          ))}
        </div>
      ) : error && !pessoas ? (
        <>
          <p className="eq-erro-geral" role="alert">
            {error}
          </p>
          <button type="button" className="eq-de-novo" onClick={() => void load()}>
            Tentar de novo
          </button>
        </>
      ) : (
        <>
          {error && (
            <p className="eq-erro-geral" role="alert">
              {error}
            </p>
          )}
          <div className="eq-grade">
            {user && (
              <Cracha
                tipo="dono"
                loja={loja}
                nome={user.name}
                email={user.email}
                iniciais={iniciaisDe(user.name)}
                selo={<span className="eq-selo-dono">Dono da loja</span>}
                rodape="Você"
              />
            )}
            {ativos.map((p) => (
              <Cracha
                key={p.id}
                tipo="ativo"
                loja={loja}
                nome={p.name}
                email={p.email}
                iniciais={iniciaisDe(p.name)}
                selo={
                  <span className="eq-selo-ativo">
                    <IconeDuo nome="check" tamanho={14} tom="verde" />
                    Ativo
                  </span>
                }
                rodape={`Entrou ${haQuanto(p.createdAt)}`}
                acoes={
                  <button
                    type="button"
                    className="eq-redondo"
                    aria-label={`Remover ${p.name}`}
                    title="Remover"
                    onClick={() => {
                      setErroRemocao(null);
                      setRemocao({ tipo: "remover", pessoa: p });
                    }}
                  >
                    <IconeDuo nome="trash" tamanho={20} />
                  </button>
                }
              />
            ))}
            {convites.map((p) => {
              const dias = p.invite
                ? Math.ceil((new Date(p.invite.expiresAt).getTime() - Date.now()) / DIA)
                : null;
              return (
                <Cracha
                  key={p.id}
                  tipo="convite"
                  loja={loja}
                  nome={p.email.split("@")[0] ?? p.email}
                  email={p.email}
                  iniciais={p.email.slice(0, 2).toUpperCase()}
                  selo={<span className="eq-selo-convite">Convite enviado</span>}
                  rodape={
                    dias === null ? (
                      `Convidado ${haQuanto(p.createdAt)}`
                    ) : dias > 0 ? (
                      <span className="eq-expira">
                        <AnelDias dias={dias} />
                        expira em {dias} {dias === 1 ? "dia" : "dias"}
                      </span>
                    ) : (
                      "Convite vencido"
                    )
                  }
                  acoes={
                    <>
                      <button
                        type="button"
                        className="eq-redondo"
                        aria-label={`Reenviar convite pra ${p.email}`}
                        title="Reenviar convite"
                        onClick={() => void reenviar(p)}
                      >
                        <IconeDuo nome="bolt" tamanho={20} tom="amarelo" />
                      </button>
                      <button
                        type="button"
                        className="eq-redondo"
                        aria-label={`Cancelar convite de ${p.email}`}
                        title="Cancelar convite"
                        onClick={() => {
                          setErroRemocao(null);
                          setRemocao({ tipo: "cancelar", pessoa: p });
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            d="M6 6l12 12M18 6L6 18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>
                    </>
                  }
                />
              );
            })}
            <CrachaConvidar
              onConvidado={(email) => {
                avisar(`Convite enviado pra ${email}.`);
                void load({ silent: true });
              }}
            />
          </div>
        </>
      )}

      {aviso && (
        <div className="rd-toast" role="status">
          {aviso}
        </div>
      )}

      <ConfirmModal
        open={remocao !== null}
        title={
          remocao?.tipo === "cancelar"
            ? "Cancelar convite?"
            : `Remover ${remocao?.pessoa.name ?? "funcionário"}?`
        }
        description={
          remocao?.tipo === "cancelar"
            ? "O convite será invalidado. Você pode convidar essa pessoa novamente depois."
            : "O funcionário perderá acesso imediato. Sessões ativas serão encerradas. Essa ação não pode ser desfeita."
        }
        confirmLabel={remocao?.tipo === "cancelar" ? "Cancelar convite" : "Remover funcionário"}
        confirmVariant="danger"
        loading={removendo}
        error={erroRemocao}
        onConfirm={() => void confirmarRemocao()}
        onCancel={() => setRemocao(null)}
      />
    </div>
  );
}
