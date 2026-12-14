/**
 * DTOs do "Esqueceu a senha?" (14/12/2026): pedir o código, conferir o código e criar a senha nova.
 */
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class PedirCodigoDaSenhaDto {
  @IsEmail()
  @MaxLength(255)
  email!: string;
}

export class ConferirCodigoDaSenhaDto {
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @Matches(/^\d{6}$/, { message: "O código deve ter 6 dígitos." })
  code!: string;
}

export class CriarSenhaNovaDto {
  @IsString()
  @MaxLength(2000)
  resetToken!: string;

  @IsString()
  @MinLength(8, { message: "A senha deve ter no mínimo 8 caracteres" })
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  deviceLabel?: string;
}
