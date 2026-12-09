/**
 * DefinirAtivoDto — o admin ativa (true) ou inativa (false) uma conta.
 */
import { IsBoolean } from "class-validator";

export class DefinirAtivoDto {
  @IsBoolean()
  active!: boolean;
}
