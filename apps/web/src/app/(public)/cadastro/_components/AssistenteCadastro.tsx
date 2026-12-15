/**
 * AssistenteCadastro — o passo a passo do cadastro (useWizard + a casca da Flashcar: AuthFlashcar +
 * AssistenteFlashcar), usado em dois lugares:
 *
 *  - /cadastro (modo "revendedor"): o site público só cadastra revendedor.
 *    Nome → CPF → E-mail → Código do e-mail → Telefone → Senha.
 *  - /convite-loja/[token] (modo "lojista"): o lojista convidado pelo admin.
 *    CNPJ → Revisão → Telefone → Senha. O e-mail é o do convite (aparece travado no
 *    1º passo) e não tem código de e-mail: o link do convite já prova que o e-mail é dele. Sem nome e
 *    CPF da pessoa (14/12/2026): a API dá à conta o nome da loja (dá pra trocar em Minha conta).
 *
 * Regras importantes: quem decide é o back-end (CNPJ automotivo, CPF/e-mail livres, convite válido,
 *   loja já liberada pra vender). Aqui só validações de formato e os pré-checks de CPF/e-mail.
 *   O último passo (Senha) tem o aceite dos termos de uso e da política de privacidade: o "Criar
 *   conta" só libera marcado, e a API exige o acceptTerms e grava a data (User.termsAcceptedAt).
 * Volta: com ?next=/app/… (ex.: o "Criar conta" do link compartilhado do carro), o botão do fim leva
 *   pra lá em vez do painel — só caminho interno (destinoSeguro).
 * A11y: cada etapa tem rótulos próprios; o e-mail travado é um input readOnly com rótulo.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import type { CnpjLookupResponse } from "@radar/types";
import { useWizard } from "@radar/ui";

import { authApi } from "@/lib/auth-api";
import { comVolta, DESTINO_PADRAO, destinoSeguro } from "@/lib/destino-seguro";
import { resolveError, toFriendlyError } from "@/lib/error-messages";
import { isValidCpf, maskCpf, normalizeCpf } from "@/lib/cpf";
import { AssistenteFlashcar } from "@/features/flashcar/components/AssistenteFlashcar";
import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import { JanelaSucesso } from "@/features/flashcar/components/JanelaSucesso";
import { openSans } from "@/features/flashcar/fonte";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { useAuthStore } from "@/stores/auth.store";

import { maskPhone } from "./masks";
import { StepCnpj, type CnpjStepError } from "./StepCnpj";
import { StepCpf } from "./StepCpf";
import { StepEmail } from "./StepEmail";
import { StepName } from "./StepName";
import { StepPassword } from "./StepPassword";
import { StepPhone } from "./StepPhone";
import { StepReview } from "./StepReview";
import { StepVerifyEmail } from "./StepVerifyEmail";
import { StepVerifyPhone } from "./StepVerifyPhone";
import { EMPTY_USER, STEPS_BY_TYPE, type StepKey, type UserForm } from "./types";

export type AssistenteCadastroProps =
  | { modo: "revendedor" }
  | { modo: "lojista"; convite: { token: string; email: string } };

/** A API não aceita mais a confirmação do e-mail: tem que confirmar de novo. */
const COMPROVANTE_VENCIDO = new Set([
  "INVALID_VERIFICATION_TOKEN",
  "VERIFICATION_TOKEN_ALREADY_USED",
  "VERIFICATION_TARGET_MISMATCH",
]);

