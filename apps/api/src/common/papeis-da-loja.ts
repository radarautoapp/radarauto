/**
 * Os papéis da loja (11/12/2026, pedido do Matheus: "mais uma função de funcionário, a de gestor: ele tem
 * tudo o que o dono da loja tem, menos a parte de configurações").
 *
 * Propósito: um lugar só pra "quem age como o dono", "quem é da loja" e "quem cuida da equipe".
 * Regras importantes:
 *  - Dono da loja (lojista): tudo, inclusive a Loja (nome, telefone, logo, freteiros) e quem é gestor.
 *  - Gestor: o mesmo que o dono nos carros (vê todos, preço de venda, aprova, publica direto), nas
 *    Visualizações e na Equipe (convida e remove funcionários). NÃO mexe na Loja nem em gestores.
 *  - Funcionário: só os carros que ele cadastrou (common/quem-mexe-no-carro.ts).
 *  - Admin: age como o dono nos carros (como antes).
 * Usado em: vehicles.service, catalog.service, quem-mexe-no-carro, employees.service, stores.service e
 *   auth.service (sessão em vários aparelhos).
 */
import { UserRole } from "@prisma/client";

/** Age como o dono nos carros da loja: dono, gestor e admin. */
export function mandaComoDono(role: UserRole): boolean {
  return role === UserRole.lojista || role === UserRole.gestor || role === UserRole.admin;
}

/** É da loja (vende, não compra): dono, gestor e funcionário. */
export function ehDaLoja(role: UserRole): boolean {
  return role === UserRole.lojista || role === UserRole.gestor || role === UserRole.funcionario;
}

/** Cuida da equipe: o dono e o gestor (o gestor só dos funcionários). */
export function cuidaDaEquipe(role: UserRole): boolean {
  return role === UserRole.lojista || role === UserRole.gestor;
}
