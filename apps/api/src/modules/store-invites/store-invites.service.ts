/**
 * StoreInvitesService — convite de lojista.
 *
 * Propósito: loja só entra na Flashcar convidada pelo admin (o cadastro do site é só de revendedor).
 * O admin digita o e-mail em Lojistas; o lojista recebe o link `/convite-loja/<token>`, que abre o
 * formulário de lojista com o e-mail travado; o cadastro (AuthService.registerLojista) usa o convite.
 *
 * Regras:
 *  - Só o admin convida, lista, reenvia e cancela (o controller usa RoleGuard + @Roles(admin)).
 *  - E-mail que já tem conta não recebe convite (EMAIL_IN_USE).
 *  - Um convite aberto por e-mail: convidar de novo (ou "Reenviar") cancela o anterior e manda outro.
 *  - Vale 7 dias e uma vez só. O token vai só no link; no banco fica o sha256 dele.
 *  - Se o e-mail não sai, o convite criado é cancelado e o admin vê o erro (nada de convite fantasma).
 *  - `usar` marca o convite como usado dentro da transação que cria a loja (só um cadastro por convite).
 * Sem valor padrão: sem WEB_BASE_URL não dá pra montar o link e o convite falha com aviso.
 */
import {
  ConflictException,
  GoneException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Prisma, StoreInvite } from "@prisma/client";
import { createHash, randomBytes } from "crypto";

import { PrismaService } from "../../prisma/prisma.service";
import { EMAIL_SERVICE, IEmailService } from "../email/email.interface";
import { emailConviteLoja } from "./email-convite-loja";

export const CONVITE_LOJA_DIAS = 7;
const TOKEN_BYTES = 32;

/** O que o admin vê de cada convite aberto. */
export interface ConviteLojaResumo {
  id: string;
  email: string;
  createdAt: Date;
  expiresAt: Date;
  /** Passou da validade: só dá pra reenviar ou cancelar. */
  vencido: boolean;
}

/** O que a página do link recebe (sem nada do admin). */
export interface ConviteLojaPublico {
  email: string;
  expiresAt: Date;
  /**
   * O e-mail já tem conta de dono ou gestor (11/12/2026, várias unidades): a página pede pra entrar e só
   * manda o CNPJ da unidade nova (POST /auth/register/nova-unidade), sem criar outra conta.
   */
  contaExistente: boolean;
}

/** Quem já tem conta e pode ganhar uma unidade nova: o dono e o gestor (11/12/2026). */
function podeTerOutraUnidade(u: {
  role: string;
  deletedAt: Date | null;
  passwordHash: string | null;
}): boolean {
  return !u.deletedAt && !!u.passwordHash && (u.role === "lojista" || u.role === "gestor");
}

export function hashDoToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

@Injectable()
export class StoreInvitesService {
  private readonly logger = new Logger(StoreInvitesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject(EMAIL_SERVICE) private readonly email: IEmailService,
  ) {}

  // ─── Admin ──────────────────────────────────────────────────────────

  async convidar(emailBruto: string, adminId: string): Promise<ConviteLojaResumo> {
    const email = emailBruto.trim().toLowerCase();
    const site = this.siteObrigatorio();

    const jaTemConta = await this.prisma.user.findUnique({ where: { email } });
    // dono ou gestor que já tem conta pode ganhar outra unidade (11/12/2026); os outros não
    if (jaTemConta && !podeTerOutraUnidade(jaTemConta)) {
      throw new ConflictException({
        code: "EMAIL_IN_USE",
        message: "Esse e-mail já tem conta na Flashcar.",
      });
    }

    const agora = new Date();
    await this.prisma.storeInvite.updateMany({
      where: { email, usedAt: null, canceledAt: null },
      data: { canceledAt: agora },
    });

    const token = randomBytes(TOKEN_BYTES).toString("base64url");
    const convite = await this.prisma.storeInvite.create({
      data: {
        email,
        tokenHash: hashDoToken(token),
        invitedById: adminId,
        expiresAt: new Date(agora.getTime() + CONVITE_LOJA_DIAS * 24 * 60 * 60 * 1000),
      },
    });

    const conteudo = emailConviteLoja({
      link: `${site}/convite-loja/${token}`,
      email,
      diasValidade: CONVITE_LOJA_DIAS,
      site,
      contaExistente: !!jaTemConta,
    });
    try {
      await this.email.send({ to: email, ...conteudo, from: this.remetente() });
    } catch (err) {
      await this.prisma.storeInvite.update({
        where: { id: convite.id },
        data: { canceledAt: new Date() },
      });
      this.logger.error(`Convite de lojista não saiu (convite ${convite.id}): ${String(err)}`);
      throw new ServiceUnavailableException({
        code: "EMAIL_SEND_FAILED",
        message: "Não deu pra mandar o e-mail agora. Tente de novo em instantes.",
      });
    }

    return this.resumo(convite);
  }

