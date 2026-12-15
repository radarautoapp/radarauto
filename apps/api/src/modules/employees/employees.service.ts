/**
 * EmployeesService
 *
 * A equipe de cada unidade (o dono ou o gestor convida, a pessoa aceita).
 *
 * Regras:
 *  - O dono (lojista) e o gestor cuidam da equipe da unidade aberta no aparelho (actor.storeId). O gestor
 *    convida, reenvia e remove NEGOCIADORES (papel "funcionario"); convidar gestor, trocar o papel e mexer em
 *    gestor é só do dono (11/12/2026).
 *  - Quem está em cada unidade é o vínculo (StoreMember, 11/12/2026): o dono, o gestor e — desde 14/12/2026
 *    ("negociador tem que também") — o negociador podem estar em mais de uma. A lista traz os vínculos da
 *    unidade menos o de quem pede (pro gestor, o dono aparece), com o papel de cada um.
 *  - Convite pra e-mail novo: cria a pessoa (PENDING_ACTIVATION) + vínculo PENDING + EmployeeInvite (7 dias,
 *    com a unidade); ela cria a senha no link e tudo vira ACTIVE.
 *  - Convite pra quem já tem conta (dono, gestor ou negociador noutra unidade, ou comprador), como
 *    negociador ou gestor:
 *    vínculo PENDING + EmployeeInvite com a unidade; ela entra com a conta dela e aceita
 *    (POST /employees/invite/:token/aceitar) — o aparelho já abre na unidade nova.
 *  - Reenvio invalida os convites abertos da mesma pessoa nesta unidade e cria outro.
 *  - Remoção: tira o vínculo. Se era a última unidade da pessoa, desativa a conta como antes (soft delete,
 *    libera o e-mail, revoga as sessões); se ela tem outras, só sai desta (as sessões abertas nesta unidade
 *    caem e a unidade "de casa" passa pra outra que ela aceitou). Cancelar um convite que quem já tem conta
 *    ainda não aceitou tira só o convite, nunca a conta (15/12/2026).
 */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  EmployeeInvite,
  StoreMember,
  StoreMemberStatus,
  User,
  UserRole,
  UserStatus,
} from "@prisma/client";
import * as argon2 from "argon2";
import { randomBytes } from "crypto";

import {
  botao,
  linkPraCopiar,
  molduraFlashcar,
  nota,
  paragrafo,
  podeIgnorar,
} from "../../common/email/moldura-flashcar";
import { enderecoDoSite } from "../../common/endereco-do-site";
import { escaparHtml } from "../../common/escapar-html";
import { PrismaService } from "../../prisma/prisma.service";
import { cuidaDaEquipe } from "../../common/papeis-da-loja";
import { SafeUser } from "../auth/auth.service";
import { EMAIL_SERVICE, IEmailService } from "../email/email.interface";

const INVITE_EXPIRATION_DAYS = 7;
const INVITE_TOKEN_BYTES = 32;
const PASSWORD_MIN_LENGTH = 8;

export interface InvitedEmployee {
  id: string;
  email: string;
  name: string;
  /** ACTIVE = está na equipe; PENDING_ACTIVATION = convite ainda não aceito. */
  status: UserStatus;
  /** Papel nesta unidade (11/12/2026): o dono (só aparece pro gestor), o gestor ou o negociador. */
  role: UserRole;
  createdAt: Date;
  invite?: {
    expiresAt: Date;
    usedAt: Date | null;
  };
}

/** O que a página do convite recebe. */
export interface ConviteDaEquipe {
  email: string;
  storeName: string;
  expiresAt: Date;
  /** O papel do convite nesta unidade. */
  papel: UserRole;
  /** A pessoa já tem conta (convite pra outra unidade, 11/12/2026): entra com ela e aceita, sem criar senha. */
  contaExistente: boolean;
  /** A conta é de comprador: ao aceitar, vira da equipe e deixa de comprar (14/12/2026). */
  contaDeComprador: boolean;
}

@Injectable()
export class EmployeesService {
  private readonly logger = new Logger(EmployeesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject(EMAIL_SERVICE) private readonly email: IEmailService,
  ) {}

  // ─── O dono e o gestor ──────────────────────────────────────────────────

