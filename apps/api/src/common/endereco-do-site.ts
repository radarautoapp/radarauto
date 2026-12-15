/**
 * enderecoDoSite — o endereço do site (WEB_BASE_URL; desde 15/12/2026, https://flashcar.store/vendas) que entra nos
 * links dos e-mails, sem a barra do fim.
 *
 * Usado pelos convites (loja e equipe). Sem valor padrão: sem a variável o convite falha com aviso — antes o da equipe
 * saía com um link pra localhost, que não abre pra ninguém (15/12/2026).
 */
import { InternalServerErrorException, type Logger } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";

export function enderecoDoSite(config: ConfigService, logger: Logger): string {
  const site = config.get<string>("WEB_BASE_URL")?.trim().replace(/\/+$/, "");
  if (!site) {
    logger.error("WEB_BASE_URL não configurado: não dá pra montar o link do convite.");
    throw new InternalServerErrorException({
      code: "WEB_BASE_URL_MISSING",
      message: "O endereço do site não está configurado na API.",
    });
  }
  return site;
}
