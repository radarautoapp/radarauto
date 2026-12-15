import { IsEmail, MaxLength } from "class-validator";

export class CheckEmailDto {
  @IsEmail({}, { message: "E-mail inválido" })
  @MaxLength(255)
  email!: string;
}
