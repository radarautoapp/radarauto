/**
 * AdicionarFreteDto — o lojista cadastra um freteiro parceiro da loja (10/12/2026).
 *
 * Regras importantes: nome de 2 a 60 letras; WhatsApp com 10 a 13 dígitos (DDD + número, com ou sem
 *   o 55 — a máscara do site manda com parênteses e traço; o serviço guarda só os dígitos).
 */
import { Transform } from "class-transformer";
import { IsString, Length, Matches } from "class-validator";

export class AdicionarFreteDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @Length(2, 60, { message: "O nome do freteiro precisa ter de 2 a 60 letras." })
  name!: string;

  @IsString()
  @Matches(/^[\d\s()+-]{10,22}$/, { message: "WhatsApp inválido." })
  whatsapp!: string;
}
