/**
 * campos — campo, caixa de texto, senha e botão do painel no design novo
 *
 * Propósito: as peças das janelas de editar (Loja e Minha conta) sem o design antigo (11/12/2026: o
 *   `@radar/ui` desenhava rótulo, caixa, olho da senha e botões do jeito de antes). Mesma API das
 *   peças antigas (FormField, Input, PasswordInput, Button) pra trocar só o import; o ícone do botão é
 *   o nome de um ícone de duas cores (IconeDuo), não mais um componente.
 * Contexto: configuracao/_components (EditNameModal, EditPhoneModal, EditPasswordModal, EditStore*,
 *   EditLogoModal). O estilo mora no painel.css (`.fc-painel .pn-campo…`, `.pn-botao-forte/claro`).
 * A11y: rótulo ligado ao campo (htmlFor), erro com aria-invalid, olho com aria-label/aria-pressed.
 */
"use client";

import { forwardRef, useState } from "react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

import { IconeDuo, type NomeIcone } from "./IconeDuo";

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}

export function FormField({ label, htmlFor, hint, error, children }: FormFieldProps): JSX.Element {
  return (
    <div className="pn-campo">
      <label className="pn-rotulo" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <span className="pn-campo-erro">{error}</span>
      ) : hint ? (
        <span className="pn-dica">{hint}</span>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, className = "", ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      className={`pn-entrada${invalid ? " com-erro" : ""} ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
});

export type PasswordInputProps = Omit<InputProps, "type">;

/** O olho das telas de entrar e cadastrar (riscado quando a senha está à mostra). */
function Olho({ riscado }: { riscado: boolean }): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M1.8 12C3.9 7.9 7.6 5 12 5s8.1 2.9 10.2 7c-2.1 4.1-5.8 7-10.2 7s-8.1-2.9-10.2-7z"
        fill="#F3A9A6"
      />
      <path d="M8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0z" fill="#B32424" />
      {riscado && (
        <path
          d="M3.5 3.5L20.5 20.5"
          fill="none"
          stroke="#B32424"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ disabled, className, ...rest }, ref) {
    const [visivel, setVisivel] = useState(false);
    return (
      <div className={`pn-senha ${className ?? ""}`.trim()}>
        <Input ref={ref} type={visivel ? "text" : "password"} disabled={disabled} {...rest} />
        <button
          type="button"
          className="pn-senha-olho"
          onClick={() => setVisivel((v) => !v)}
          onMouseDown={(e) => e.preventDefault()}
          disabled={disabled}
          aria-label={visivel ? "Esconder senha" : "Mostrar senha"}
          aria-pressed={visivel}
          tabIndex={-1}
        >
          <Olho riscado={visivel} />
        </button>
      </div>
    );
  },
);

type Variante = "primary" | "secondary" | "ghost" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variante;
  loading?: boolean;
  block?: boolean;
  /** Ícone de duas cores antes do texto. */
  icone?: NomeIcone;
}

export function Button({
  variant = "primary",
  loading = false,
  block = false,
  icone,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps): JSX.Element {
  const forte = variant === "primary" || variant === "danger";
  const classes = [
    forte ? "pn-botao-forte" : "pn-botao-claro",
    block && "pn-botao-largo",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {icone && <IconeDuo nome={icone} tamanho={20} tom={forte ? "fav" : "tinta"} />}
      {children}
    </button>
  );
}

/** O aviso de erro das janelas (no lugar do bloco com o ícone do design antigo). */
export function AvisoErro({ children }: { children: ReactNode }): JSX.Element {
  return (
    <p className="pn-aviso-erro" role="alert">
      <IconeDuo nome="alerta" tamanho={20} />
      <span>{children}</span>
    </p>
  );
}
