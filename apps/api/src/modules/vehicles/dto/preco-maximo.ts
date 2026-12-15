/**
 * Teto de preço de carro, em centavos (R$ 20 milhões): o banco guarda até ~R$ 21,4 milhões nessas colunas e acima
 * disso a gravação quebrava com erro 500. Serve também de aviso pra preço colado com um zero a mais.
 */
export const PRECO_MAXIMO = 2_000_000_000;
