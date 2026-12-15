/**
 * tirarDaUnidade — o que acontece com a conta de quem sai de uma unidade.
 *
 * Contexto: a Equipe tira uma pessoa (EmployeesService.remove) e o admin exclui a loja inteira
 *   (LojasAdminService.excluir). É uma regra só: estava dentro do remove e saiu de lá em 15/12/2026.
 * Regras importantes:
 *  - Quem está em outra unidade sai só desta. A unidade "de casa" passa pra outra que a pessoa ACEITOU; convite
 *    pendente não conta (dava acesso à outra loja sem ela aceitar). Sem nenhuma, fica sem unidade até aceitar um.
 *  - Convite ainda não aceito, pra quem já tem conta (comprador ou gente de outra unidade): sai o convite, nunca a
 *    conta (auditoria de 15/12/2026).
 *  - Era a última unidade: a conta se encerra (soft delete), com o e-mail e o CPF liberados — a pessoa pode voltar a
 *    se cadastrar (14/12/2026).
 *  - Nos três casos as sessões que estavam nesta unidade caem e os convites dela fecham.
 * Use dentro de uma transação.
 */
import { Prisma, StoreMember, StoreMemberStatus, User, UserStatus } from "@prisma/client";

/** A pessoa já tem conta de verdade (criou a senha e está ativa). */
export function temConta(user: Pick<User, "status" | "passwordHash">): boolean {
  return user.status === UserStatus.ACTIVE && !!user.passwordHash;
}

export async function tirarDaUnidade(
  tx: Prisma.TransactionClient,
  { user, vinculo }: { user: User; vinculo: StoreMember },
  agora: Date,
): Promise<{ contaEncerrada: boolean }> {
  const { storeId } = vinculo;
  const outras = await tx.storeMember.findMany({
    where: { userId: user.id, deletedAt: null, id: { not: vinculo.id } },
    orderBy: { createdAt: "asc" },
  });
  const eraSoConvite = vinculo.status === StoreMemberStatus.PENDING && temConta(user);

  await tx.storeMember.update({ where: { id: vinculo.id }, data: { deletedAt: agora } });

  if (outras.length > 0 || eraSoConvite) {
    const eraACasa = user.storeId === storeId;
    await tx.session.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
        OR: [{ storeId }, ...(eraACasa ? [{ storeId: null }] : [])],
      },
      data: { revokedAt: agora },
    });
    await tx.employeeInvite.updateMany({
      where: { userId: user.id, usedAt: null, storeId },
      data: { usedAt: agora },
    });
    if (eraACasa) {
      const casa = outras.find((o) => o.status === StoreMemberStatus.ACTIVE) ?? null;
      await tx.user.update({
        where: { id: user.id },
        data: casa ? { storeId: casa.storeId, role: casa.role } : { storeId: null },
      });
    }
    return { contaEncerrada: false };
  }

  await tx.user.update({
    where: { id: user.id },
    data: {
      deletedAt: agora,
      email: `${user.email}+deleted-${agora.getTime()}@radar.archive`,
      cpf: null,
    },
  });
  await tx.session.updateMany({
    where: { userId: user.id, revokedAt: null },
    data: { revokedAt: agora },
  });
  await tx.employeeInvite.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: agora },
  });
  return { contaEncerrada: true };
}
