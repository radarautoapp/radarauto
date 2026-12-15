import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

/** Os papéis de quem trabalha na loja (11/12/2026): o funcionário e o gestor. */
export const PAPEIS_DA_EQUIPE = ["funcionario", "gestor"] as const;
export type PapelDaEquipe = (typeof PAPEIS_DA_EQUIPE)[number];

export class InviteEmployeeDto {
  @IsEmail({}, { message: "E-mail inválido" })
  @MaxLength(255)
  email!: string;

  /** Funcionário (padrão) ou gestor — gestor só o dono da loja convida (11/12/2026). */
  @IsOptional()
  @IsIn(PAPEIS_DA_EQUIPE, { message: "Papel inválido." })
  role?: PapelDaEquipe;
}

/** Trocar o papel de quem já está na equipe (só o dono da loja, 11/12/2026). */
export class ChangeEmployeeRoleDto {
  @IsIn(PAPEIS_DA_EQUIPE, { message: "Papel inválido." })
  role!: PapelDaEquipe;
}

export class AcceptInviteDto {
  @IsString()
  @MinLength(2, { message: "Nome muito curto" })
  @MaxLength(80)
  name!: string;

  @IsString()
  @MinLength(8, { message: "Senha deve ter pelo menos 8 caracteres" })
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;
}
