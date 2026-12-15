/**
 * LoginDto
 *
 * Email + senha. Multi-device permitido (sessões paralelas).
 */
import { Transform } from "class-transformer";
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class LoginDto {
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;

  // nome do navegador: corta em 80 letras em vez de recusar. Dentro do Facebook e do Messenger no iPhone ele passa
  // de 100, e a pessoa não conseguia entrar com a senha certa (15/12/2026)
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.slice(0, 80) : value,
  )
  @IsString()
  @MaxLength(80)
  deviceLabel?: string;
}
