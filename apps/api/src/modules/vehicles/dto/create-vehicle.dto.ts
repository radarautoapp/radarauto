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

export class CreateVehicleDto {
  @IsString()
  @MinLength(1)
  brand!: string;

  @IsString()
  @MinLength(1)
  model!: string;

  @IsString()
  version!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1900)
  year!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1900)
  yearModel!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  km!: number;

  @IsString()
  fuel!: string;

  @IsString()
  transm!: string;

  @IsString()
  color!: string;

  @IsString()
  colorHex!: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9]$/, { message: "O final da placa deve ser um único dígito (0-9)." })
  plate?: string;

  /** Opcional desde 10/12/2026: sem ela, a API põe a do nome do modelo da FIPE (categoriaPeloModelo) ou deixa vazia. */
  @IsOptional()
  @IsString()
  category?: string;

  /** Preço de venda em CENTAVOS: o que o comprador vê. Só o dono da loja (lojista/admin) manda; o do funcionário é ignorado. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  price?: number;

  /** Preço do cliente em CENTAVOS: o que o dono do carro pede (obrigatório pra loja; o comprador nunca vê). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clientPrice?: number;

  /** FIPE em CENTAVOS */
  @Type(() => Number)
  @IsInt()
  @Min(0)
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
  @IsString({ each: true })
  optionals?: string[];

  @IsOptional()
  @IsString()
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