  async list(actor: SafeUser): Promise<InvitedEmployee[]> {
    this.assertCuidaDaEquipe(actor);
    const storeId = actor.storeId!;
    const vinculos = await this.prisma.storeMember.findMany({
      where: {
        storeId,
        deletedAt: null,
        userId: { not: actor.id },
        user: { deletedAt: null },
      },
      include: {
        user: {
          include: {
            employeeInvites: {
              // os convites desta unidade (os antigos, sem unidade, são da unidade "de casa")
              where: { usedAt: null, OR: [{ storeId }, { storeId: null }] },
              orderBy: { createdAt: "desc" },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return vinculos.map((v) => this.paraLista(v.user, v, v.user.employeeInvites[0]));
  }

  async invite(
    actor: SafeUser,
    email: string,
    papel: "funcionario" | "gestor" = "funcionario",
  ): Promise<InvitedEmployee> {
    this.assertCuidaDaEquipe(actor);
    // gestor só o dono convida (11/12/2026)
    if (papel === "gestor") this.assertDono(actor);
    enderecoDoSite(this.config, this.logger); // sem o endereço do site o convite falha antes de gravar nada
    const normalized = email.trim().toLowerCase();
    const storeId = actor.storeId!;
    const role = papel === "gestor" ? UserRole.gestor : UserRole.funcionario;

    const existing = await this.prisma.user.findUnique({ where: { email: normalized } });
    if (existing && !existing.deletedAt) {
      return this.convidarQuemJaTemConta(actor, existing, role);
    }

    // e-mail novo: cria a pessoa + o vínculo pendente + o convite, numa transação
    const token = generateToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRATION_DAYS);

    const { user, invite, vinculo } = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          email: normalized,
          name: normalized.split("@")[0]!, // placeholder, a pessoa define no aceite
          role,
          status: UserStatus.PENDING_ACTIVATION,
          storeId,
          invitedById: actor.id,
        },
      });
      const v = await tx.storeMember.create({
        data: {
          userId: u.id,
          storeId,
          role,
          status: StoreMemberStatus.PENDING,
          invitedById: actor.id,
        },
      });
      const inv = await tx.employeeInvite.create({
        data: { token, userId: u.id, storeId, expiresAt },
      });
      return { user: u, invite: inv, vinculo: v };
    });

    await this.sendInviteEmail(user, invite, actor, { role, contaExistente: false });
    this.logger.log({ msg: "employee.invited", employeeId: user.id, invitedBy: actor.id });
    return this.paraLista(user, vinculo, invite);
  }

  async resendInvite(actor: SafeUser, employeeId: string): Promise<InvitedEmployee> {
    this.assertCuidaDaEquipe(actor);
    const { vinculo, user } = await this.daEquipe(actor, employeeId);
    const storeId = actor.storeId!;
    if (vinculo.status === StoreMemberStatus.ACTIVE && user.status === UserStatus.ACTIVE) {
      throw new BadRequestException({
        code: "EMPLOYEE_ALREADY_ACTIVE",
        message: "Essa pessoa já aceitou o convite.",
      });
    }
    enderecoDoSite(this.config, this.logger); // antes de invalidar o convite que a pessoa já tem

    // invalida os convites abertos desta pessoa nesta unidade (mantém histórico marcando usedAt)
    await this.prisma.employeeInvite.updateMany({
      where: { userId: user.id, usedAt: null, OR: [{ storeId }, { storeId: null }] },
      data: { usedAt: new Date() },
    });

    const token = generateToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRATION_DAYS);
    const invite = await this.prisma.employeeInvite.create({
      data: { token, userId: user.id, storeId, expiresAt },
    });

