/**
 * Desenhos dos ícones de duas cores da Flashcar (iconografia escolhida no canvas de design:
 *   base clara + detalhe escuro, cheios e arredondados).
 * Contexto: usados pelo IconeDuo; cada desenho recebe a cor da base (b), a do detalhe (d) e um id
 *   único pras máscaras (os "vãos" onde um detalhe passa por cima do outro).
 * Gerado a partir do quadro "Iconografia"; viewBox 0 0 24 24.
 */
export type NomeIcone =
  | "radar"
  | "heart"
  | "money"
  | "users"
  | "loja"
  | "grid"
  | "search"
  | "sino"
  | "filtro"
  | "sair"
  | "cadeado"
  | "car"
  | "bolt"
  | "tag"
  | "eye"
  | "eyeOff"
  | "crown"
  | "pin"
  | "edit"
  | "pause"
  | "more"
  | "plus"
  | "check"
  | "clock"
  | "trash"
  | "calendar"
  | "gauge"
  | "fuel"
  | "cambio"
  | "phone"
  | "chat"
  | "user"
  | "shield"
  | "mail"
  | "laptop"
  | "share"
  // 11/12/2026: os que faltavam pra tirar os ícones do design antigo (lucide) do site
  | "voltar"
  | "setaEsquerda"
  | "setaDireita"
  | "setaBaixo"
  | "fechar"
  | "alerta"
  | "recarregar"
  | "lista"
  | "fogo"
  | "caminhao"
  | "camera";

type Desenho = (b: string, d: string, id: string) => JSX.Element;

