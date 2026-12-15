/**
 * CreateVehicleDto
 *
 * Dados do veículo enviados pelo wizard (multipart: este JSON + arquivos de foto).
 * Os campos numéricos chegam como string no multipart → DTO converte com @Type.
 * Preço e FIPE em CENTAVOS.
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

export class CreateVehicleDto {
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

  /** A cor vira fundo da bolinha na página do carro: só aceita cor mesmo (#rrggbb), nunca um endereço. */
  @Matches(/^(#[0-9a-fA-F]{3,8})?$/, { message: "Cor inválida." })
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

  /** FIPE em CENTAVOS */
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

  /**
   * Fotos já enviadas por POST /vehicles/photos (12/12/2026: até 30, em lotes, pra caber no limite da Vercel),
   * na ordem do anúncio. Só valem as do armazenamento de carros da própria loja.
   */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  photoUrls?: string[];
}
