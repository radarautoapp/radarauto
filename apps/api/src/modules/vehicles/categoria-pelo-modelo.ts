/**
 * Categoria do carro pelo nome do modelo da FIPE (regra de 10/12/2026: o cadastro não pergunta mais a
 * categoria — "coloca de acordo que vem com a FIPE ou não coloca").
 *
 * Propósito: dar a categoria (SUV, Caminhonete, Sedan, Hatch) quando o nome do modelo deixa claro; se não
 *   deixa, fica vazia (o carro só não entra no filtro de categoria do Radar; a página do carro esconde o
 *   campo). A FIPE não traz carroceria, então a pista é o nome do modelo que vem dela.
 * Contexto: VehiclesService.create. Veio do site (cadastrar-veiculo/_wizard/helpers.ts, inferCategory),
 *   que só pré-marcava a escolha; agora a regra mora aqui.
 * Regras importantes: SUV antes de Sedan (o "Corolla Cross" é SUV, o "Corolla" é Sedan); a picape e o hatch que
 *   levam nome de outro carro vêm antes de todos (Duster Oroch, City Hatchback, Cruze Sport6); na dúvida, vazio.
 */
export function categoriaPeloModelo(modelo: string): string {
  const m = modelo.toLowerCase();
  if (/\boroch\b/.test(m)) return "Caminhonete";
  if (/\b(hatchback|sport6)\b/.test(m)) return "Hatch";
  if (
    /\b(suv|crossover|tracker|creta|compass|renegade|kicks|t-cross|tcross|nivus|duster|captur|hr-v|hrv|cr-v|crv|tucson|rav4|sw4|pulse|fastback|territory|corolla cross|2008|3008|ecosport|tiguan|commander|taos|equinox|trailblazer|pajero|outlander|sportage|seltos|tiggo\w*|bronco|wr-v|zr-v|yaris cross|c4 cactus|c3 aircross|basalt)\b/.test(
      m,
    )
  )
    return "SUV";
  if (
    /\b(hilux|s10|ranger|amarok|toro|strada|saveiro|montana|frontier|oroch|l200|triton|maverick)\b/.test(
      m,
    )
  )
    return "Caminhonete";
  if (
    /\b(sedan|virtus|voyage|prisma|onix plus|cronos|civic|city|corolla|jetta|sentra|versa|cruze|logan|accord|azera)\b/.test(
      m,
    )
  )
    return "Sedan";
  if (
    /\b(hatch|gol|polo|onix|hb20|argo|mobi|kwid|sandero|march|fox|up|fit|yaris|fiesta|focus|golf|i30|uno|palio|ka)\b/.test(
      m,
    )
  )
    return "Hatch";
  return "";
}
