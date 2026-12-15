/**
 * TrocarEmailDoDonoDto — o e-mail novo com que o dono da loja passa a entrar (admin, tela Unidades).
 */
import { IsEmail, MaxLength } from "class-validator";

export class TrocarEmailDoDonoDto {
  @IsEmail({}, { message: "E-mail inválido" })
  @MaxLength(255)
  email!: string;
}
