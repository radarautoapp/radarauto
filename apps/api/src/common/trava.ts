/**
 * travar — um pedido por vez pra mesma coisa (um carro, um interessado, um código de e-mail).
 *
 * Por quê: a API roda em várias cópias na Vercel; trava na memória de uma não vale nas outras. Esta fica no banco
 *   (pg_advisory_xact_lock): quem chega depois espera a transação de quem chegou antes e lê o que ela gravou.
 * Regras importantes: só dentro de uma transação — a trava cai sozinha no fim dela, com ou sem erro. Nada lento aqui
 *   dentro (envio de foto, e-mail, consulta externa): cada cópia da API tem uma ligação só com o banco.
 */
import { Prisma } from "@prisma/client";

export async function travar(tx: Prisma.TransactionClient, nome: string): Promise<void> {
  await tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${nome}))`;
}
