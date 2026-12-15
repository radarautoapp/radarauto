/**
 * CatalogService — vitrine pública de veículos.
 *
 * Lista apenas Listings ACTIVE de TODAS as lojas (não deletados), com:
 *   - filtros (marca, preço, ano, cidade/UF, categoria, km, combustível,
 *     cor, delivery, opcionais, oportunidades, busca textual)
 *   - ordenação: relevance (rankingScore desc), price_asc/desc, recent
 *     (NUNCA só created_at — recent ainda desempata por rankingScore)
 *   - paginação enumerada (default 40/página)
 *   - facetas (marcas com contagem, categorias, cidades, cores, etc.)
 *   - oportunidades (15%+ abaixo da FIPE), independentes da página
 *
 * É só leitura/descoberta — nenhuma gestão acontece aqui.
 */
import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { computeFeedScore } from "../../common/feed-score";
import { temAcessoCompleto } from "../../common/paywall";
import { garantirQueCompra } from "../../common/quem-compra";

import type {
  CatalogItem,
  CatalogResponse,
  CatalogSort,
  FavoritosResponse,
  LojaPublicaResponse,
  SimilarVehicle,
  VehicleDetail,
  VehicleDetailResponse,
} from "@radar/types";

import { SafeUser } from "../auth/auth.service";

import { combinaComABusca, palavrasDaBusca, semAcento } from "../../common/busca";
import { PrismaService } from "../../prisma/prisma.service";
import { CatalogQueryDto } from "./dto/catalog-query.dto";

const DEFAULT_PAGE_SIZE = 40;
const MAX_PAGE_SIZE = 60;
/**
 * Vitrine pública: o que um comprador pode ver. Anúncio ACTIVE, carro não apagado e loja liberada pra vender e não
 * apagada. Quando o admin revoga a venda (stores.service.setSellingStatus), os carros da loja somem daqui na hora,
 * sem mexer nos anúncios; se ele liberar de novo, voltam sozinhos. Vale pra lista, prévia, detalhe e parecidos.
 */
const NA_VITRINE: Prisma.VehicleWhereInput = {
  deletedAt: null,
  listing: { is: { status: "ACTIVE" } },
  store: { is: { sellingStatus: "APPROVED", deletedAt: null } },
};
/** Oportunidade = preço 20%+ abaixo da FIPE (diff <= -20). */
const OPPORTUNITY_DIFF = -20;
/** Strip de oportunidades no topo: 15%+ abaixo. */
const OPP_STRIP_DIFF = -15;
const OPP_STRIP_LIMIT = 15;
/** Quantos cards o plano free vê nítidos no catálogo. */
const FREE_CATALOG_LIMIT = 3;
/** Fotos visíveis no plano free (galeria limitada). */
const FREE_PHOTO_LIMIT = 3;

/**
 * Entrega disponível = a loja tem freteiro cadastrado (10/12/2026, StoreService "FRETE"). A antiga
 * chave `delivery` do carro não vale mais (o cadastro nem pergunta).
 */
const FRETE_ATIVO = { kind: "FRETE", deletedAt: null } satisfies Prisma.StoreServiceWhereInput;

/** Campos do Vehicle + listing necessários para montar o card. */
const vehicleSelect = {
  id: true,
  brand: true,
  model: true,
  version: true,
  year: true,
  km: true,
  fuel: true,
  color: true,
  colorHex: true,
  category: true,
  city: true,
  state: true,
  price: true,
  fipe: true,
  photos: true,
  optionals: true,
  storeId: true,
  store: {
    select: { name: true, services: { where: FRETE_ATIVO, select: { id: true }, take: 1 } },
  },
  createdAt: true,
  listing: { select: { rankingScore: true, views: true, publishedAt: true } },
} satisfies Prisma.VehicleSelect;

type VehicleRow = Prisma.VehicleGetPayload<{ select: typeof vehicleSelect }>;

