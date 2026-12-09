/**
 * ConvidarLojaDto — o admin manda o convite de lojista pra um e-mail.
 */
import { IsEmail, MaxLength } from "class-validator";

export class ConvidarLojaDto {
  @IsEmail({}, { message: "E-mail inválido" })
  @MaxLength(255)
  email!: string;
}