    await this.sendInviteEmail(user, invite, actor, {
      role: vinculo.role,
      contaExistente: this.temConta(user),
      contaDeComprador: this.ehComprador(user),
    });
    this.logger.log({ msg: "employee.invite.resent", employeeId: user.id, invitedBy: actor.id });
    return this.paraLista(user, vinculo, invite);
  }

  /** Troca o papel (negociador ⇄ gestor) de quem está nesta unidade — só o dono (11/12/2026). */
  async changeRole(
    actor: SafeUser,
    employeeId: string,
    papel: "funcionario" | "gestor",
  ): Promise<InvitedEmployee> {
    this.assertDono(actor);
    const { vinculo, user } = await this.daEquipe(actor, employeeId);
    const storeId = actor.storeId!;
    const role = papel === "gestor" ? UserRole.gestor : UserRole.funcionario;
    if (vinculo.role === role) return this.paraLista(user, vinculo);

    // o negociador também pode estar em mais de uma unidade (14/12/2026): virar negociador aqui não mexe nas outras

    const atualizado = await this.prisma.$transaction(async (tx) => {
      const v = await tx.storeMember.update({ where: { id: vinculo.id }, data: { role } });
      // se esta é a unidade "de casa", o papel guardado na pessoa acompanha
      if (user.storeId === storeId)
        await tx.user.update({ where: { id: user.id }, data: { role } });
      return v;
    });
    this.logger.log({ msg: "employee.role_changed", employeeId, role, by: actor.id });
    return this.paraLista(user, atualizado);
  }

  async remove(actor: SafeUser, employeeId: string): Promise<void> {
    this.assertCuidaDaEquipe(actor);
    const { vinculo, user } = await this.daEquipe(actor, employeeId);
    const storeId = actor.storeId!;
    const agora = new Date();

    const outras = await this.prisma.storeMember.findMany({
      where: { userId: user.id, deletedAt: null, id: { not: vinculo.id } },
      orderBy: { createdAt: "asc" },
    });
    // Um convite que a pessoa ainda não aceitou, pra quem já tem conta (comprador ou gente de outra unidade):
    // cancelar tira o convite, nunca a conta. Antes o comprador, que não tem outra unidade, caía na "última
    // unidade" e perdia a conta (auditoria de 15/12/2026).
    const eraSoConvite = vinculo.status === StoreMemberStatus.PENDING && this.temConta(user);

    if (outras.length > 0 || eraSoConvite) {
      // sai só desta. A unidade "de casa" passa pra outra que a pessoa aceitou; convite pendente não conta
      // (dava acesso à outra loja sem ela aceitar). Sem nenhuma, fica sem unidade até aceitar um convite.
      const casa = outras.find((o) => o.status === StoreMemberStatus.ACTIVE) ?? null;
      await this.prisma.$transaction(async (tx) => {
        await tx.storeMember.update({ where: { id: vinculo.id }, data: { deletedAt: agora } });
        await tx.session.updateMany({
          where: {
            userId: user.id,
            revokedAt: null,
            OR: [{ storeId }, ...(user.storeId === storeId ? [{ storeId: null }] : [])],
          },
          data: { revokedAt: agora },
        });
        await tx.employeeInvite.updateMany({
          where: { userId: user.id, usedAt: null, storeId },
          data: { usedAt: agora },
        });
        if (user.storeId === storeId) {
          await tx.user.update({
            where: { id: user.id },
            data: casa ? { storeId: casa.storeId, role: casa.role } : { storeId: null },
          });
        }
      });
      this.logger.log({ msg: "employee.removed_from_unit", employeeId, storeId, by: actor.id });
      return;
    }

    // era a última unidade: desativa a conta como antes (soft delete + libera o e-mail + revoga sessões).
    // Libera também o CPF (14/12/2026): o comprador que virou negociador, se sair da equipe, pode voltar a
    // se cadastrar como comprador (o CPF é único e a conta apagada o prendia).
    const archivedEmail = `${user.email}+deleted-${Date.now()}@radar.archive`;
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { deletedAt: agora, email: archivedEmail, cpf: null },
      }),
      this.prisma.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: agora },
      }),
      this.prisma.employeeInvite.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: agora },
      }),
      this.prisma.storeMember.update({ where: { id: vinculo.id }, data: { deletedAt: agora } }),
    ]);
    this.logger.log({ msg: "employee.removed", employeeId, removedBy: actor.id });
  }

  // ─── O convite (link do e-mail) ─────────────────────────────────────────

  async getInviteByToken(token: string): Promise<ConviteDaEquipe> {
    const invite = await this.findValidInvite(token);
    const storeId = this.unidadeDoConvite(invite);
    const [store, vinculo] = await Promise.all([
      this.prisma.store.findUnique({ where: { id: storeId }, select: { name: true } }),
      this.prisma.storeMember.findUnique({
        where: { userId_storeId: { userId: invite.userId, storeId } },
        select: { role: true },
      }),
    ]);
    return {
      email: invite.user.email,
      storeName: store?.name ?? "uma loja",
      expiresAt: invite.expiresAt,
      papel: vinculo?.role ?? invite.user.role,
      contaExistente: this.temConta(invite.user),
      contaDeComprador: this.ehComprador(invite.user),
    };
  }

  /** E-mail novo: cria a senha no link e entra na equipe. */
  async acceptInvite(
    token: string,
    payload: { name: string; password: string; phone?: string },
  ): Promise<{ userId: string }> {
    const invite = await this.findValidInvite(token);
    if (this.temConta(invite.user)) {
      throw new BadRequestException({
        code: "INVITE_NEEDS_LOGIN",
        message: "Você já tem conta: entre com ela pra aceitar o convite.",
      });
    }

    const name = payload.name.trim();
    if (name.length < 2) {
      throw new BadRequestException({
        code: "INVALID_NAME",
        message: "Nome inválido.",
      });
    }
    if (payload.password.length < PASSWORD_MIN_LENGTH) {
      throw new BadRequestException({
        code: "INVALID_PASSWORD",
        message: `Senha deve ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
      });
    }

    const passwordHash = await argon2.hash(payload.password);
    const storeId = this.unidadeDoConvite(invite);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: invite.userId },
        data: {
          name,
          passwordHash,
          phone: payload.phone ? payload.phone.replace(/\D/g, "") : null,
          status: UserStatus.ACTIVE,
        },
      }),
      this.prisma.employeeInvite.update({
        where: { id: invite.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.storeMember.updateMany({
        where: { userId: invite.userId, storeId, deletedAt: null },
        data: { status: StoreMemberStatus.ACTIVE },
      }),
    ]);

    this.logger.log({ msg: "employee.invite.accepted", employeeId: invite.userId });
    return { userId: invite.userId };
  }

  /**
   * Quem já tem conta aceita o convite pra outra unidade, logado com a conta do convite (11/12/2026). O
   * aparelho já abre na unidade nova (e ela vira a "de casa").
   */
  async acceptWithAccount(
    actor: SafeUser,
    sessionId: string,
    token: string,
  ): Promise<{ storeId: string }> {
    const invite = await this.findValidInvite(token);
    if (invite.userId !== actor.id) {
      throw new ForbiddenException({
        code: "INVITE_OTHER_ACCOUNT",
        message: "Esse convite é de outra conta. Entre com o e-mail convidado.",
      });
    }
    const storeId = this.unidadeDoConvite(invite);
    const vinculo = await this.prisma.storeMember.findUnique({
      where: { userId_storeId: { userId: actor.id, storeId } },
    });
    if (!vinculo || vinculo.deletedAt) {
      throw new NotFoundException({
        code: "INVITE_NOT_FOUND",
        message: "Convite inválido.",
      });
    }

    await this.prisma.$transaction([
      this.prisma.storeMember.update({
        where: { id: vinculo.id },
        data: { status: StoreMemberStatus.ACTIVE },
      }),
      this.prisma.employeeInvite.update({
        where: { id: invite.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.session.update({ where: { id: sessionId }, data: { storeId } }),
      this.prisma.user.update({
        where: { id: actor.id },
        data: { storeId, role: vinculo.role },
      }),
    ]);

    this.logger.log({
      msg: "employee.invite.accepted_with_account",
      employeeId: actor.id,
      storeId,
      // comprador que virou da equipe (14/12/2026)
      eraComprador: actor.role === UserRole.revendedor,
    });
    return { storeId };
  }

  // ─── Privados ──────────────────────────────────────────────────────────

  /**
   * Convite pra quem já tem conta (11/12/2026): quem já é dono, gestor ou negociador noutra unidade entra
   * como negociador ou gestor — o negociador em mais de uma unidade é de 14/12/2026 ("negociador tem que
   * também"); admin não entra em loja.
   * Comprador (14/12/2026, decisão do Matheus: "o comprador vira negociador… ele não pode ser os 2"): pode
   * ser convidado como negociador ou gestor; ao aceitar (logado, acceptWithAccount) a conta vira da equipe
   * e deixa de comprar. O e-mail e a página do convite avisam isso antes.
   */
  private async convidarQuemJaTemConta(
    actor: SafeUser,
    pessoa: User,
    role: UserRole,
  ): Promise<InvitedEmployee> {
    const storeId = actor.storeId!;
    const jaNaUnidade = await this.prisma.storeMember.findUnique({
      where: { userId_storeId: { userId: pessoa.id, storeId } },
    });
    if (jaNaUnidade && !jaNaUnidade.deletedAt) {
      throw new ConflictException({
        code: "ALREADY_IN_TEAM",
        message: "Essa pessoa já está na equipe desta unidade.",
      });
    }
    const comprador = this.ehComprador(pessoa);
    // dono, gestor ou negociador de outra unidade entra como negociador ou gestor (o negociador em mais de
    // uma unidade é de 14/12/2026); admin e conta sem senha, não
    const daEquipe =
      this.temConta(pessoa) &&
      (pessoa.role === UserRole.lojista ||
        pessoa.role === UserRole.gestor ||
        pessoa.role === UserRole.funcionario);
    if (!comprador && !daEquipe) {
      throw new ConflictException({
        code: "EMAIL_ALREADY_EXISTS",
        message: "Esse e-mail já tem uma conta que não pode entrar em outra unidade.",
      });
    }

    const token = generateToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRATION_DAYS);

    const { vinculo, invite } = await this.prisma.$transaction(async (tx) => {
      const v = jaNaUnidade
        ? await tx.storeMember.update({
            where: { id: jaNaUnidade.id },
            data: {
              role,
              status: StoreMemberStatus.PENDING,
              invitedById: actor.id,
              deletedAt: null,
            },
          })
        : await tx.storeMember.create({
            data: {
              userId: pessoa.id,
              storeId,
              role,
              status: StoreMemberStatus.PENDING,
              invitedById: actor.id,
            },
          });
      const inv = await tx.employeeInvite.create({
        data: { token, userId: pessoa.id, storeId, expiresAt },
      });
      return { vinculo: v, invite: inv };
    });

    await this.sendInviteEmail(pessoa, invite, actor, {
      role,
      contaExistente: true,
      contaDeComprador: comprador,
    });
    this.logger.log({
      msg: "employee.invited_existing_account",
      employeeId: pessoa.id,
      storeId,
      invitedBy: actor.id,
    });
    return this.paraLista(pessoa, vinculo, invite);
  }

  /** Como a pessoa aparece na lista da Equipe desta unidade. */
  private paraLista(
    user: User,
    vinculo: StoreMember,
    invite?: EmployeeInvite | null,
  ): InvitedEmployee {
    const naEquipe =
      vinculo.status === StoreMemberStatus.ACTIVE && user.status === UserStatus.ACTIVE;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      status: naEquipe ? UserStatus.ACTIVE : UserStatus.PENDING_ACTIVATION,
      role: vinculo.role,
      createdAt: vinculo.createdAt,
      invite: invite ? { expiresAt: invite.expiresAt, usedAt: invite.usedAt } : undefined,
    };
  }

  /** A pessoa já tem conta de verdade (criou a senha e está ativa). */
  private temConta(user: User): boolean {
    return user.status === UserStatus.ACTIVE && !!user.passwordHash;
  }

  /** Conta de comprador (revendedor) pronta: ao aceitar um convite, vira da equipe (14/12/2026). */
  private ehComprador(user: User): boolean {
    return this.temConta(user) && user.role === UserRole.revendedor;
  }

  /** A unidade do convite (os antigos, sem unidade, são da unidade "de casa" da pessoa). */
  private unidadeDoConvite(invite: EmployeeInvite & { user: User }): string {
    const storeId = invite.storeId ?? invite.user.storeId;
    if (!storeId) {
      throw new NotFoundException({
        code: "INVITE_NOT_FOUND",
        message: "Convite inválido.",
      });
    }
    return storeId;
  }

  private async findValidInvite(token: string): Promise<EmployeeInvite & { user: User }> {
    const invite = await this.prisma.employeeInvite.findUnique({
      where: { token },
      include: { user: true },
    });
    if (!invite) {
      throw new NotFoundException({
        code: "INVITE_NOT_FOUND",
        message: "Convite inválido.",
      });
    }
    if (invite.usedAt) {
      throw new BadRequestException({
        code: "INVITE_ALREADY_USED",
        message: "Este convite já foi usado.",
      });
    }
    if (invite.expiresAt < new Date()) {
      throw new BadRequestException({
        code: "INVITE_EXPIRED",
        message: "Este convite expirou. Peça pra loja enviar um novo.",
      });
    }
    if (invite.user.deletedAt) {
      throw new NotFoundException({
        code: "INVITE_NOT_FOUND",
        message: "Convite inválido.",
      });
    }
    return invite;
  }

  /** Cuida da equipe: o dono e o gestor, com unidade aberta (11/12/2026). */
  private assertCuidaDaEquipe(actor: SafeUser): void {
    if (!cuidaDaEquipe(actor.role) || !actor.storeId) {
      throw new ForbiddenException({
        code: "STORE_ACCESS_DENIED",
        message: "Apenas o dono da loja ou o gestor cuida da equipe.",
      });
    }
  }

  /** Gestor (convidar, trocar o papel, reenviar e remover) é só com o dono. */
  private assertDono(actor: SafeUser): void {
    if (actor.role !== UserRole.lojista || !actor.storeId) {
      throw new ForbiddenException({
        code: "ONLY_OWNER_MANAGES_MANAGERS",
        message: "Só o dono da loja mexe com gestores.",
      });
    }
  }

  /**
   * O vínculo (e a pessoa) de alguém da equipe desta unidade — negociador ou gestor, nunca o dono. Se for
   * gestor, só o dono pode mexer.
   */
  private async daEquipe(
    actor: SafeUser,
    employeeId: string,
  ): Promise<{ vinculo: StoreMember; user: User }> {
    const vinculo = await this.prisma.storeMember.findUnique({
      where: { userId_storeId: { userId: employeeId, storeId: actor.storeId! } },
      include: { user: true },
    });
    if (
      !vinculo ||
      vinculo.deletedAt ||
      vinculo.user.deletedAt ||
      (vinculo.role !== UserRole.funcionario && vinculo.role !== UserRole.gestor)
    ) {
      throw new NotFoundException({
        code: "EMPLOYEE_NOT_FOUND",
        message: "Pessoa da equipe não encontrada.",
      });
    }
    if (vinculo.role === UserRole.gestor) this.assertDono(actor);
    const { user, ...soVinculo } = vinculo;
    return { vinculo: soVinculo, user };
  }

  private async sendInviteEmail(
    employee: User,
    invite: EmployeeInvite,
    actor: SafeUser,
    opcoes: { role: UserRole; contaExistente: boolean; contaDeComprador?: boolean },
  ): Promise<void> {
    const site = enderecoDoSite(this.config, this.logger);
    const link = `${site}/convite/${invite.token}`;
    const store = await this.prisma.store.findUnique({
      where: { id: actor.storeId! },
    });
    const storeName = store?.name ?? "uma loja";
    // no HTML, só texto escapado: os dois nomes são digitados por quem usa o sistema
    const lojaNoHtml = escaparHtml(storeName);
    const quemConvidou = escaparHtml(actor.name);

    // na tela o funcionário se chama negociador (11/12/2026)
    const comoPapel = opcoes.role === UserRole.gestor ? " como gestor" : " como negociador";
    const subject = `Você foi convidado pra trabalhar na ${storeName}${comoPapel}`;
    // quem já tem conta só entra e aceita; e-mail novo cria a senha (11/12/2026)
    const oQueFazer = opcoes.contaExistente
      ? "Você já tem conta na Flashcar: abra o link, entre com ela e aceite o convite"
      : "Acesse o link abaixo pra criar sua senha e ativar sua conta";
    // comprador: ao aceitar, a conta vira da equipe e deixa de comprar (14/12/2026)
    const avisoDoComprador = opcoes.contaDeComprador
      ? `Ao aceitar, sua conta de comprador vira conta de ${opcoes.role === UserRole.gestor ? "gestor" : "negociador"} da ${storeName} e deixa de comprar pelo app.`
      : null;
    const text = `Olá!

${actor.name} convidou você pra fazer parte da equipe da ${storeName}${comoPapel} na Flashcar.

${oQueFazer} (válido por ${INVITE_EXPIRATION_DAYS} dias):

${link}
${avisoDoComprador ? `\n${avisoDoComprador}\n` : ""}
Se você não esperava esse convite, pode ignorar este e-mail.

— Equipe Flashcar`;

    const html = molduraFlashcar({
      assunto: escaparHtml(subject),
      titulo: `Você foi convidado pra ${lojaNoHtml}`,
      site,
      miolo: [
        paragrafo(
          `<strong style="color:#121212;">${quemConvidou}</strong> convidou você pra fazer parte da equipe${comoPapel} na Flashcar. ${
            opcoes.contaExistente
              ? "Você já tem conta: toque no botão, entre com ela e aceite."
              : "Toque no botão pra criar sua senha e ativar sua conta."
          }`,
        ),
        avisoDoComprador
          ? `<p style="margin:0 0 28px; padding:14px 16px; border-radius:12px; background-color:#fdf3c0; font-size:14px; line-height:1.55; color:#121212;">${escaparHtml(avisoDoComprador)}</p>`
          : "",
        botao("Aceitar convite", link),
        nota(`O link vale ${INVITE_EXPIRATION_DAYS} dias.`),
      ]
        .filter(Boolean)
        .join("\n              "),
      rodape: `${linkPraCopiar(link)}
              ${podeIgnorar("Não esperava esse convite? Pode ignorar este e-mail.")}`,
    });

    await this.email.send({ to: employee.email, subject, text, html });
  }
}

function generateToken(): string {
  return randomBytes(INVITE_TOKEN_BYTES).toString("base64url");
}
