/**
 * heic — abre foto HEIC/HEIF no Chrome do Android, que não sabe abrir esse formato (15/12/2026).
 *
 * Por quê: muitos Android (Samsung, Xiaomi…) guardam as fotos em HEIC ("alta eficiência"). O navegador não
 *   abre, mas o aparelho tem o decodificador do formato (HEVC) e o Chrome o empresta (WebCodecs). Nada é
 *   baixado e a foto não sai do celular. No iPhone não precisa: o sistema já entrega em JPEG.
 * Como: lê a estrutura do arquivo (caixas ISO BMFF: item principal, grade de pedaços, configuração HEVC,
 *   cor e giro), decodifica cada pedaço como um quadro e monta num canvas, já reduzido.
 * Regras importantes: só HEVC. Sem o decodificador no aparelho, ou arquivo fora do padrão, lança erro — quem
 *   chama (lib/abrir-foto.ts) mostra o aviso.
 */

const MARCAS_HEIC = ["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"];

/** Intervalo entre os quadros no decodificador (µs); serve só pra saber qual pedaço é qual. */
const PASSO_US = 33_333;

interface Caixa {
  tipo: string;
  ini: number;
  fim: number;
}

const texto4 = (v: DataView, p: number): string =>
  String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3));

/** É um HEIC/HEIF? (pelos primeiros bytes: o Android às vezes entrega o arquivo sem tipo) */
export async function ehHeic(arquivo: Blob): Promise<boolean> {
  const v = new DataView(await arquivo.slice(0, 32).arrayBuffer());
  if (v.byteLength < 12 || texto4(v, 4) !== "ftyp") return false;
  const marcas = [texto4(v, 8)];
  for (let p = 16; p + 4 <= v.byteLength; p += 4) marcas.push(texto4(v, p));
  return marcas.some((m) => MARCAS_HEIC.includes(m));
}

function caixas(v: DataView, ini: number, fim: number): Caixa[] {
  const lista: Caixa[] = [];
  let p = ini;
  while (p + 8 <= fim) {
    let tamanho = v.getUint32(p);
    let cabecalho = 8;
    if (tamanho === 1) {
      tamanho = Number(v.getBigUint64(p + 8));
      cabecalho = 16;
    } else if (tamanho === 0) {
      tamanho = fim - p;
    }
    if (tamanho < cabecalho || p + tamanho > fim) break;
    lista.push({ tipo: texto4(v, p + 4), ini: p + cabecalho, fim: p + tamanho });
    p += tamanho;
  }
  return lista;
}

/** Inteiro de 0, 4 ou 8 bytes (os tamanhos que a caixa iloc usa). */
function inteiro(v: DataView, p: number, bytes: number): number {
  if (bytes === 4) return v.getUint32(p);
  if (bytes === 8) return Number(v.getBigUint64(p));
  if (bytes === 2) return v.getUint16(p);
  return 0;
}

interface Localizacao {
  noIdat: boolean;
  trechos: { ini: number; tamanho: number }[];
}

interface Estrutura {
  principal: number;
  tipos: Map<number, string>;
  locais: Map<number, Localizacao>;
  propriedades: Caixa[];
  /** item → propriedades dele (índices começando em 1, como no arquivo). */
  doItem: Map<number, number[]>;
  /** grade → os pedaços, na ordem. */
  pedacos: Map<number, number[]>;
  idat: Caixa | null;
}