export const DESENHOS: Record<NomeIcone, Desenho> = {
  radar: (b, d) => (
    <>
      <path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z" fill={b} />
      <path d="M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0z" fill={d} />
      <path
        d="M7.4 12a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0M12 12l5.8-5.8"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  heart: (b, d) => (
    <>
      <path
        d="M12 20.5s-8.5-5-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.7c0 6.2-8.5 11.2-8.5 11.2z"
        fill={b}
      />
      <path
        d="M7.6 9.2a2.2 2.2 0 0 1 2-1.6"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  money: (b, d) => (
    <>
      <path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z" fill={b} />
      <path
        d="M15 8.6c-.5-1.2-1.6-1.9-3-1.9-1.8 0-3 .9-3 2.2 0 3.1 6 1.9 6 5.2 0 1.4-1.3 2.4-3.1 2.4-1.6 0-2.8-.7-3.3-1.9M12 5v14"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  users: (b, d, id) => (
    <>
      <defs>
        <mask id={`${id}-users`} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#FFFFFF" />
          <path
            d="M5.2 8a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0zM2.2 19.5c.8-3.9 3.4-6 6.8-6s6 2.1 6.8 6c.2 1-.6 1.9-1.6 1.9H3.8c-1 0-1.8-.9-1.6-1.9z"
            fill="#000000"
            stroke="#000000"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <path
        d="M13.3 7.5a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0zM13.5 13.6c.9-.3 1.9-.5 3-.5 3 0 5.2 1.8 5.9 5.2.2.9-.5 1.7-1.4 1.7h-5.5"
        fill={b}
        mask={`url(#${id}-users)`}
      />
      <path
        d="M5.2 8a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0zM2.2 19.5c.8-3.9 3.4-6 6.8-6s6 2.1 6.8 6c.2 1-.6 1.9-1.6 1.9H3.8c-1 0-1.8-.9-1.6-1.9z"
        fill={d}
      />
    </>
  ),
  loja: (b, d) => (
    <>
      <path d="M4.5 11h15v8a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19z" fill={b} />
      <path
        d="M3.2 8.6L5 4.4A1.5 1.5 0 0 1 6.4 3.5h11.2a1.5 1.5 0 0 1 1.4.9l1.8 4.2a2.6 2.6 0 0 1-4.6 2.2a2.6 2.6 0 0 1-4.2 0a2.6 2.6 0 0 1-4.2 0a2.6 2.6 0 0 1-4.6-2.2z"
        fill={d}
      />
      <path d="M10 14.5h4v6h-4z" fill={d} />
    </>
  ),
  grid: (b, d) => (
    <>
      <path
        d="M15 3.5h3.5a2 2 0 0 1 2 2V9a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2zM5.5 13H9a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V15a2 2 0 0 1 2-2z"
        fill={b}
      />
      <path
        d="M5.5 3.5H9a2 2 0 0 1 2 2V9a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2zM15 13h3.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2V15a2 2 0 0 1 2-2z"
        fill={d}
      />
    </>
  ),
  search: (b, d, id) => (
    <>
      <defs>
        <mask id={`${id}-search`} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#FFFFFF" />
          <path
            d="M15.8 15.8L20.5 20.5"
            fill="#000000"
            stroke="#000000"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <path d="M3.5 10.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0z" fill={b} mask={`url(#${id}-search)`} />
      <path
        d="M15.8 15.8L20.5 20.5M7.6 10.4a3 3 0 0 1 2.8-2.8"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  sino: (b, d) => (
    <>
      <path
        d="M12 3.2a6 6 0 0 0-6 6v3.4l-1.5 2.6A1.2 1.2 0 0 0 5.5 17h13a1.2 1.2 0 0 0 1-1.8L18 12.6V9.2a6 6 0 0 0-6-6z"
        fill={b}
      />
      <path
        d="M9.4 19.2a2.6 2.6 0 0 0 5.2 0zM12 1.8v1.4"
        fill={d}
        stroke={d}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  filtro: (b, d) => (
    <>
      <path d="M4 7h16M4 17h16" fill="none" stroke={b} strokeWidth="2.8" strokeLinecap="round" />
      <path
        d="M6.2 7a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0zM12.2 17a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0z"
        fill={d}
      />
    </>
  ),
  sair: (b, d) => (
    <>
      <path
        d="M3.5 4.5A1.5 1.5 0 0 1 5 3h7a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 12 21H5a1.5 1.5 0 0 1-1.5-1.5z"
        fill={b}
      />
      <path
        d="M9.5 12h11M17 8.5l3.5 3.5-3.5 3.5"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  cadeado: (b, d) => (
    <>
      <path
        d="M5 10.5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 21.5H5A1.5 1.5 0 0 1 3.5 20v-8A1.5 1.5 0 0 1 5 10.5z"
        fill={b}
      />
      <path
        d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5M12 14.8v2.4"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  car: (b, d) => (
    <>
      <path
        d="M3 13.2l2.3-5.6A2 2 0 0 1 7.2 6.4h9.6a2 2 0 0 1 1.9 1.2l2.3 5.6v4.3a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"
        fill={b}
      />
      <path
        d="M7.4 8.6h9.2l1.5 3.6H5.9zM5.6 15.2a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0zM15.6 15.2a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0zM5 19h3.2v1a1.5 1.5 0 0 1-1.5 1.5h-.2A1.5 1.5 0 0 1 5 20zM15.8 19H19v1a1.5 1.5 0 0 1-1.5 1.5h-.2a1.5 1.5 0 0 1-1.5-1.5z"
        fill={d}
      />
    </>
  ),
  bolt: (b, d, id) => (
    <>
      <defs>
        <mask id={`${id}-bolt`} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#FFFFFF" />
          <path
            d="M18.5 14l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z"
            fill="#000000"
            stroke="#000000"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <path d="M13.5 2L4.5 13.5h6.5l-1 8.5 9-11.5h-6.5z" fill={b} mask={`url(#${id}-bolt)`} />
      <path d="M18.5 14l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill={d} />
    </>
  ),
  tag: (b, d) => (
    <>
      <path
        d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7.4a2 2 0 0 1 1.4.6l7.8 7.8a2 2 0 0 1 0 2.8l-6.8 6.8a2 2 0 0 1-2.8 0L3.6 13.3a2 2 0 0 1-.6-1.4z"
        fill={b}
      />
      <path d="M6 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z" fill={d} />
    </>
  ),
  eye: (b, d) => (
    <>
      <path
        d="M1.8 12C3.9 7.9 7.6 5 12 5s8.1 2.9 10.2 7c-2.1 4.1-5.8 7-10.2 7s-8.1-2.9-10.2-7z"
        fill={b}
      />
      <path d="M8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0z" fill={d} />
    </>
  ),
  /** O olho riscado: "esconder" (14/12/2026, o olho da FIPE no cadastro). */
  eyeOff: (b, d) => (
    <>
      <path
        d="M1.8 12C3.9 7.9 7.6 5 12 5s8.1 2.9 10.2 7c-2.1 4.1-5.8 7-10.2 7s-8.1-2.9-10.2-7z"
        fill={b}
      />
      <path d="M8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0z" fill={d} />
      <path d="M4.1 2.7l17.2 17.2a1 1 0 0 1-1.4 1.4L2.7 4.1a1 1 0 0 1 1.4-1.4z" fill={d} />
    </>
  ),
  crown: (b, d) => (
    <>
      <path
        d="M3 8.2a1 1 0 0 1 1.6-.8L8 10.3l3.2-5.6a1 1 0 0 1 1.7 0l3.2 5.6 3.4-2.9a1 1 0 0 1 1.6.8l-1.5 9.3H4.5z"
        fill={b}
      />
      <path d="M4.5 18.5h15v1a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5z" fill={d} />
    </>
  ),
  pin: (b, d) => (
    <>
      <path d="M12 22s-7.5-6.6-7.5-12.5a7.5 7.5 0 0 1 15 0C19.5 15.4 12 22 12 22z" fill={b} />
      <path d="M9 9.6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z" fill={d} />
    </>
  ),
  // Daqui pra baixo: ícones das telas de venda (quadro "App · Meus veículos" e Componentes); o
  // trash foi desenhado no mesmo traço, porque o quadro não tinha lixeira.
  edit: (b, d) => (
    <>
      <path
        d="M15.2 4.3a2.4 2.4 0 0 1 3.4 0l1.1 1.1a2.4 2.4 0 0 1 0 3.4L9.4 19.1 4 20l.9-5.4z"
        fill={b}
      />
      <path
        d="M13.6 6l4.4 4.4M13 21h8"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  pause: (b, d) => (
    <>
      <path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z" fill={b} />
      <path
        d="M8.5 7.5h1.6a.9.9 0 0 1 .9.9v7.2a.9.9 0 0 1-.9.9H8.5a.9.9 0 0 1-.9-.9V8.4a.9.9 0 0 1 .9-.9zM13.9 7.5h1.6a.9.9 0 0 1 .9.9v7.2a.9.9 0 0 1-.9.9h-1.6a.9.9 0 0 1-.9-.9V8.4a.9.9 0 0 1 .9-.9z"
        fill={d}
      />
    </>
  ),
  more: (_b, d) => (
    <path
      d="M3.2 12a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0zM10.2 12a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0zM17.2 12a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0z"
      fill={d}
    />
  ),
  plus: (_b, d) => (
    <path
      d="M12 5v14M5 12h14"
      fill="none"
      stroke={d}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  check: (_b, d) => (
    <path
      d="M5 12.5l4.6 4.6L19 7.6"
      fill="none"
      stroke={d}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  clock: (b, d) => (
    <>
      <path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z" fill={b} />
      <path
        d="M12 7v5.2l3.3 2.1"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  trash: (b, d) => (
    <>
      <path d="M5.5 7.5h13l-1.1 11.6a2.2 2.2 0 0 1-2.2 2H8.8a2.2 2.2 0 0 1-2.2-2z" fill={b} />
      <path
        d="M3.8 6.5h16.4M9.2 6.5V4.6a1 1 0 0 1 1-1h3.6a1 1 0 0 1 1 1v1.9M10 11v6M14 11v6"
        fill="none"
        stroke={d}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  // Ficha técnica da página do carro (quadro "Iconografia") + o telefone, no mesmo traço.
  calendar: (b, d) => (
    <>
      <path
        d="M5.5 5h13a2.5 2.5 0 0 1 2.5 2.5V18.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5V7.5A2.5 2.5 0 0 1 5.5 5z"
        fill={b}
      />
      <path
        d="M5.5 5h13a2.5 2.5 0 0 1 2.5 2.5V10H3V7.5A2.5 2.5 0 0 1 5.5 5zM6.7 14.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0zM10.7 14.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0zM14.7 14.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0z"
        fill={d}
      />
      <path
        d="M8 2.8v3.4M16 2.8v3.4"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  gauge: (b, d) => (
    <>
      <path
        d="M2.5 17.5a9.5 9.5 0 1 1 19 0 1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5z"
        fill={b}
      />
      <path d="M10 16a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z" fill={d} />
      <path
        d="M12 16l4.2-5.2"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  fuel: (b, d) => (
    <>
      <path d="M6.5 3h6A2.5 2.5 0 0 1 15 5.5V21H4V5.5A2.5 2.5 0 0 1 6.5 3z" fill={b} />
      <path
        d="M7.2 5.8h4.6a.8.8 0 0 1 .8.8v3.2a.8.8 0 0 1-.8.8H7.2a.8.8 0 0 1-.8-.8V6.6a.8.8 0 0 1 .8-.8z"
        fill={d}
      />
      <path
        d="M15 8.5l3 3v5.5a1.5 1.5 0 0 0 3 0V9.5L18.5 7M3 21h13"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  cambio: (b, d) => (
    <>
      <path
        d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-13A2.5 2.5 0 0 1 5.5 3z"
        fill={b}
      />
      <path
        d="M6.1 7.2a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0zM14.1 7.2a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0zM6.1 16.8a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0z"
        fill={d}
      />
      <path
        d="M8 7.5v9M16 7.5v4.5H8"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  phone: (b, d) => (
    <>
      <path
        d="M7.5 2.5h9a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z"
        fill={b}
      />
      <path d="M10 18h4M10.5 5h3" fill="none" stroke={d} strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  // Balão de conversa (quadro "Iconografia"): quem chamou no WhatsApp, em Visualizações.
  chat: (b, d) => (
    <>
      <path
        d="M12 3.5a8.5 8.5 0 0 1 0 17c-1.5 0-2.9-.4-4.1-1L3.5 20.5l1.1-4.2A8.5 8.5 0 0 1 12 3.5z"
        fill={b}
      />
      <path
        d="M6.9 12a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0zM10.6 12a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0zM14.3 12a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0z"
        fill={d}
      />
    </>
  ),
  // Tela Loja (configuração): pessoa, escudo (CNPJ/CPF), envelope (e-mail) e notebook (aparelho).
  user: (b, d) => (
    <>
      <path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z" fill={b} />
      <path
        d="M8.4 9.2a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0zM5.4 19.6c1.2-3 3.6-4.7 6.6-4.7s5.4 1.7 6.6 4.7A9.9 9.9 0 0 1 12 22a9.9 9.9 0 0 1-6.6-2.4z"
        fill={d}
      />
    </>
  ),
  shield: (b, d) => (
    <>
      <path d="M12 2.5l7.8 3v6.2c0 5.1-3.4 8.4-7.8 9.8-4.4-1.4-7.8-4.7-7.8-9.8V5.5z" fill={b} />
      <path
        d="M8.4 12l2.6 2.6 4.6-5"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  mail: (b, d) => (
    <>
      <path
        d="M2.5 7a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z"
        fill={b}
      />
      <path
        d="M5 8l7 5.2L19 8"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  // compartilhar: o mesmo desenho do botão da página do carro (caixa clara, seta escura)
  share: (b, d) => (
    <>
      <path
        d="M5 12.5v6A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-6"
        fill="none"
        stroke={b}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M12 3v12M7.5 7.5L12 3l4.5 4.5"
        fill="none"
        stroke={d}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  laptop: (b, d) => (
    <>
      <path d="M4.5 5.5a1.5 1.5 0 0 1 1.5-1.5h12a1.5 1.5 0 0 1 1.5 1.5v9h-15z" fill={b} />
      <path d="M2 16.5h20l-1.2 2.4a1.5 1.5 0 0 1-1.3.8H4.5a1.5 1.5 0 0 1-1.3-.8z" fill={d} />
    </>
  ),
  // ── 11/12/2026: no mesmo traço dos outros (base clara + detalhe escuro; as setas só no escuro) ──
  voltar: (_b, d) => (
    <path
      d="M19 12H5.5M11 6l-6 6 6 6"
      fill="none"
      stroke={d}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  setaEsquerda: (_b, d) => (
    <path
      d="M14.5 5.5L8 12l6.5 6.5"
      fill="none"
      stroke={d}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  setaDireita: (_b, d) => (
    <path
      d="M9.5 5.5L16 12l-6.5 6.5"
      fill="none"
      stroke={d}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  setaBaixo: (_b, d) => (
    <path
      d="M5.5 9.5L12 16l6.5-6.5"
      fill="none"
      stroke={d}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  fechar: (_b, d) => (
    <path
      d="M6.5 6.5l11 11M17.5 6.5l-11 11"
      fill="none"
      stroke={d}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  alerta: (b, d) => (
    <>
      <path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z" fill={b} />
      <path d="M12 7v6" fill="none" stroke={d} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M10.6 16.6a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0z" fill={d} />
    </>
  ),
  recarregar: (b, d) => (
    <>
      <path
        d="M20 12a8 8 0 1 1-2.4-5.7"
        fill="none"
        stroke={b}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M19.5 3.5v4.8h-4.8"
        fill="none"
        stroke={d}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  lista: (b, d) => (
    <>
      <path
        d="M9.5 6h10.5M9.5 12h10.5M9.5 18h10.5"
        fill="none"
        stroke={b}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M3 6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0zM3 12a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0zM3 18a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0z"
        fill={d}
      />
    </>
  ),
  fogo: (b, d) => (
    <>
      <path
        d="M12.4 2.5c.5 3.1 2.6 4.6 4.3 6.8A7.6 7.6 0 1 1 4.6 10.6c.9 1.4 2.1 2.2 3.2 2.3-.5-4 1.5-7.6 4.6-10.4z"
        fill={b}
      />
      <path
        d="M12 21.2a3.7 3.7 0 0 1-3.7-3.7c0-2.3 1.9-3.5 2.7-5.6 1.3 1.4 4.7 3.1 4.7 5.7a3.7 3.7 0 0 1-3.7 3.6z"
        fill={d}
      />
    </>
  ),
  caminhao: (b, d) => (
    <>
      <path
        d="M2 6.5A1.5 1.5 0 0 1 3.5 5H13a1.5 1.5 0 0 1 1.5 1.5V16H2zM14.5 9h3.7a1.5 1.5 0 0 1 1.2.6l2.1 2.8a1.5 1.5 0 0 1 .3.9V16h-7.3z"
        fill={b}
      />
      <path
        d="M4.6 17.2a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0zM15.1 17.2a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0z"
        fill={d}
      />
    </>
  ),
  camera: (b, d) => (
    <>
      <path
        d="M2.5 8.5A1.5 1.5 0 0 1 4 7h3.1l1.5-2.2a1 1 0 0 1 .8-.4h5.2a1 1 0 0 1 .8.4L16.9 7H20a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5z"
        fill={b}
      />
      <path d="M8.2 13.4a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0z" fill={d} />
    </>
  ),
};
