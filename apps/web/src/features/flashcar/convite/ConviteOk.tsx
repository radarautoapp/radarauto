/**
 * ConviteOk — o círculo amarelo com o ✓ das telas de convite que deram certo ("Conta ativada!", "Você
 * entrou na equipe…", "Unidade cadastrada!"). Decorativo (aria-hidden); o texto vem no título ao lado.
 */
export function ConviteOk(): JSX.Element {
  return (
    <span className="fc-convite-ok" aria-hidden="true">
      <svg width="64" height="64" viewBox="0 0 24 24">
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="#121212"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
