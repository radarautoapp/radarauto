/**
 * UpdateVehicleDto
 *
 * Edição de veículo (multipart: este JSON + arquivos de foto novos).
 * Mesmos campos do create, mais `photoOrder`: a ordem final das fotos, onde
 * cada item é uma URL existente (manter) ou "new:N" (arquivo novo na posição N
 * do array de uploads). Permite manter, remover, adicionar e reordenar fotos.
 */
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

import { PRECO_MAXIMO } from "./preco-maximo";

export class UpdateVehicleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  brand!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  model!: string;

  @IsString()
  @MaxLength(160)
  version!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1900)
  @Max(2100)
  year!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1900)
  @Max(2100)
  yearModel!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2000000, { message: "Confira a quilometragem." })
  km!: number;

  @IsString()
  @MaxLength(40)
  fuel!: string;

  @IsString()
  @MaxLength(40)
  transm!: string;

  @IsString()
  @MaxLength(40)
  color!: string;

  @IsString()
  @MaxLength(40)
  colorHex!: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9]$/, { message: "O final da placa deve ser um único dígito (0-9)." })
  plate?: string;

  /** Opcional desde 10/12/2026: sem ela, a API põe a do nome do modelo da FIPE (categoriaPeloModelo) ou deixa vazia. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;

  /** Preço de venda em CENTAVOS: o que o comprador vê. Só o dono da loja (lojista/admin) manda; o do funcionário é ignorado. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PRECO_MAXIMO, { message: "Confira o preço de venda." })
  price?: number;

  /** Preço do cliente em CENTAVOS: o que o dono do carro pede (obrigatório pra loja; o comprador nunca vê). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PRECO_MAXIMO, { message: "Confira o preço do cliente." })
  clientPrice?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(PRECO_MAXIMO)
  fipe!: number;

  /** Ignorados desde 10/12/2026: o local do carro é o da loja (a API copia do cadastro da loja). */
  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  optionals?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  obs?: string;

  /** Avaliação (10/12/2026): os gastos do carro, texto livre; aparece na página do carro (o comprador vê). */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  expensesNote?: string;

  @Type(() => Boolean)
  @IsOptional()
  @IsBoolean()
  delivery?: boolean;

  /** Ficha (12/12/2026): único dono. */
  @Type(() => Boolean)
  @IsOptional()
  @IsBoolean()
  singleOwner?: boolean;

  /** Ficha (12/12/2026): "Revisado na concessionária até", em km. Vazio (null) = não informado. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2000000)
  dealerServiceKm?: number | null;

  /** Ordem final das fotos: URL existente (manter) ou "new:N" (arquivo novo). */
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  photoOrder!: string[];
}