function lerEstrutura(v: DataView): Estrutura {
  const meta = caixas(v, 0, v.byteLength).find((c) => c.tipo === "meta");
  if (!meta) throw new Error("HEIC sem a caixa meta");
  const dentro = caixas(v, meta.ini + 4, meta.fim);
  const achar = (tipo: string): Caixa => {
    const c = dentro.find((x) => x.tipo === tipo);
    if (!c) throw new Error(`HEIC sem a caixa ${tipo}`);
    return c;
  };

  const pitm = achar("pitm");
  const principal =
    v.getUint8(pitm.ini) === 0 ? v.getUint16(pitm.ini + 4) : v.getUint32(pitm.ini + 4);

  const tipos = new Map<number, string>();
  const iinf = achar("iinf");
  const iniInfe = iinf.ini + (v.getUint8(iinf.ini) === 0 ? 6 : 8);
  for (const c of caixas(v, iniInfe, iinf.fim)) {
    if (c.tipo !== "infe") continue;
    const versao = v.getUint8(c.ini);
    if (versao === 2) tipos.set(v.getUint16(c.ini + 4), texto4(v, c.ini + 8));
    if (versao === 3) tipos.set(v.getUint32(c.ini + 4), texto4(v, c.ini + 10));
  }

  const locais = new Map<number, Localizacao>();
  const iloc = achar("iloc");
  const vIloc = v.getUint8(iloc.ini);
  const bOffset = v.getUint8(iloc.ini + 4) >> 4;
  const bTamanho = v.getUint8(iloc.ini + 4) & 15;
  const bBase = v.getUint8(iloc.ini + 5) >> 4;
  const bIndice = vIloc === 1 || vIloc === 2 ? v.getUint8(iloc.ini + 5) & 15 : 0;
  let p = iloc.ini + 6;
  const total = vIloc < 2 ? v.getUint16(p) : v.getUint32(p);
  p += vIloc < 2 ? 2 : 4;
  for (let i = 0; i < total; i++) {
    const id = vIloc < 2 ? v.getUint16(p) : v.getUint32(p);
    p += vIloc < 2 ? 2 : 4;
    let noIdat = false;
    if (vIloc === 1 || vIloc === 2) {
      noIdat = (v.getUint16(p) & 15) === 1;
      p += 2;
    }
    p += 2; // data_reference_index
    const base = inteiro(v, p, bBase);
    p += bBase;
    const qtd = v.getUint16(p);
    p += 2;
    const trechos: Localizacao["trechos"] = [];
    for (let k = 0; k < qtd; k++) {
      p += bIndice;
      const ini = base + inteiro(v, p, bOffset);
      p += bOffset;
      trechos.push({ ini, tamanho: inteiro(v, p, bTamanho) });
      p += bTamanho;
    }
    locais.set(id, { noIdat, trechos });
  }

  const iprp = achar("iprp");
  const partes = caixas(v, iprp.ini, iprp.fim);
  const ipco = partes.find((c) => c.tipo === "ipco");
  if (!ipco) throw new Error("HEIC sem propriedades");
  const propriedades = caixas(v, ipco.ini, ipco.fim);
  const doItem = new Map<number, number[]>();
  for (const ipma of partes.filter((c) => c.tipo === "ipma")) {
    const versao = v.getUint8(ipma.ini);
    const largo = (v.getUint8(ipma.ini + 3) & 1) === 1;
    let q = ipma.ini + 4;
    const itens = v.getUint32(q);
    q += 4;
    for (let i = 0; i < itens; i++) {
      const id = versao < 1 ? v.getUint16(q) : v.getUint32(q);
      q += versao < 1 ? 2 : 4;
      const qtd = v.getUint8(q++);
      const indices: number[] = [];
      for (let k = 0; k < qtd; k++) {
        indices.push(largo ? v.getUint16(q) & 0x7fff : v.getUint8(q) & 0x7f);
        q += largo ? 2 : 1;
      }
      doItem.set(id, indices);
    }
  }

  const pedacos = new Map<number, number[]>();
  const iref = dentro.find((c) => c.tipo === "iref");
  if (iref) {
    const largo = v.getUint8(iref.ini) !== 0;
    const b = largo ? 4 : 2;
    for (const c of caixas(v, iref.ini + 4, iref.fim)) {
      if (c.tipo !== "dimg") continue;
      const de = inteiro(v, c.ini, b);
      const qtd = v.getUint16(c.ini + b);
      const para = Array.from({ length: qtd }, (_, k) => inteiro(v, c.ini + b + 2 + k * b, b));
      pedacos.set(de, para);
    }
  }

  const idat = dentro.find((c) => c.tipo === "idat") ?? null;
  return { principal, tipos, locais, propriedades, doItem, pedacos, idat };
}

