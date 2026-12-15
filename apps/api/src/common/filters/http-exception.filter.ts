/**
 * HttpExceptionFilter — Regra 28
 *
 * Propósito: padroniza TODA resposta de erro da API no formato:
 *   { code: string, message: string, details?: object }
 *
 * Segurança: NUNCA vaza stack trace pro client (Regra 5).
 * Logging: erros 500 são logados com correlation ID (Regra 31), com a URL sem token nem busca.
 * Também traduz (15/12/2026): pedido grande demais ou JSON quebrado, que o express recusa antes do Nest (viravam
 *   500), e o "já existe" do banco, quando dois pedidos iguais chegam juntos (virava 500 em vez de 409).
 */
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Request, Response } from "express";

import { limparUrlDoLog } from "../logging/log-sem-segredo";

interface ErrorPayload {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { correlationId?: string }>();

    const { status, payload } = this.buildResponse(exception);

    // Log apenas erros internos (5xx) com detalhe
    if (status >= 500) {
      // O pino-http usa res.err na linha "request errored": sem isso ela só dizia "failed with status
      // code 500" e não dava pra saber o que quebrou (o login de 09/12/2026, 15h50).
      response.err = exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error({
        correlationId: request.correlationId,
        path: limparUrlDoLog(request.url),
        method: request.method,
        statusCode: status,
        error: exception instanceof Error ? exception.message : "Unknown",
        stack: exception instanceof Error ? exception.stack : undefined,
      });
    }

    response.status(status).json(payload);
  }

  private buildResponse(exception: unknown): { status: number; payload: ErrorPayload } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();

      // Já vem no formato padrão?
      if (typeof res === "object" && res !== null && "code" in res && "message" in res) {
        return { status, payload: res as ErrorPayload };
      }

      // Fallback: monta payload a partir do que existe
      const message =
        typeof res === "string"
          ? res
          : ((res as { message?: string | string[] }).message ??
            exception.message ??
            "Erro inesperado");

      return {
        status,
        payload: {
          code: this.codeFromStatus(status),
          message: Array.isArray(message) ? message.join("; ") : message,
        },
      };
    }

    const doExpress = this.recusadoPeloExpress(exception);
    if (doExpress) return doExpress;

    if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === "P2002") {
      return { status: HttpStatus.CONFLICT, payload: this.jaExiste(exception) };
    }

    // Erro não-tratado: sempre 500 + mensagem genérica (sem vazar)
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      payload: {
        code: "INTERNAL_ERROR",
        message: "Ocorreu um erro inesperado. Tente novamente em instantes.",
      },
    };
  }

  /** O que o express recusa antes do Nest (corpo grande demais, JSON quebrado): vem com `status` 4xx no erro. */
  private recusadoPeloExpress(
    exception: unknown,
  ): { status: number; payload: ErrorPayload } | null {
    if (!(exception instanceof Error)) return null;
    const status = (exception as { status?: unknown }).status;
    if (typeof status !== "number" || status < 400 || status > 499) return null;
    return {
      status,
      payload: {
        code: this.codeFromStatus(status),
        message:
          status === 413
            ? "O envio é grande demais."
            : "Não entendemos o pedido. Atualize a página e tente de novo.",
      },
    };
  }

  /** Unicidade do banco (dois cadastros iguais ao mesmo tempo): a mesma resposta da checagem de antes. */
  private jaExiste(erro: Prisma.PrismaClientKnownRequestError): ErrorPayload {
    const campo = String(erro.meta?.target ?? "");
    if (campo.includes("email"))
      return { code: "EMAIL_ALREADY_EXISTS", message: "Este e-mail já está cadastrado." };
    if (campo.includes("cpf"))
      return { code: "CPF_ALREADY_EXISTS", message: "Este CPF já está cadastrado." };
    if (campo.includes("cnpj"))
      return { code: "CNPJ_ALREADY_EXISTS", message: "Este CNPJ já está cadastrado." };
    return { code: "CONFLICT", message: "Isso já foi registrado. Atualize a página." };
  }

  private codeFromStatus(status: number): string {
    const map: Record<number, string> = {
      400: "VALIDATION_FAILED",
      401: "UNAUTHORIZED",
      403: "FORBIDDEN",
      404: "NOT_FOUND",
      409: "CONFLICT",
      413: "PAYLOAD_TOO_LARGE",
      422: "UNPROCESSABLE_ENTITY",
      429: "RATE_LIMITED",
      500: "INTERNAL_ERROR",
      503: "SERVICE_UNAVAILABLE",
    };
    return map[status] ?? "UNKNOWN_ERROR";
  }
}
