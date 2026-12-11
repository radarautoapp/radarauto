/**
 * StepEmail — email com pré-check de duplicidade no goNext.
 */
import { FormField, Input } from "@/features/flashcar/painel/campos";

export interface StepEmailProps {
  value: string;
  onChange: (v: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  disabled: boolean;
  error: string | null;
}

export function StepEmail({
  value,
  onChange,
  onKeyDown,
  disabled,
  error,
}: StepEmailProps): JSX.Element {
  return (
    <>
      <h1 className="wiz-title">Qual o seu melhor e-mail?</h1>
      <FormField
        label="E-mail"
        htmlFor="email"
        error={error}
        hint={error ? undefined : "Vamos mandar um código pra confirmar."}
      >
        <Input
          id="email"
          type="email"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          placeholder="voce@sualoja.com.br"
          autoComplete="email"
          invalid={!!error}
          required
          autoFocus
        />
      </FormField>
    </>
  );
}
