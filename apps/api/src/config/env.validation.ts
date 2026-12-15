/**
 * Env validation — Regra 30
 *
 * Propósito: valida variáveis de ambiente no boot. Falha cedo se faltar/inválido.
 * Usa class-validator pra garantir tipos e presença.
 */
import { plainToInstance } from "class-transformer";
import {
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
  validateSync,
} from "class-validator";

enum Environment {
  Development = "development",
  Staging = "staging",
  Production = "production",
  Test = "test",
}

const emProducao = (env: { NODE_ENV?: string }): boolean => env.NODE_ENV === Environment.Production;

class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV!: Environment;

  @IsNumber()
  @IsOptional()
  API_PORT: number = 3001;

  @IsString()
  DATABASE_URL!: string;

  @IsString()
  @MinLength(32, { message: "JWT_SECRET deve ter no mínimo 32 caracteres" })
  JWT_SECRET!: string;

  @IsString()
  @IsOptional()
  JWT_EXPIRES_IN: string = "7d";

  @IsString()
  @MinLength(1, { message: "CORS_ORIGINS: os endereços do site, separados por vírgula" })
  CORS_ORIGINS!: string;

  // Em produção, sem estas a API "funcionava" errado e calada: link pra localhost, foto no disco que some, código do
  // cadastro que não sai (15/12/2026). No computador ficam livres: sem elas valem os provedores de teste.
  @ValidateIf(emProducao)
  @IsString()
  @MinLength(1)
  WEB_BASE_URL?: string;

  @ValidateIf(emProducao)
  @IsIn(["supabase"], { message: "STORAGE_PROVIDER deve ser supabase em produção" })
  STORAGE_PROVIDER?: string;

  @ValidateIf(emProducao)
  @IsIn(["resend"], { message: "EMAIL_PROVIDER deve ser resend em produção" })
  EMAIL_PROVIDER?: string;
}

export function configSchema(config: Record<string, unknown>): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Env validation failed:\n${errors
        .map((e) => `  - ${e.property}: ${Object.values(e.constraints ?? {}).join(", ")}`)
        .join("\n")}`,
    );
  }
  return validated;
}
