/**
 * OtpStep — componente reutilizável de input OTP de 6 dígitos.
 *
 * Lida com: auto-advance, backspace, paste, auto-submit ao completar, cooldown,
 * exibição do código em dev. Polimórfico via canal (email | phone).
 */
"use client";

import { useEffect, useRef, useState } from "react";

import { ApiClientError } from "@/lib/api";
import { toFriendlyError } from "@/lib/error-messages";
import { IconeDuo, type NomeIcone } from "@/features/flashcar/painel/IconeDuo";

export interface OtpStepProps {
  channel: "email" | "phone";
  target: string;
  maskedTarget: string;
  /** Ícone de duas cores do título (mail, shield…). */
  icone: NomeIcone;
  title: string;
  tokenAlreadySet: boolean;
  onVerified: (token: string) => void;
  send: (t: string) => Promise<{ cooldownSeconds: number; expiresAt: string }>;
  confirm: (t: string, code: string) => Promise<{ verificationToken: string }>;
}

export function OtpStep({
  channel,
  target,
  maskedTarget,
  icone,
  title,
  tokenAlreadySet,
  onVerified,
  send,
  confirm,
}: OtpStepProps): JSX.Element {
  const [code, setCode] = useState<string[]>(["", "", "", "", "", ""]);
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (sentTo === target || tokenAlreadySet) return;
    void sendCode(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  /** `sozinho` = o envio automático ao abrir o passo (o outro é o botão Reenviar). */
  const sendCode = async (sozinho = false): Promise<void> => {
    setError(null);
    setSending(true);
    try {
      const res = await send(target);
      setSentTo(target);
      setCooldown(res.cooldownSeconds);
      setCode(["", "", "", "", "", ""]);
      inputsRef.current[0]?.focus();
    } catch (err) {
      // voltou um passo e avançou de novo em menos de 1 minuto: o código que acabou de sair continua valendo, então
      // não é erro (antes abria com "Aguarde alguns segundos…", como se algo tivesse falhado)
      if (sozinho && err instanceof ApiClientError && err.code === "VERIFICATION_COOLDOWN") {
        setSentTo(target);
        setCooldown(Number(err.details?.cooldownSeconds) || 60);
        return;
      }
      setError(toFriendlyError(err));
    } finally {
      setSending(false);
    }
  };

  const confirmCode = async (full: string): Promise<void> => {
    if (full.length !== 6 || confirming || tokenAlreadySet) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await confirm(target, full);
      onVerified(res.verificationToken);
    } catch (err) {
      setError(toFriendlyError(err));
      setCode(["", "", "", "", "", ""]);
      inputsRef.current[0]?.focus();
    } finally {
      setConfirming(false);
    }
  };

  /** Põe o código inteiro nas casas (colado, ou sugerido pelo celular). */
  const preencher = (digitos: string): void => {
    setCode(Array.from({ length: 6 }, (_, i) => digitos[i] ?? ""));
    inputsRef.current[Math.min(digitos.length, 5)]?.focus();
    if (digitos.length === 6) void confirmCode(digitos);
  };

  const onDigitChange = (idx: number, val: string): void => {
    const digitos = val.replace(/\D/g, "");
    // o celular sugere o código do e-mail e põe os 6 números numa casa só: antes ficava só o primeiro (15/12/2026)
    if (digitos.length >= 4) return preencher(digitos.slice(0, 6));
    // casa que já tinha número: vale o novo
    const digit = (digitos.length > 1 ? digitos.replace(code[idx] ?? "", "") : digitos).slice(0, 1);
    const next = [...code];
    next[idx] = digit;
    setCode(next);
    if (digit && idx < 5) inputsRef.current[idx + 1]?.focus();
    const full = next.join("");
    if (full.length === 6) void confirmCode(full);
  };

  const onDigitKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Backspace" && !code[idx] && idx > 0) inputsRef.current[idx - 1]?.focus();
    if (e.key === "ArrowLeft" && idx > 0) inputsRef.current[idx - 1]?.focus();
    if (e.key === "ArrowRight" && idx < 5) inputsRef.current[idx + 1]?.focus();
  };

  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>): void => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 0) return;
    e.preventDefault();
    preencher(pasted);
  };

  return (
    <>
      <h1 className="wiz-title">
        <IconeDuo nome={icone} tamanho={24} className="fc-titulo-ic" />
        {title}
      </h1>
      <p className="wiz-sub" style={{ marginBottom: 14 }}>
        Enviamos um código de 6 números para <strong>{maskedTarget}</strong>.
      </p>

      <div className="otp-grid" onPaste={onPaste}>
        {code.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              inputsRef.current[i] = el;
            }}
            className={`otp-input${d ? " filled" : ""}${error ? " invalid" : ""}`}
            value={d}
            onChange={(e) => onDigitChange(i, e.target.value)}
            onKeyDown={(e) => onDigitKeyDown(i, e)}
            disabled={sending || confirming || tokenAlreadySet}
            onFocus={(e) => e.target.select()}
            inputMode="numeric"
            // só a primeira recebe a sugestão do celular (sem maxLength, que cortaria o código em 1 número)
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Dígito ${i + 1}`}
          />
        ))}
      </div>

      {error && (
        <div className="auth-error" role="alert" style={{ marginTop: 10 }}>
          <IconeDuo nome="alerta" tamanho={20} />
          <span>{error}</span>
        </div>
      )}

      {tokenAlreadySet && (
        <div className="fc-ok-linha">
          <IconeDuo nome="check" tamanho={18} tom="verde" />
          {channel === "email" ? "E-mail verificado!" : "Telefone verificado!"}
        </div>
      )}

      <div className="otp-meta">
        <span>
          {sending && "Enviando código..."}
          {!sending && confirming && "Verificando código..."}
          {!sending && !confirming && !tokenAlreadySet && "Não recebeu o código?"}
        </span>
        <button
          type="button"
          className="otp-resend"
          onClick={() => void sendCode()}
          disabled={sending || cooldown > 0 || tokenAlreadySet}
        >
          {cooldown > 0 ? (
            <span className="otp-cooldown">Reenviar em {cooldown}s</span>
          ) : (
            "Reenviar código"
          )}
        </button>
      </div>
    </>
  );
}