/** Os bytes de um item (um pedaço da foto ou a descrição da grade). */
function bytesDoItem(v: DataView, e: Estrutura, id: number): Uint8Array {
  const local = e.locais.get(id);
  if (!local) throw new Error("HEIC com pedaço sem endereço");
  const origem = local.noIdat ? (e.idat?.ini ?? 0) : 0;
  const limite = local.noIdat ? (e.idat?.fim ?? 0) : v.byteLength;
  const trechos = local.trechos.map(({ ini, tamanho }) => {
    const de = origem + ini;
    const ate = tamanho > 0 ? de + tamanho : limite;
    return new Uint8Array(v.buffer, v.byteOffset + de, ate - de);
  });
  if (trechos.length === 1) return trechos[0]!;
  const junto = new Uint8Array(trechos.reduce((s, t) => s + t.length, 0));
  let p = 0;
  for (const t of trechos) {
    junto.set(t, p);
    p += t.length;
  }
  return junto;
}

const propriedade = (e: Estrutura, id: number, tipo: string): Caixa | undefined =>
  (e.doItem.get(id) ?? []).map((i) => e.propriedades[i - 1]).find((c) => c?.tipo === tipo);

/** "hvc1.1.6.L120.B0", a partir da configuração do HEVC (hvcC). */
function codecDoHvcc(b: Uint8Array): string {
  const espaco = ["", "A", "B", "C"][b[1]! >> 6]!;
  const perfil = b[1]! & 31;
  let compat = 0;
  for (let i = 0; i < 32; i++) {
    if ((b[2 + (i >> 3)]! >> (7 - (i & 7))) & 1) compat |= 1 << i;
  }
  const faixa = (b[1]! >> 5) & 1 ? "H" : "L";
  const restricoes = Array.from(b.slice(6, 12));
  while (restricoes.length > 0 && restricoes.at(-1) === 0) restricoes.pop();
  const partes = [
    `hvc1.${espaco}${perfil}`,
    (compat >>> 0).toString(16).toUpperCase(),
    `${faixa}${b[12]!}`,
    ...restricoes.map((r) => r.toString(16).toUpperCase()),
  ];
  return partes.join(".");
}

const PRIMARIAS: Record<number, VideoColorPrimaries> = {
  1: "bt709",
  5: "bt470bg",
  6: "smpte170m",
};
const TRANSFERENCIAS: Record<number, VideoTransferCharacteristics> = {
  1: "bt709",
  6: "smpte170m",
  13: "iec61966-2-1",
};
const MATRIZES: Record<number, VideoMatrixCoefficients> = {
  1: "bt709",
  5: "bt470bg",
  6: "smpte170m",
};

/** A cor declarada na foto (colr/nclx): sem isso, alguns aparelhos devolvem a imagem lavada. */
function corDoItem(v: DataView, e: Estrutura, id: number): VideoColorSpaceInit | undefined {
  const colr = propriedade(e, id, "colr");
  if (!colr || texto4(v, colr.ini) !== "nclx") return undefined;
  const primaries = PRIMARIAS[v.getUint16(colr.ini + 4)];
  const transfer = TRANSFERENCIAS[v.getUint16(colr.ini + 6)];
  const matrix = MATRIZES[v.getUint16(colr.ini + 8)];
  const fullRange = v.getUint8(colr.ini + 10) >> 7 === 1;
  return {
    ...(primaries ? { primaries } : {}),
    ...(transfer ? { transfer } : {}),
    ...(matrix ? { matrix } : {}),
    fullRange,
  };
}