export function AssistenteCadastro(props: AssistenteCadastroProps): JSX.Element {
  const router = useRouter();
  const lojista = props.modo === "lojista" ? props.convite : null;
  const [destino, setDestino] = useState(DESTINO_PADRAO);
  useEffect(() => {
    setDestino(destinoSeguro(new URLSearchParams(window.location.search).get("next")));
  }, []);
  const vaiProAnuncio = destino.startsWith("/app/catalogo/");
  const setSession = useAuthStore((s) => s.setSession);

  const [userForm, setUserForm] = useState<UserForm>(() => ({
    ...EMPTY_USER,
    email: lojista?.email ?? "",
  }));

  const [cnpjInput, setCnpjInput] = useState("");
  const [cnpjData, setCnpjData] = useState<CnpjLookupResponse | null>(null);
  const [cnpjLoading, setCnpjLoading] = useState(false);
  const [cnpjError, setCnpjError] = useState<CnpjStepError | null>(null);

  const [emailVerifToken, setEmailVerifToken] = useState<string | null>(null);
  const [phoneVerifToken, setPhoneVerifToken] = useState<string | null>(null);

  const [cpfStepError, setCpfStepError] = useState<string | null>(null);
  const [emailStepError, setEmailStepError] = useState<string | null>(null);
  const [phoneStepError, setPhoneStepError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [pwConfirmError, setPwConfirmError] = useState<string | null>(null);
  const [aceitouTermos, setAceitouTermos] = useState(false);

  const steps: StepKey[] = useMemo(() => STEPS_BY_TYPE[props.modo], [props.modo]);

  const validateStep = (key: StepKey): boolean => {
    switch (key) {
      case "cnpj":
        return cnpjData !== null && cnpjData.status === "ATIVA";
      case "review":
        return cnpjData !== null;
      case "name": {
        const parts = (userForm.name ?? "")
          .trim()
          .split(/\s+/)
          .filter((p) => p.length >= 2);
        return parts.length >= 2;
      }
      case "cpf":
        return isValidCpf(userForm.cpf ?? "");
      case "email":
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userForm.email ?? "");
      case "verify-email":
        return emailVerifToken !== null;
      case "phone":
        return (userForm.phone ?? "").replace(/\D/g, "").length >= 10;
      case "verify-phone":
        return phoneVerifToken !== null;
      case "password":
        return (
          (userForm.password ?? "").length >= 8 &&
          userForm.password === userForm.passwordConfirm &&
          aceitouTermos
        );
      default:
        return false;
    }
  };

  const onBeforeNext = async (key: StepKey): Promise<string | null> => {
    if (key === "cpf") {
      setCpfStepError(null);
      try {
        const res = await authApi.checkCpf(userForm.cpf);
        if (!res.available) {
          setCpfStepError("Este CPF já está cadastrado.");
          return "Este CPF já está cadastrado.";
        }
        return null;
      } catch (err) {
        const msg = toFriendlyError(err);
        setCpfStepError(msg);
        return msg;
      }
    }
    if (key === "email") {
      setEmailStepError(null);
      try {
        const res = await authApi.checkEmail(userForm.email);
        if (!res.available) {
          setEmailStepError("Este e-mail já está cadastrado.");
          return "Este e-mail já está cadastrado.";
        }
        return null;
      } catch (err) {
        const msg = toFriendlyError(err);
        setEmailStepError(msg);
        return msg;
      }
    }
    return null;
  };

  const submit = async (): Promise<void> => {
    if (!lojista && !emailVerifToken) return;
    setSubmitting(true);
    try {
      const res = lojista
        ? await authApi.registerLojista({
            // sem nome e CPF (14/12/2026): a conta nasce com o nome da loja
            phone: userForm.phone,
            password: userForm.password,
            cnpj: cnpjData?.cnpj ?? cnpjInput.replace(/\D/g, ""),
            inviteToken: lojista.token,
            acceptTerms: true,
          })
        : await authApi.registerRevendedor({
            name: userForm.name,
            email: userForm.email,
            phone: userForm.phone,
            cpf: normalizeCpf(userForm.cpf),
            password: userForm.password,
            emailVerificationToken: emailVerifToken as string,
            acceptTerms: true,
          });
      setSession(res.user, res.sessionId);
      setSuccess(true);
    } catch (err) {
      const { code, message } = resolveError(err);
      // a confirmação do e-mail venceu (30 min) ou já foi usada: volta pro passo do código, que manda um novo. Antes a
      // pessoa ficava presa: o aviso mandava refazer e o passo dizia "Email verificado!" (15/12/2026)
      if (!lojista && COMPROVANTE_VENCIDO.has(code)) {
        setEmailVerifToken(null);
        wizard.goTo(steps.indexOf("verify-email"), "back");
        throw new Error("A confirmação do e-mail venceu. Digite o código novo que enviamos.");
      }
      throw new Error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const wizard = useWizard<StepKey>({
    steps,
    validateStep,
    onBeforeNext,
    onComplete: submit,
  });

  const { currentStep } = wizard;

  // O nome começa vazio: não vem mais do sócio do CNPJ (14/12/2026, sem dado pessoal do dono no cadastro).

  /* Invalida tokens se email/phone mudam após verificar */
  useEffect(() => {
    if (emailVerifToken) setEmailVerifToken(null);
    if (emailStepError) setEmailStepError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userForm.email]);

  useEffect(() => {
    if (phoneVerifToken) setPhoneVerifToken(null);
    if (phoneStepError) setPhoneStepError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userForm.phone]);

  const handleNameChange = (v: string): void => {
    setUserForm((prev) => ({ ...prev, name: v }));
  };

  const checkPasswordsMatch = (): void => {
    if (!userForm.passwordConfirm) {
      setPwConfirmError(null);
      return;
    }
    setPwConfirmError(
      userForm.password === userForm.passwordConfirm ? null : "As senhas não coincidem.",
    );
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void wizard.goNext();
    }
  };

  return (
    <>
      <AuthFlashcar compacto={!wizard.isFirstStep}>
        <AssistenteFlashcar
          wizard={wizard}
          nextLabel={wizard.isLastStep ? "Criar conta" : "Continuar"}
          busyLabel={submitting ? "Criando conta…" : "Validando…"}
          erroNoCampo={
            (currentStep === "cpf" && !!cpfStepError) ||
            (currentStep === "email" && !!emailStepError)
          }
          // quem veio de um link de carro continua voltando pra ele depois de entrar
          hrefEntrar={comVolta("/login", destino)}
        >
          {lojista && currentStep === "cnpj" && (
            <div className="fc-convite-loja">
              <span className="fc-convite-chip">
                <IconeDuo nome="loja" tamanho={18} tom="amarelo" />
                Convite da Flashcar
              </span>
              <div className="fc-campo">
                <label className="fc-rotulo" htmlFor="convite-loja-email">
                  E-mail da conta
                </label>
                <div className="fc-caixa fc-caixa-travada">
                  <input id="convite-loja-email" type="email" value={lojista.email} readOnly />
                  <span className="fc-cadeado" title="Vem do convite" aria-hidden="true">
                    <IconeDuo nome="cadeado" tamanho={20} tom="cinza" />
                  </span>
                </div>
              </div>
            </div>
          )}
          {currentStep === "cnpj" && (
            <StepCnpj
              cnpjInput={cnpjInput}
              setCnpjInput={setCnpjInput}
              cnpjData={cnpjData}
              setCnpjData={setCnpjData}
              cnpjLoading={cnpjLoading}
              setCnpjLoading={setCnpjLoading}
              cnpjError={cnpjError}
              setCnpjError={setCnpjError}
              disabled={wizard.busy}
            />
          )}
          {currentStep === "review" && cnpjData && <StepReview data={cnpjData} />}
          {currentStep === "name" && (
            <StepName
              value={userForm.name}
              onChange={handleNameChange}
              onKeyDown={onInputKeyDown}
              disabled={wizard.busy}
            />
          )}
          {currentStep === "cpf" && (
            <StepCpf
              value={userForm.cpf}
              onChange={(v) => setUserForm((p) => ({ ...p, cpf: maskCpf(v) }))}
              onKeyDown={onInputKeyDown}
              disabled={wizard.busy}
              error={cpfStepError}
              onValueChange={() => {
                if (cpfStepError) setCpfStepError(null);
              }}
            />
          )}
          {currentStep === "email" && (
            <StepEmail
              value={userForm.email}
              onChange={(v) => setUserForm((p) => ({ ...p, email: v }))}
              onKeyDown={onInputKeyDown}
              disabled={wizard.busy}
              error={emailStepError}
            />
          )}
          {currentStep === "verify-email" && (
            <StepVerifyEmail
              email={userForm.email}
              token={emailVerifToken}
              onVerified={(t) => {
                setEmailVerifToken(t);
                wizard.goTo(wizard.stepIndex + 1, "forward");
              }}
            />
          )}
          {currentStep === "phone" && (
            <StepPhone
              value={userForm.phone}
              onChange={(v) => setUserForm((p) => ({ ...p, phone: maskPhone(v) }))}
              onKeyDown={onInputKeyDown}
              disabled={wizard.busy}
              error={phoneStepError}
            />
          )}
          {currentStep === "verify-phone" && (
            <StepVerifyPhone
              phone={userForm.phone}
              token={phoneVerifToken}
              onVerified={(t) => {
                setPhoneVerifToken(t);
                wizard.goTo(wizard.stepIndex + 1, "forward");
              }}
            />
          )}
          {currentStep === "password" && (
            <StepPassword
              password={userForm.password}
              passwordConfirm={userForm.passwordConfirm}
              onPasswordChange={(v) => {
                setUserForm((p) => ({ ...p, password: v }));
                if (pwConfirmError) setPwConfirmError(null);
              }}
              onPasswordConfirmChange={(v) => {
                setUserForm((p) => ({ ...p, passwordConfirm: v }));
                if (pwConfirmError) setPwConfirmError(null);
              }}
              onPasswordConfirmBlur={checkPasswordsMatch}
              pwConfirmError={pwConfirmError}
              onKeyDown={onInputKeyDown}
              disabled={wizard.busy}
            />
          )}
          {currentStep === "password" && (
            <label className="fc-aceite">
              <input
                type="checkbox"
                checked={aceitouTermos}
                onChange={(e) => setAceitouTermos(e.target.checked)}
                disabled={wizard.busy}
              />
              <span className="fc-aceite-caixa" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24">
                  <path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>
                Li e aceito os{" "}
                <Link href="/termos" target="_blank" rel="noopener noreferrer">
                  termos de uso
                </Link>{" "}
                e a{" "}
                <Link href="/privacidade" target="_blank" rel="noopener noreferrer">
                  política de privacidade
                </Link>
                .
              </span>
            </label>
          )}
        </AssistenteFlashcar>
      </AuthFlashcar>

      <div className={`fc-tema ${openSans.variable}`}>
        <JanelaSucesso
          aberta={success}
          titulo="Conta criada!"
          texto={lojista ? "Sua loja já pode vender na Flashcar." : "Bem-vindo à Flashcar."}
          rotulo={vaiProAnuncio ? "Ver o anúncio" : "Ir para o painel"}
          onSeguir={() => router.push(destino)}
        />
      </div>
    </>
  );
}
