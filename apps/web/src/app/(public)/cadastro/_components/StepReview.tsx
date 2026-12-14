/**
 * StepReview — revisa dados retornados da Receita Federal antes de prosseguir.
 *
 * Só os dados da empresa (14/12/2026, pedido do Matheus: "no cadastro de loja, não quero que apareçam
 * os dados pessoais do dono"): o sócio (Responsável) saiu, e a API nem manda mais os sócios.
 */

import type { CnpjLookupResponse } from "@radar/types";

import { formatCnpj } from "./masks";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

export interface StepReviewProps {
  data: CnpjLookupResponse;
}

export function StepReview({ data }: StepReviewProps): JSX.Element {
  const address = [data.street, data.number, data.neighborhood].filter(Boolean).join(", ");
  return (
    <>
      <h1 className="wiz-title">Confere os dados da loja</h1>
      <div className="review-card">
        <div className="review-card-head">
          <div className="ic">
            <IconeDuo nome="loja" tamanho={26} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="legal">{data.legalName}</div>
            {data.tradeName && data.tradeName !== data.legalName && (
              <div className="trade">{data.tradeName}</div>
            )}
          </div>
        </div>

        <dl className="review-section">
          <div className="item">
            <dt>CNPJ</dt>
            <dd>{formatCnpj(data.cnpj)}</dd>
          </div>
          <div className="item">
            <dt>Situação</dt>
            <dd>
              <span className="fc-selo-ok">
                <IconeDuo nome="check" tamanho={14} tom="verde" />
                {data.status}
              </span>
            </dd>
          </div>

          <div className="item full">
            <dt>
              <IconeDuo nome="pin" tamanho={14} className="fc-dt-ic" />
              Endereço
            </dt>
            <dd className={address ? "" : "empty"}>
              {address || "Não informado"}
              <br />
              {data.city} — {data.state}
              {data.zip ? ` · CEP ${data.zip}` : ""}
            </dd>
          </div>

          {data.phone && (
            <div className="item">
              <dt>
                <IconeDuo nome="phone" tamanho={14} className="fc-dt-ic" />
                Telefone
              </dt>
              <dd>{data.phone}</dd>
            </div>
          )}

          {data.openedAt && (
            <div className="item">
              <dt>Aberta em</dt>
              <dd>{data.openedAt}</dd>
            </div>
          )}
        </dl>

        <div className="review-locked">
          <IconeDuo nome="cadeado" tamanho={18} />
          <span>
            Esses dados são oficiais da Receita Federal. Se algo estiver desatualizado, atualize lá
            antes de prosseguir.
          </span>
        </div>
      </div>
    </>
  );
}