  async listarAbertos(): Promise<ConviteLojaResumo[]> {
    const convites = await this.prisma.storeInvite.findMany({
      where: { usedAt: null, canceledAt: null },
      orderBy: { createdAt: "desc" },
    });
    return convites.map((c) => this.resumo(c));
  }

  async reenviar(id: string, adminId: string): Promise<ConviteLojaResumo> {
    const convite = await this.abertoPorId(id);
    return this.convidar(convite.email, adminId);
  }

  async cancelar(id: string): Promise<void> {
    const convite = await this.abertoPorId(id);
    await this.prisma.storeInvite.update({
      where: { id: convite.id },
      data: { canceledAt: new Date() },
    });
  }

  // ─── Lojista (link) ─────────────────────────────────────────────────

  /** Página do link: confere o convite e devolve o e-mail, a validade e se a conta já existe. */
  async verPorToken(token: string): Promise<ConviteLojaPublico> {
    const convite = await this.validoPorToken(token, this.prisma);
    const conta = await this.prisma.user.findUnique({
      where: { email: convite.email.toLowerCase() },
      select: { role: true, deletedAt: true, passwordHash: true },
    });
    return {
      email: convite.email,
      expiresAt: convite.expiresAt,
      contaExistente: !!conta && podeTerOutraUnidade(conta),
    };
  }

  /** Confere o convite (mesmas regras da página do link) — usado antes de criar a loja. */
  async conferir(token: string): Promise<StoreInvite> {
    return this.validoPorToken(token, this.prisma);
  }

  /**
   * Marca o convite como usado dentro da transação do cadastro. Se outro cadastro usou o mesmo
   * convite um instante antes, nada muda e o cadastro para aqui (a transação desfaz a loja).
   */
  async usar(id: string, tx: Prisma.TransactionClient): Promise<void> {
    const res = await tx.storeInvite.updateMany({
      where: { id, usedAt: null, canceledAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (res.count !== 1) {
      throw new GoneException({
        code: "STORE_INVITE_USED",
        message: "Esse convite já foi usado.",
      });
    }
  }

  // ─── Internos ───────────────────────────────────────────────────────

  private async validoPorToken(
    token: string,
    db: Pick<PrismaService, "storeInvite">,
  ): Promise<StoreInvite> {
    const convite = await db.storeInvite.findUnique({ where: { tokenHash: hashDoToken(token) } });
    if (!convite || convite.canceledAt) {
      throw new NotFoundException({
        code: "STORE_INVITE_NOT_FOUND",
        message: "Convite inválido.",
      });
    }
    if (convite.usedAt) {
      throw new GoneException({
        code: "STORE_INVITE_USED",
        message: "Esse convite já foi usado.",
      });
    }
    if (convite.expiresAt.getTime() <= Date.now()) {
      throw new GoneException({
        code: "STORE_INVITE_EXPIRED",
        message: "Esse convite venceu.",
      });
    }
    return convite;
  }

  private async abertoPorId(id: string): Promise<StoreInvite> {
    const convite = await this.prisma.storeInvite.findUnique({ where: { id } });
    if (!convite || convite.canceledAt || convite.usedAt) {
      throw new NotFoundException({
        code: "STORE_INVITE_NOT_FOUND",
        message: "Esse convite não está mais aberto.",
      });
    }
    return convite;
  }

  private resumo(c: StoreInvite): ConviteLojaResumo {
    return {
      id: c.id,
      email: c.email,
      createdAt: c.createdAt,
      expiresAt: c.expiresAt,
      vencido: c.expiresAt.getTime() <= Date.now(),
    };
  }

  private siteObrigatorio(): string {
    const site = this.config.get<string>("WEB_BASE_URL")?.trim().replace(/\/+$/, "");
    if (!site) {
      this.logger.error("WEB_BASE_URL não configurado: não dá pra montar o link do convite.");
      throw new InternalServerErrorException({
        code: "WEB_BASE_URL_MISSING",
        message: "O endereço do site não está configurado na API.",
      });
    }
    return site;
  }

  /** Mesmo endereço do EMAIL_FROM, com o nome Flashcar (sem EMAIL_FROM, fica o padrão do provedor). */
  private remetente(): string | undefined {
    const from = this.config.get<string>("EMAIL_FROM");
    const endereco = from?.match(/<([^>]+)>/)?.[1] ?? from?.trim();
    return endereco ? `Flashcar <${endereco}>` : undefined;
  }
}
