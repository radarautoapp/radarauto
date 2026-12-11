/**
 * DTOs das unidades (11/12/2026): trocar a unidade do aparelho e cadastrar uma unidade nova pra quem já é
 * dono ou gestor (convite de loja do admin).
 */
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class TrocarUnidadeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  storeId!: string;
}

export class NovaUnidadeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  inviteToken!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  cnpj!: string;
}