/** Os filtros que também são listas na tela do Radar. */
type FiltroDaTela = "marca" | "categoria" | "combustivel" | "cor";

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: SafeUser, query: CatalogQueryDto): Promise<CatalogResponse> {
    // Loja (lojista/funcionário) só vende: o Radar é do revendedor (common/quem-compra.ts).
    garantirQueCompra(user);
    // Premium ou cobrança desligada (common/paywall.ts): vê tudo.
    const premium = temAcessoCompleto(user.plan);
    const page = query.page && query.page > 0 ? query.page : 1;
    const pageSize = Math.min(
      query.pageSize && query.pageSize > 0 ? query.pageSize : DEFAULT_PAGE_SIZE,
      MAX_PAGE_SIZE,
    );

    // Busca o conjunto filtrado (sem paginar) para: contagem real pós-filtro
    // de opcionais/oportunidade, facetas e strip de oportunidades.
    // O volume do catálogo nesta fase é pequeno; quando crescer, migramos
    // contagem/facetas para queries agregadas dedicadas.
    const base = await this.prisma.vehicle.findMany({
      where: this.buildWhere(query),
      select: vehicleSelect,
    });
    // A busca (palavra por palavra, sem acento) e os filtros que são listas na tela (marca, categoria, combustível e
    // cor) entram aqui, em memória: cada lista é montada SEM o próprio filtro — senão, escolhida uma marca, as
    // outras sumiam e só dava pra trocar limpando (15/12/2026).
    const passa = this.filtrosDaTela(query);
    const combina = (v: VehicleRow, menos?: FiltroDaTela): boolean =>
      passa.every((f) => f.nome === menos || f.aceita(v));
    const all = base.filter((v) => combina(v));

    // Filtros que dependem de cálculo derivado (diff) ou de array (opcionais)
    // são aplicados em memória sobre o conjunto já reduzido pelo banco.
    const filtered = all.filter((v) => {
      const diff = this.calcDiff(v.price, v.fipe);
      if (query.opportunitiesOnly && diff > OPPORTUNITY_DIFF) return false;
      if (query.optionals && query.optionals.length > 0) {
        const set = new Set(v.optionals.map((o) => o.toLowerCase()));
        const hasAll = query.optionals.every((o) => set.has(o.toLowerCase()));
        if (!hasAll) return false;
      }
      return true;
    });

    // Free sempre ordena por Radar Score (os 3 melhores ficam nítidos).
    const sorted = this.sortRows(filtered, premium ? query.sort : "relevance");
    const total = sorted.length;
    // Free não tem paginação: vê só a 1ª página (3 nítidos + resto borrado).
    const effectivePage = premium ? page : 1;
    const totalPages = premium ? Math.max(1, Math.ceil(total / pageSize)) : 1;
    const start = (effectivePage - 1) * pageSize;
    const pageRows = sorted.slice(start, start + pageSize);

    const bemAbaixo = sorted.filter((v) => this.calcDiff(v.price, v.fipe) <= OPP_STRIP_DIFF);
    const oppRows = [...bemAbaixo]
      .sort((a, b) => this.calcDiff(a.price, a.fipe) - this.calcDiff(b.price, b.fipe))
      .slice(0, OPP_STRIP_LIMIT);
    // o coração cheio nos carros que o comprador salvou (14/12/2026), numa busca só
    const favs = await this.favoritosDoComprador(
      user,
      [...pageRows, ...oppRows].map((v) => v.id),
    );

    // No free, os primeiros FREE_CATALOG_LIMIT ficam liberados; o resto bloqueado.
    const items = pageRows.map((v, idx) => {
      const locked = !premium && idx >= FREE_CATALOG_LIMIT;
      return this.toItem(v, locked, favs.has(v.id));
    });

    const opportunities = oppRows.map((v) => this.toItem(v, false, favs.has(v.id)));

    const facets = this.buildFacets(all, {
      marca: base.filter((v) => combina(v, "marca")),
      categoria: base.filter((v) => combina(v, "categoria")),
      combustivel: base.filter((v) => combina(v, "combustivel")),
      cor: base.filter((v) => combina(v, "cor")),
    });
    // Estados e cidades com carro na vitrine, sem o filtro de local (senão, escolhido um estado,
    // a lista só mostraria ele): o site mostra as cidades do estado escolhido (10/12/2026).
    const locais = await this.prisma.vehicle.findMany({
      where: { ...NA_VITRINE },
      select: { city: true, state: true },
      distinct: ["state", "city"],
    });
    const cidadesPorEstado: Record<string, string[]> = {};
    for (const l of locais ?? []) {
      if (!l.state || !l.city) continue;
      (cidadesPorEstado[l.state] ??= []).push(l.city);
    }
    for (const uf of Object.keys(cidadesPorEstado)) cidadesPorEstado[uf]!.sort();
    facets.states = Object.keys(cidadesPorEstado).sort();
    facets.citiesByState = cidadesPorEstado;

    const lockedCount = items.filter((it) => it.locked).length;

    return {
      items,
      total,
      page: effectivePage,
      pageSize,
      totalPages,
      premium,
      lockedCount,
      facets,
      opportunities,
      // a faixa leva até OPP_STRIP_LIMIT carros; o número do topo ("N bem abaixo da FIPE") é o de todos
      opportunitiesTotal: bemAbaixo.length,
    };
  }

  /** A busca e os filtros que também são listas na tela, conferidos em memória (ver list). */
  private filtrosDaTela(
    query: CatalogQueryDto,
  ): { nome: FiltroDaTela | "busca"; aceita: (v: VehicleRow) => boolean }[] {
    const palavras = palavrasDaBusca(query.q);
    const igual = (a: string, b: string): boolean => semAcento(a) === semAcento(b);
    const { brand, category, fuel, color } = query;
    return [
      {
        nome: "busca",
        aceita: (v) =>
          combinaComABusca(palavras, `${v.brand} ${v.model} ${v.version ?? ""} ${v.year}`),
      },
      { nome: "marca", aceita: (v) => !brand || igual(v.brand, brand) },
      { nome: "categoria", aceita: (v) => !category || igual(v.category, category) },
      { nome: "combustivel", aceita: (v) => !fuel || igual(v.fuel, fuel) },
      { nome: "cor", aceita: (v) => !color || igual(v.color, color) },
    ];
  }

  /** WHERE do Prisma: a vitrine pública (NA_VITRINE) + filtros diretos (os das listas ficam em filtrosDaTela). */
  private buildWhere(query: CatalogQueryDto): Prisma.VehicleWhereInput {
    const and: Prisma.VehicleWhereInput[] = [NA_VITRINE];

    if (query.city) and.push({ city: { equals: query.city, mode: "insensitive" } });
    if (query.state) and.push({ state: { equals: query.state, mode: "insensitive" } });
    if (query.loja) and.push({ storeId: query.loja });
    if (query.delivery === true) and.push({ store: { services: { some: FRETE_ATIVO } } });
    if (query.delivery === false) and.push({ store: { services: { none: FRETE_ATIVO } } });
    if (query.priceMin !== undefined) and.push({ price: { gte: query.priceMin } });
    if (query.priceMax !== undefined) and.push({ price: { lte: query.priceMax } });
    if (query.yearMin !== undefined) and.push({ year: { gte: query.yearMin } });
    if (query.yearMax !== undefined) and.push({ year: { lte: query.yearMax } });
    if (query.kmMax !== undefined) and.push({ km: { lte: query.kmMax } });

    return { AND: and };
  }

  /** Ordenação em memória (espelha buildOrderBy) — necessária por causa do diff. */
  private sortRows(rows: VehicleRow[], sort?: CatalogSort): VehicleRow[] {
    const now = new Date();
    // Relevância democrática: recência domina, Radar Score modula.
    const feed = (v: VehicleRow) =>
      computeFeedScore({
        rankingScore: v.listing?.rankingScore ?? 0,
        publishedAt: v.listing?.publishedAt ?? null,
        createdAt: v.createdAt,
        now,
      });
    // Data de publicação efetiva (cai para createdAt quando ausente).
    const publishedAt = (v: VehicleRow) => (v.listing?.publishedAt ?? v.createdAt).getTime();
    const cmp: Record<CatalogSort, (a: VehicleRow, b: VehicleRow) => number> = {
      price_asc: (a, b) => a.price - b.price,
      price_desc: (a, b) => b.price - a.price,
      recent: (a, b) => publishedAt(b) - publishedAt(a),
      relevance: (a, b) => feed(b) - feed(a),
    };
    const fn = cmp[sort ?? "relevance"] ?? cmp.relevance;
    // empate (mesmo preço, mesma nota) desempata pelo id: sem isto a ordem podia mudar entre a página 1 e a 2, e um
    // carro repetia enquanto outro sumia
    return [...rows].sort((a, b) => fn(a, b) || a.id.localeCompare(b.id));
  }

  /**
   * Facetas a partir do conjunto filtrado (antes de opcionais/opp). As listas que também são filtro usam o conjunto
   * sem o próprio filtro (`semProprio`), pra dar pra trocar de marca sem limpar tudo.
   */
  private buildFacets(
    rows: VehicleRow[],
    semProprio: Record<FiltroDaTela, VehicleRow[]>,
  ): CatalogResponse["facets"] {
    const brandCount = new Map<string, number>();
    const categories = new Set<string>();
    const fuels = new Set<string>();
    const cities = new Set<string>();
    const colors = new Map<string, string | null>();
    const optionals = new Set<string>();

    for (const v of semProprio.marca) brandCount.set(v.brand, (brandCount.get(v.brand) ?? 0) + 1);
    for (const v of semProprio.categoria) if (v.category) categories.add(v.category);
    for (const v of semProprio.combustivel) if (v.fuel) fuels.add(v.fuel);
    for (const v of semProprio.cor)
      if (v.color && !colors.has(v.color)) colors.set(v.color, v.colorHex);
    for (const v of rows) {
      if (v.city) cities.add(v.city);
      for (const o of v.optionals) optionals.add(o);
    }

    return {
      brands: [...brandCount.entries()]
        .map(([brand, count]) => ({ brand, count }))
        .sort((a, b) => a.brand.localeCompare(b.brand)),
      categories: [...categories].sort(),
      fuels: [...fuels].sort(),
      cities: [...cities].sort(),
      // preenchidos no list() com uma busca própria (sem o filtro de local)
      states: [],
      citiesByState: {},
      colors: [...colors.entries()].map(([name, hex]) => ({ name, hex })),
      optionals: [...optionals].sort(),
    };
  }

  /** Diferença % vs FIPE. Negativo = abaixo da FIPE. Arredondado. */
  private calcDiff(price: number, fipe: number): number {
    if (!fipe || fipe <= 0) return 0;
    return Math.round(((price - fipe) / fipe) * 100);
  }

  /**
   * Detalhe público de um veículo (ACTIVE). Condiciona dados ao plano:
   * FREE recebe galeria limitada e sem vendedor/insights; premium recebe tudo.
   * Incrementa o contador de views (best-effort).
   */
  /**
   * Preview publico (sem auth) de um veiculo — dados nao-sensiveis para o card
   * de compartilhamento (Open Graph no WhatsApp). NAO inclui contato/seller.
   * 404 se o veiculo nao existir ou nao estiver no ar (antes vinha 200 vazio).
   */
  async preview(id: string): Promise<{
    id: string;
    brand: string;
    model: string;
    year: number;
    km: number;
    transm: string;
    fuel: string;
    price: number;
    fipe: number;
    city: string;
    state: string;
    coverPhoto: string | null;
  }> {
    const v = await this.prisma.vehicle.findFirst({
      where: { id, ...NA_VITRINE },
      select: {
        id: true,
        brand: true,
        model: true,
        year: true,
        km: true,
        transm: true,
        fuel: true,
        price: true,
        fipe: true,
        city: true,
        state: true,
        photos: true,
      },
    });
    if (!v) {
      throw new NotFoundException({
        code: "VEHICLE_NOT_FOUND",
        message: "Esse carro não está mais no ar.",
      });
    }
    return {
      id: v.id,
      brand: v.brand,
      model: v.model,
      year: v.year,
      km: v.km,
      transm: v.transm,
      fuel: v.fuel,
      price: v.price,
      fipe: v.fipe,
      city: v.city,
      state: v.state,
      coverPhoto: v.photos[0] ?? null,
    };
  }

  /**
   * A loja como o comprador vê (página "Carros da loja", 10/12/2026, desenho "A · Faixa preta"): nome,
   * selos, avaliação, desde quando, quantos carros no ar, o WhatsApp e os freteiros. Só loja liberada
   * pra vender; o contato segue a mesma regra do contato da página do carro (temAcessoCompleto). Os
   * carros vêm do list() com ?loja=<id>.
   */
  async loja(user: SafeUser, storeId: string): Promise<LojaPublicaResponse> {
    garantirQueCompra(user);
    const premium = temAcessoCompleto(user.plan);
    const s = await this.prisma.store.findFirst({
      where: { id: storeId, sellingStatus: "APPROVED", deletedAt: null },
      select: {
        id: true,
        name: true,
        initials: true,
        city: true,
        state: true,
        since: true,
        rating: true,
        reviews: true,
        verified: true,
        logoUrl: true,
        whatsapp: true,
        services: {
          where: FRETE_ATIVO,
          select: { name: true, whatsapp: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!s) {
      throw new NotFoundException({
        code: "STORE_NOT_FOUND",
        message: "Loja não encontrada ou fora do ar.",
      });
    }
    const carrosNoAr = await this.prisma.vehicle.count({ where: { storeId: s.id, ...NA_VITRINE } });
    return {
      loja: {
        id: s.id,
        name: s.name,
        initials: s.initials,
        city: s.city,
        state: s.state,
        since: s.since,
        rating: s.rating,
        reviews: s.reviews,
        verified: s.verified,
        logoUrl: s.logoUrl,
        whatsapp: premium ? (s.whatsapp ?? null) : null,
        delivery: s.services.length > 0,
        fretes: premium ? s.services.map((f) => ({ name: f.name, whatsapp: f.whatsapp })) : [],
        carrosNoAr,
      },
    };
  }

  async detail(user: SafeUser, id: string): Promise<VehicleDetailResponse> {
    // O dono da loja abre o próprio anúncio "como o comprador vê" (09/12/2026), em qualquer situação
    // (no ar, aguardando, pausado, vendido), sem contar visualização, sem parecidos e sem virar
    // interessado. Carro de outra loja continua fora (loja só vende). O funcionário não abre: só o dono
    // vê o preço de venda.
    // o gestor (11/12/2026) abre os carros da loja como o dono
    const souDono = (user.role === "lojista" || user.role === "gestor") && !!user.storeId;
    if (!souDono) garantirQueCompra(user);
    const v = await this.prisma.vehicle.findFirst({
      where: souDono ? { id, storeId: user.storeId!, deletedAt: null } : { id, ...NA_VITRINE },
      select: {
        id: true,
        brand: true,
        model: true,
        version: true,
        year: true,
        yearModel: true,
        km: true,
        fuel: true,
        transm: true,
        color: true,
        colorHex: true,
        plate: true,
        category: true,
        price: true,
        fipe: true,
        city: true,
        state: true,
        optionals: true,
        obs: true,
        // a Avaliação (os gastos do carro) aparece na página do carro (10/12/2026)
        expensesNote: true,
        singleOwner: true,
        dealerServiceKm: true,
        photos: true,
        storeId: true,
        store: {
          select: {
            services: {
              where: FRETE_ATIVO,
              select: { name: true, whatsapp: true },
              orderBy: { createdAt: "asc" },
            },
            name: true,
            initials: true,
            phone: true,
            whatsapp: true,
            city: true,
            state: true,
            since: true,
            rating: true,
            reviews: true,
            verified: true,
            logoUrl: true,
          },
        },
        listing: { select: { status: true, rankingScore: true, views: true } },
      },
    });

    if (!v) {
      throw new NotFoundException({
        code: "VEHICLE_NOT_FOUND",
        message: "Veículo não encontrado ou indisponível.",
      });
    }

    // Premium ou cobrança desligada (common/paywall.ts): vê tudo.
    const premium = temAcessoCompleto(user.plan);

    // Incrementa views (best-effort: falha não derruba a página). Esperado, não solto: na Vercel a gravação
    // solta congelava junto com a cópia da API e travava a ligação com o banco (09/12/2026).
    if (!souDono) {
      await this.prisma.listing
        .update({ where: { vehicleId: id }, data: { views: { increment: 1 } } })
        .catch(() => undefined);
    }

    // Galeria: FREE recebe só as primeiras N fotos; premium recebe todas.
    const photoCount = v.photos.length;
    const photos = premium ? v.photos : v.photos.slice(0, FREE_PHOTO_LIMIT);

    // Similares: outros da vitrine, ordenados por maior desconto (diff asc).
    const similarRows = souDono
      ? []
      : await this.prisma.vehicle.findMany({
          where: {
            id: { not: id },
            ...NA_VITRINE,
          },
          select: {
            id: true,
            brand: true,
            model: true,
            version: true,
            year: true,
            km: true,
            price: true,
            fipe: true,
            city: true,
            state: true,
            photos: true,
          },
          // os mais novos primeiro, com folga: "Outras oportunidades" escolhe os maiores descontos entre eles
          // (eram 24 carros em ordem nenhuma)
          orderBy: { listing: { publishedAt: "desc" } },
          take: 200,
        });

    const similarFull = similarRows
      .map((s) => ({
        id: s.id,
        brand: s.brand,
        model: s.model,
        version: s.version,
        year: s.year,
        km: s.km,
        price: s.price,
        fipe: s.fipe,
        diff: this.calcDiff(s.price, s.fipe),
        city: s.city,
        state: s.state,
        coverPhoto: s.photos[0] ?? null,
      }))
      .sort((a, b) => a.diff - b.diff)
      .slice(0, 4);

    // No free, os similares ficam bloqueados (gancho de upgrade): mandamos só
    // a foto (borrada no front) e nada de id/preço/marca reais.
    const similar: SimilarVehicle[] = similarFull.map((s) =>
      premium
        ? { ...s, locked: false }
        : {
            id: "",
            brand: "",
            model: "",
            version: "",
            year: 0,
            km: 0,
            price: 0,
            fipe: 0,
            diff: 0,
            city: "",
            state: "",
            coverPhoto: s.coverPhoto,
            locked: true,
          },
    );

    // o coração da página do carro (14/12/2026): só o comprador tem Favoritos
    const favoritado = souDono ? false : (await this.favoritosDoComprador(user, [v.id])).has(v.id);

    const detail: VehicleDetail = {
      id: v.id,
      storeId: v.storeId,
      storeName: v.store.name,
      brand: v.brand,
      model: v.model,
      version: v.version,
      year: v.year,
      yearModel: v.yearModel,
      km: v.km,
      fuel: v.fuel,
      transm: v.transm,
      color: v.color,
      colorHex: v.colorHex,
      plate: v.plate,
      category: v.category,
      price: v.price,
      fipe: v.fipe,
      diff: this.calcDiff(v.price, v.fipe),
      city: v.city,
      state: v.state,
      optionals: v.optionals,
      obs: v.obs,
      expensesNote: v.expensesNote ?? null,
      // ficha (12/12/2026)
      singleOwner: v.singleOwner,
      dealerServiceKm: v.dealerServiceKm ?? null,
      delivery: v.store.services.length > 0,
      // os freteiros da loja: o comprador abre o WhatsApp deles na "Entrega disponível" (10/12/2026)
      fretes: premium ? v.store.services.map((s) => ({ name: s.name, whatsapp: s.whatsapp })) : [],
      status: v.listing?.status ?? "ACTIVE",
      souDono,
      favoritado,
      photos,
      photoCount,
      premium,
      freePhotoLimit: FREE_PHOTO_LIMIT,
      seller: premium
        ? {
            name: v.store?.name ?? "",
            initials: v.store?.initials ?? "",
            city: v.store?.city ?? "",
            state: v.store?.state ?? "",
            phone: v.store?.phone ?? "",
            whatsapp: v.store?.whatsapp ?? null,
            since: v.store?.since ?? 0,
            rating: v.store?.rating ?? 0,
            reviews: v.store?.reviews ?? 0,
            verified: v.store?.verified ?? false,
            logoUrl: v.store?.logoUrl ?? null,
          }
        : null,
      insights: premium
        ? {
            views: v.listing?.views ?? 0,
            rankingScore: v.listing?.rankingScore ?? 0,
          }
        : null,
      similar,
    };

    return { vehicle: detail };
  }

  /**
   * Os carros que o comprador salvou nos Favoritos (14/12/2026), o mexido por último primeiro. Só vêm
   * os que ainda estão no ar (NA_VITRINE); os que saíram (vendidos, pausados, excluídos) só contam em
   * `sairam`. O favorito mora no Lead do comprador (favorited) — o mesmo que já soma pontos pra loja.
   */
  async favoritos(user: SafeUser): Promise<FavoritosResponse> {
    garantirQueCompra(user);
    if (user.role !== UserRole.revendedor) return { items: [], sairam: 0 };
    const salvos = await this.prisma.lead.findMany({
      where: { visitorId: user.id, favorited: true, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      select: { listing: { select: { vehicleId: true } } },
    });
    const ids = [...new Set(salvos.map((s) => s.listing.vehicleId))];
    if (ids.length === 0) return { items: [], sairam: 0 };
    const rows = await this.prisma.vehicle.findMany({
      where: { id: { in: ids }, ...NA_VITRINE },
      select: vehicleSelect,
    });
    const porId = new Map(rows.map((r) => [r.id, r]));
    const noAr = ids.map((id) => porId.get(id)).filter((r): r is VehicleRow => r !== undefined);
    const premium = temAcessoCompleto(user.plan);
    const items = noAr.map((v, idx) => this.toItem(v, !premium && idx >= FREE_CATALOG_LIMIT, true));
    return { items, sairam: ids.length - noAr.length };
  }

  /** Quais destes carros o comprador salvou nos Favoritos (uma busca só). Loja e admin: nenhum. */
  private async favoritosDoComprador(user: SafeUser, vehicleIds: string[]): Promise<Set<string>> {
    if (user.role !== UserRole.revendedor || vehicleIds.length === 0) return new Set();
    const salvos = await this.prisma.lead.findMany({
      where: {
        visitorId: user.id,
        favorited: true,
        deletedAt: null,
        listing: { vehicleId: { in: vehicleIds } },
      },
      select: { listing: { select: { vehicleId: true } } },
    });
    return new Set(salvos.map((s) => s.listing.vehicleId));
  }

  private toItem(v: VehicleRow, locked = false, favoritado = false): CatalogItem {
    // Card bloqueado (free): não enviamos dados sensíveis reais — o blur é UX,
    // mas os dados nem saem do backend (regra de ouro do paywall).
    if (locked) {
      return {
        id: "",
        brand: "",
        model: "",
        version: "",
        year: 0,
        km: 0,
        fuel: "",
        color: "",
        colorHex: null,
        category: "",
        city: "",
        state: "",
        price: 0,
        fipe: 0,
        diff: 0,
        delivery: false,
        coverPhoto: v.photos[0] ?? null,
        photoCount: v.photos.length,
        rankingScore: 0,
        views: 0,
        storeId: "",
        storeName: "",
        locked: true,
        favoritado: false,
      };
    }
    return {
      id: v.id,
      brand: v.brand,
      model: v.model,
      version: v.version,
      year: v.year,
      km: v.km,
      fuel: v.fuel,
      color: v.color,
      colorHex: v.colorHex,
      category: v.category,
      city: v.city,
      state: v.state,
      price: v.price,
      fipe: v.fipe,
      diff: this.calcDiff(v.price, v.fipe),
      delivery: (v.store?.services?.length ?? 0) > 0,
      coverPhoto: v.photos[0] ?? null,
      photoCount: v.photos.length,
      rankingScore: v.listing?.rankingScore ?? 0,
      views: v.listing?.views ?? 0,
      storeId: v.storeId,
      storeName: v.store?.name ?? "",
      locked: false,
      favoritado,
    };
  }
}