/** Abre o HEIC num canvas em pé, com o lado maior reduzido (pela metade, quarto…) até caber em ladoMax. */
export async function abrirHeic(arquivo: Blob, ladoMax: number): Promise<HTMLCanvasElement> {
  if (typeof VideoDecoder !== "function") throw new Error("Navegador sem o decodificador");
  const v = new DataView(await arquivo.arrayBuffer());
  const e = lerEstrutura(v);

  const ehGrade = e.tipos.get(e.principal) === "grid";
  const ids = ehGrade ? (e.pedacos.get(e.principal) ?? []) : [e.principal];
  const primeiro = ids[0];
  if (primeiro === undefined) throw new Error("HEIC sem imagem");
  const ispe = propriedade(e, primeiro, "ispe");
  if (!ispe) throw new Error("HEIC sem tamanho");
  const larguraPedaco = v.getUint32(ispe.ini + 4);
  const alturaPedaco = v.getUint32(ispe.ini + 8);

  let colunas = 1;
  let largura = larguraPedaco;
  let altura = alturaPedaco;
  if (ehGrade) {
    const g = bytesDoItem(v, e, e.principal);
    const gv = new DataView(g.buffer, g.byteOffset, g.byteLength);
    colunas = gv.getUint8(3) + 1;
    const largo = (gv.getUint8(1) & 1) === 1;
    largura = largo ? gv.getUint32(4) : gv.getUint16(4);
    altura = largo ? gv.getUint32(8) : gv.getUint16(6);
  }

  let divisor = 1;
  while (Math.max(largura, altura) / divisor > ladoMax) divisor *= 2;
  const larguraFinal = Math.max(1, Math.floor(largura / divisor));
  const alturaFinal = Math.max(1, Math.floor(altura / divisor));

  // giro da foto (irot: quartos de volta no sentido anti-horário). Os pedaços já são pintados girados: no
  // Android, passar por um segundo canvas pra girar depois deixava a foto preta.
  const irot = propriedade(e, e.principal, "irot");
  const quartos = irot ? v.getUint8(irot.ini) & 3 : 0;
  const deitada = quartos % 2 === 1;
  const canvas = document.createElement("canvas");
  canvas.width = deitada ? alturaFinal : larguraFinal;
  canvas.height = deitada ? larguraFinal : alturaFinal;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D não disponível");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((-Math.PI / 2) * quartos);
  ctx.translate(-larguraFinal / 2, -alturaFinal / 2);

  let falha: Error | null = null;
  let pintados = 0;
  const decodificador = new VideoDecoder({
    output: (quadro) => {
      const i = Math.round(quadro.timestamp / PASSO_US);
      const x = ((i % colunas) * larguraPedaco) / divisor;
      const y = (Math.floor(i / colunas) * alturaPedaco) / divisor;
      ctx.drawImage(quadro, x, y, larguraPedaco / divisor, alturaPedaco / divisor);
      quadro.close();
      pintados += 1;
    },
    error: (err) => {
      falha = err;
    },
  });

  try {
    let hvccAtual: Caixa | undefined;
    for (const [i, id] of ids.entries()) {
      const hvcc = propriedade(e, id, "hvcC");
      if (!hvcc) throw new Error("HEIC que não é HEVC");
      if (hvcc !== hvccAtual) {
        const description = new Uint8Array(v.buffer, hvcc.ini, hvcc.fim - hvcc.ini);
        const config: VideoDecoderConfig = {
          codec: codecDoHvcc(description),
          codedWidth: larguraPedaco,
          codedHeight: alturaPedaco,
          description,
          colorSpace: corDoItem(v, e, id) ?? corDoItem(v, e, e.principal),
        };
        if (!(await VideoDecoder.isConfigSupported(config)).supported) {
          throw new Error("Aparelho sem o decodificador HEVC");
        }
        decodificador.configure(config);
        hvccAtual = hvcc;
      }
      decodificador.decode(
        new EncodedVideoChunk({
          type: "key",
          timestamp: i * PASSO_US,
          data: bytesDoItem(v, e, id),
        }),
      );
    }
    await decodificador.flush();
  } finally {
    if (decodificador.state !== "closed") decodificador.close();
  }
  if (falha) throw falha;
  if (pintados < ids.length) throw new Error("HEIC incompleto");

  return canvas;
}
