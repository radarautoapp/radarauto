/**
 * CnpjLookup types
 *
 * Contrato unificado da consulta de CNPJ.
 * Independente da fonte (BrasilAPI, ReceitaWS, Serpro).
 * Backend normaliza qualquer provider pra esse formato.
 * Sem os sócios (QSA) desde 14/12/2026: o cadastro de loja não mostra dado pessoal do dono, então a
 * API nem lê nem manda.
 */

export type CnpjStatus = "ATIVA" | "BAIXADA" | "SUSPENSA" | "INAPTA" | "NULA" | "DESCONHECIDA";

export interface CnpjLookupResponse {
  cnpj: string;
  legalName: string;
  tradeName: string | null;
  status: CnpjStatus;
  statusReason: string | null;
  openedAt: string | null;
  phone: string | null;
  email: string | null;
  city: string;
  state: string;
  zip: string | null;
  street: string | null;
  number: string | null;
  neighborhood: string | null;
  mainActivityCode: string | null;
  mainActivityName: string | null;
  secondaryActivityCodes: string[];
  source: "brasilapi" | "receitaws" | "cache";
  fetchedAt: string;
}
