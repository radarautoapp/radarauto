/**
 * Types compartilhados do wizard de cadastro.
 *
 * Mantém o domínio do wizard isolado de Next/React.
 */

export type AccountType = "revendedor" | "lojista";

export type StepKey =
  | "cnpj"
  | "review"
  | "name"
  | "cpf"
  | "email"
  | "verify-email"
  | "phone"
  | "verify-phone"
  | "password";

export interface UserForm {
  name: string;
  cpf: string;
  email: string;
  phone: string;
  password: string;
  passwordConfirm: string;
}

export const EMPTY_USER: UserForm = {
  name: "",
  cpf: "",
  email: "",
  phone: "",
  password: "",
  passwordConfirm: "",
};

/**
 * Passos de cada cadastro. O site público só cadastra revendedor; o lojista só entra pelo convite do
 * admin (/convite-loja/[token]) — o e-mail vem do convite, por isso o lojista não tem passo de e-mail.
 * O lojista não tem nome nem CPF (14/12/2026: "não quero que seja obrigatório e quero remover dos steps
 * de cadastro da loja"): a conta nasce com o nome da loja e sem CPF.
 */
export const STEPS_BY_TYPE: Record<AccountType, StepKey[]> = {
  revendedor: ["name", "cpf", "email", "verify-email", "phone", "password"],
  lojista: ["cnpj", "review", "phone", "password"],
};
