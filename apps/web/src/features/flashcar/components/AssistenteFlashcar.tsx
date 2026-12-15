/**
 * AssistenteFlashcar
 *
 * Propósito: casca das etapas do cadastro no visual da Flashcar — Voltar, "Passo N de M",
 *   "Já tem conta? Entrar", barrinha de progresso, a etapa atual, o erro e o Continuar.
 * Contexto: usado só no cadastro (app/(public)/cadastro/page.tsx), dentro do AuthFlashcar.
 *   Faz o mesmo papel do WizardShell do @radar/ui (que fica intacto) com a mesma API do useWizard.
 * Regras importantes: não decide nada — avança/volta pelo wizard (validação e pré-checks ficam
 *   na página e no back-end).
 * A11y: botões reais; erro com role="alert"; a barra de progresso é decorativa (o texto diz o passo).
 */
"use client";

import type { WizardApi } from "@radar/ui";
import Link from "next/link";
import type { ReactNode } from "react";

export type AssistenteFlashcarProps<K extends string> = {
  wizard: WizardApi<K>;
  children: ReactNode;
  /** Texto do botão de avançar (ex.: "Continuar", "Criar conta"). */
  nextLabel: string;
  /** Texto do botão enquanto valida/salva. */
  busyLabel: string;
  /** O campo do passo já mostra o erro embaixo dele: a caixa vermelha não repete. */
  erroNoCampo?: boolean;
  /** O "Já tem conta? Entrar", com a volta de onde a pessoa veio. */
  hrefEntrar?: string;
  /** Erro extra a mostrar além do wizard.error. */
  extraError?: string | null;
};

const SETA = (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12h14M13 6l6 6-6 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const VOLTA = (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M19 12H5M11 6l-6 6 6 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function AssistenteFlashcar<K extends string>({
  wizard,
  children,
  nextLabel,
  busyLabel,
  extraError = null,
  erroNoCampo = false,
  hrefEntrar = "/login",
}: AssistenteFlashcarProps<K>): JSX.Element {
  const erro = erroNoCampo ? null : (wizard.error ?? extraError);
  const animacao = wizard.direction === "forward" ? "fc-etapa-frente" : "fc-etapa-volta";
  return (
    <div className="fc-assistente">
      <div className="fc-assistente-topo">
        <div className="fc-assistente-linha">
          <span className="fc-assistente-passo">
            {!wizard.isFirstStep && (
              <button
                type="button"
                className="fc-voltar"
                onClick={wizard.goBack}
                disabled={wizard.busy}
              >
                {VOLTA}
                Voltar
              </button>
            )}
            <span>
              Passo {wizard.stepIndex + 1} de {wizard.totalSteps}
            </span>
          </span>
          <Link href={hrefEntrar} className="fc-ja-tem">
            Já tem conta? <strong>Entrar</strong>
          </Link>
        </div>
        <span className="fc-progresso" aria-hidden="true">
          {wizard.steps.map((s, i) => (
            <span key={s} className={i <= wizard.stepIndex ? "on" : undefined} />
          ))}
        </span>
      </div>
      <div key={`${wizard.currentStep}-${wizard.stepIndex}`} className={`fc-etapa ${animacao}`}>
        {children}
        {erro && (
          <div className="auth-error" role="alert">
            <span>{erro}</span>
          </div>
        )}
      </div>
      <button
        type="button"
        className="fc-botao lv-brilho"
        onClick={() => void wizard.goNext()}
        disabled={!wizard.canAdvance || wizard.busy}
        aria-busy={wizard.busy || undefined}
      >
        {wizard.busy ? busyLabel : nextLabel}
        {!wizard.busy && SETA}
        <span className="lv-brilho-f" aria-hidden="true" />
      </button>
    </div>
  );
}
