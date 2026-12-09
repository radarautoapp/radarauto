/**
 * RegisterLojistaDto
 *
 * Lojista só se cadastra por convite do admin: o `inviteToken` do link substitui o código do e-mail
 * (o e-mail da conta é o do convite). Também exige CPF e CNPJ válidos e o aceite dos termos e da
 * privacidade; o código do telefone é opcional.
 */
import {
  Equals,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

export class RegisterLojistaDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsString()
  @Matches(/^[\d\s()\-+]+$/, { message: "Telefone inválido" })
  @MinLength(10, { message: "Telefone deve ter pelo menos 10 dígitos" })
  @MaxLength(20)
  phone!: string;

  @IsString()
  @Length(11, 14, { message: "CPF deve ter 11 dígitos" })
  @Matches(/^[\d.\-]+$/, { message: "CPF inválido" })
  cpf!: string;

  @IsString()
  @MinLength(8, { message: "A senha deve ter no mínimo 8 caracteres" })
  @MaxLength(128)
  password!: string;

  @IsString()
  @Length(14, 18, { message: "CNPJ deve ter 14 dígitos" })
  cnpj!: string;

  @IsString()
  @MinLength(20, { message: "Convite inválido" })
  @MaxLength(128)
  inviteToken!: string;

  @IsOptional()
  @IsString()
  @MinLength(20, { message: "Token de verificação de telefone inválido" })
  phoneVerificationToken?: string;

  /** Aceite dos termos de uso e da política de privacidade (o cadastro grava a data em termsAcceptedAt). */
  @Equals(true, { message: "É preciso aceitar os termos de uso e a política de privacidade." })
  acceptTerms!: boolean;
}
