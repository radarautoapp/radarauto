/**
 * VehiclesService
 *
 * Cria veículos (Vehicle + Listing) a partir do wizard.
 *
 * Regras:
 *  - Usuário precisa ter storeId (revendedor sem loja não cadastra).
 *  - Fotos: upload pro bucket "vehicles" (Supabase), normalizadas com sharp
 *    (canvas 4:3, otimizadas em webp).
 *  - Aprovação por role (Regra 3.4):
 *      funcionario → Listing PENDING (aguarda o dono ou o gestor aprovar)
 *      lojista/gestor/admin → Listing ACTIVE direto
 *  - Vehicle + Listing criados em transação.
 *  - Preço e FIPE em centavos.
 *  - Quem vê e mexe (10/12/2026, common/quem-mexe-no-carro.ts): o lojista, todos os carros da loja; o
 *    funcionário, só os que ele cadastrou (Listing.createdById) — na lista, na edição, em pausar/vender/excluir.
 *  - Cadastro sem Categoria e sem Local (10/12/2026): o local é sempre o da loja (localDaLoja, no cadastro e
 *    na edição); a categoria sai do nome do modelo da FIPE (categoriaPeloModelo) ou fica vazia.
 *  - Avaliação (10/12/2026): `expensesNote`, os gastos do carro em texto livre; vai na edição e
 *    na página do carro (catalog.service); a lista de Meus veículos não manda.
 */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  Inject,
  Injectable,
  Logger,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";

import { SafeUser } from "../auth/auth.service";

import { computeRankingScore } from "../../common/ranking";
import { abrirImagem } from "../../common/imagem/abrir-imagem";
import { listingExpiresAt } from "../../common/listing-ttl";
import { ehDaLoja, mandaComoDono } from "../../common/papeis-da-loja";
import { filtroDosCarrosQueVe, garantirQuePodeMexer } from "../../common/quem-mexe-no-carro";
import { travar } from "../../common/trava";

import { PrismaService } from "../../prisma/prisma.service";
import { IStorageService, STORAGE_SERVICE } from "../storage/storage.interface";
import { categoriaPeloModelo } from "./categoria-pelo-modelo";
import { CreateVehicleDto } from "./dto/create-vehicle.dto";
import { UpdateVehicleDto } from "./dto/update-vehicle.dto";

const VEHICLES_BUCKET = "vehicles";
/** Até 30 fotos por carro (era 8 até 12/12/2026). */
const MAX_PHOTOS = 30;
/** Fotos por envio no POST /vehicles/photos: cada envio cabe nos 4,5 MB da Vercel. */
const FOTOS_POR_ENVIO = 6;
const PHOTO_WIDTH = 1280;
const PHOTO_HEIGHT = 960; // 4:3

interface UploadedPhoto {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}

@Injectable()
export class VehiclesService {
  private readonly logger = new Logger(VehiclesService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: IStorageService,
  ) {}

  /**
   * Exige que a loja esteja aprovada para vender (sellingStatus === APPROVED).
   * Loja nova comeca como NONE; pede aprovacao via POST /stores/me/request-selling.
   */
  /** Dono, gestor (11/12/2026) e admin cuidam do preço de venda; o funcionário só vê e edita o preço do cliente. */
  private cuidaDoPrecoDeVenda(user: SafeUser): boolean {
    return mandaComoDono(user.role);
  }

  /**
   * Os dois preços de um cadastro novo (09/12/2026). Funcionário: manda o preço do cliente (o site antigo
   * mandava em `price`); o de venda fica provisório com o mesmo valor até o dono publicar (approve), e
   * enquanto isso o carro não aparece pra comprador nenhum. Dono: o de venda é obrigatório; o do cliente,
   * se não vier, fica igual ao de venda.
   */
  private precosDoCadastro(
    user: SafeUser,
    dto: { price?: number; clientPrice?: number },
  ): { venda: number; cliente: number } {
    if (!this.cuidaDoPrecoDeVenda(user)) {
      const cliente = dto.clientPrice ?? dto.price;
      if (!cliente) {
        throw new BadRequestException({
          code: "CLIENT_PRICE_REQUIRED",
          message: "Informe o preço do cliente.",
        });
      }
      return { venda: cliente, cliente };
    }
    if (!dto.price) {
      throw new BadRequestException({
        code: "SALE_PRICE_REQUIRED",
        message: "Informe o preço de venda.",
      });
    }
    return { venda: dto.price, cliente: dto.clientPrice ?? dto.price };
  }

  /**
   * Os dois preços numa edição. Funcionário: só muda o do cliente; o de venda acompanha só enquanto o
   * carro espera o dono publicar (é o provisório). Dono: muda os dois (o que vier).
   */
  private precosDaEdicao(
    user: SafeUser,
    dto: { price?: number; clientPrice?: number },
    atual: { price: number; clientPrice: number | null; listing: { status: string } | null },
  ): { venda: number; cliente: number } {
    if (!this.cuidaDoPrecoDeVenda(user)) {
      const cliente = dto.clientPrice ?? dto.price ?? atual.clientPrice ?? atual.price;
      const aguardando = atual.listing?.status === "PENDING";
      return { venda: aguardando ? cliente : atual.price, cliente };
    }
    return {
      venda: dto.price ?? atual.price,
      cliente: dto.clientPrice ?? atual.clientPrice ?? dto.price ?? atual.price,
    };
  }

  /** O local do carro é o da loja (10/12/2026): cidade e UF vêm do cadastro da loja, não do formulário. */
  private async localDaLoja(storeId: string): Promise<{ city: string; state: string }> {
    const loja = await this.prisma.store.findUnique({
      where: { id: storeId },
      select: { city: true, state: true },
    });
    if (!loja?.city || !loja.state) {
      throw new BadRequestException({
        code: "STORE_LOCATION_MISSING",
        message: "A loja está sem cidade cadastrada. Fale com o suporte.",
      });
    }
    return { city: loja.city, state: loja.state };
  }

  private async assertCanSell(storeId: string): Promise<void> {
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
      select: { sellingStatus: true },
    });
    if (!store || store.sellingStatus !== "APPROVED") {
      throw new ForbiddenException({
        code: "SELLING_NOT_APPROVED",
        message: "Sua loja ainda não está aprovada para vender veículos.",
      });
    }
  }

  async create(user: SafeUser, dto: CreateVehicleDto, photos: UploadedPhoto[]) {
    if (!user.storeId) {
      throw new ForbiddenException({
        code: "NO_STORE",
        message: "Você precisa ter uma loja para cadastrar veículos.",
      });
    }
    await this.assertCanSell(user.storeId);
    const local = await this.localDaLoja(user.storeId);
    const precos = this.precosDoCadastro(user, dto);

    // as fotos que já subiram pelo POST /vehicles/photos (até 30, em lotes; 12/12/2026) vêm primeiro, na ordem
    // do anúncio; arquivos neste mesmo envio (o jeito antigo) entram depois
    const jaEnviadas = dto.photoUrls ?? [];
    for (const url of jaEnviadas) this.garantirFotoDaLoja(url, user.storeId!);
    const arquivos = photos ?? [];
    const totalDeFotos = jaEnviadas.length + arquivos.length;
    if (totalDeFotos === 0) {
      throw new BadRequestException({
        code: "PHOTOS_REQUIRED",
        message: "Adicione pelo menos uma foto do veículo.",
      });
    }
    if (totalDeFotos > MAX_PHOTOS) {
      throw new BadRequestException({
        code: "TOO_MANY_PHOTOS",
        message: `Máximo de ${MAX_PHOTOS} fotos por veículo.`,
      });
    }

    // 1. Processa + sobe os arquivos que vieram neste envio (na ordem recebida)
    const vehicleId = randomUUID();
    const photoUrls: string[] = [...jaEnviadas];

    for (let i = 0; i < arquivos.length; i++) {
      const processed = await this.processPhoto(arquivos[i]!.buffer);
      const key = `${user.storeId}/${vehicleId}/${i}-${Date.now()}.webp`;
      const { url } = await this.storage.upload({
        key,
        buffer: processed,
        contentType: "image/webp",
        bucket: VEHICLES_BUCKET,
      });
      photoUrls.push(url);
    }

    // 2. Status do listing por role
    // dono, gestor e admin publicam direto; o funcionário manda pra aprovação
    const isStaff = mandaComoDono(user.role);
    const listingStatus = isStaff ? "ACTIVE" : "PENDING";
    const now = new Date();

    // 3. Cria Vehicle + Listing em transação
    const result = await this.prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.create({
        data: {
          id: vehicleId,
          brand: dto.brand,
          model: dto.model,
          version: dto.version,
          year: dto.year,
          yearModel: dto.yearModel,
          km: dto.km,
          fuel: dto.fuel,
          transm: dto.transm,
          color: dto.color,
          colorHex: dto.colorHex,
          plate: dto.plate ?? null,
          category: dto.category?.trim() || categoriaPeloModelo(dto.model),
          price: precos.venda,
          clientPrice: precos.cliente,
          fipe: dto.fipe,
          city: local.city,
          state: local.state,
          optionals: dto.optionals ?? [],
          obs: dto.obs ?? null,
          expensesNote: dto.expensesNote?.trim() || null,
          photos: photoUrls,
          delivery: dto.delivery ?? false,
          singleOwner: dto.singleOwner ?? false,
          dealerServiceKm: dto.dealerServiceKm ?? null,
          storeId: user.storeId!,
        },
      });

      const rankingScore = computeRankingScore({
        price: vehicle.price,
        fipe: vehicle.fipe,
        views: 0,
        favorites: 0,
        photoCount: vehicle.photos.length,
        hasObs: !!vehicle.obs,
        year: vehicle.year,
        km: vehicle.km,
        publishedAt: isStaff ? now : null,
        now,
      });

      const listing = await tx.listing.create({
        data: {
          vehicleId: vehicle.id,
          status: listingStatus,
          rankingScore,
          createdById: user.id,
          // carro novo entra no topo de Meus veículos (12/12/2026)
          bumpedAt: now,
          ...(isStaff
            ? {
                approvedById: user.id,
                approvedAt: now,
                publishedAt: now,
                expiresAt: listingExpiresAt(now),
              }
            : {}),
        },
      });

      return { vehicle, listing };
    });

    this.logger.log({
      msg: "vehicle.created",
      vehicleId: result.vehicle.id,
      status: listingStatus,
      photos: photoUrls.length,
      by: user.id,
    });

    return {
      id: result.vehicle.id,
      status: result.listing.status,
      photos: photoUrls,
    };
  }

  /**
   * Lista os veículos da loja do usuário: o lojista vê todos; o funcionário, só os que ele cadastrou
   * (10/12/2026). Inclui status do listing e foto de capa.
   */
  async list(user: SafeUser) {
    // Só o dono da loja vê o preço de venda; o funcionário recebe só o do cliente (09/12/2026).
    const vePrecoDeVenda = this.cuidaDoPrecoDeVenda(user);
    if (!user.storeId) {
      throw new ForbiddenException({
        code: "NO_STORE",
        message: "Você não tem uma loja associada.",
      });
    }

    const vehicles = await this.prisma.vehicle.findMany({
      where: { storeId: user.storeId, deletedAt: null, ...filtroDosCarrosQueVe(user) },
      include: {
        listing: {
          select: {
            status: true,
            views: true,
            favorites: true,
            expiresAt: true,
            createdBy: { select: { name: true } },
          },
        },
      },
      // quem voltou pro topo por último primeiro: criar, ativar, tirar da pausa, aprovar ou salvar no ar (12/12/2026)
      orderBy: [{ listing: { bumpedAt: { sort: "desc", nulls: "last" } } }, { createdAt: "desc" }],
    });

    return vehicles.map((v) => {
      const status = v.listing?.status ?? "DRAFT";
      return {
        id: v.id,
        brand: v.brand,
        model: v.model,
        version: v.version,
        year: v.year,
        yearModel: v.yearModel,
        km: v.km,
        color: v.color,
        price: vePrecoDeVenda ? v.price : null,
        clientPrice: v.clientPrice ?? null,
        fipe: v.fipe,
        city: v.city,
        state: v.state,
        coverPhoto: v.photos[0] ?? null,
        photoCount: v.photos.length,
        delivery: v.delivery,
        // a ficha toda, pra mensagem do WhatsApp do card (14/12/2026)
        transm: v.transm,
        fuel: v.fuel,
        singleOwner: v.singleOwner,
        dealerServiceKm: v.dealerServiceKm ?? null,
        optionals: v.optionals,
        expensesNote: v.expensesNote ?? null,
        obs: v.obs ?? null,
        status,
        views: v.listing?.views ?? 0,
        favorites: v.listing?.favorites ?? 0,
        createdByName: v.listing?.createdBy?.name ?? "—",
        pendingApproval: status === "PENDING",
        createdAt: v.createdAt.toISOString(),
        expiresAt: v.listing?.expiresAt ? v.listing.expiresAt.toISOString() : null,
      };
    });
  }

  /**
   * Aprova um veículo PENDING → ACTIVE. Só o lojista (dono) da loja pode.
   */
  async approve(user: SafeUser, vehicleId: string, dto: { price: number }) {
    if (!mandaComoDono(user.role)) {
      throw new ForbiddenException({
        code: "NOT_ALLOWED",
        message: "Apenas o dono da loja ou o gestor pode aprovar veículos.",
      });
    }

    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, deletedAt: null },
      include: { listing: true },
    });

    if (!vehicle || !vehicle.listing) {
      throw new NotFoundException({
        code: "VEHICLE_NOT_FOUND",
        message: "Veículo não encontrado.",
      });
    }

    if (vehicle.storeId !== user.storeId) {
      throw new ForbiddenException({
        code: "NOT_YOUR_STORE",
        message: "Esse veículo não é da sua loja.",
      });
    }

    if (vehicle.listing.status !== "PENDING") {
      throw new ForbiddenException({
        code: "NOT_PENDING",
        message: "Esse veículo não está aguardando aprovação.",
      });
    }

    // Aprovar põe no ar: a loja precisa estar liberada pra vender (o admin pode ter revogado).
    await this.assertCanSell(vehicle.storeId);

    const now = new Date();
    const publishedAt = vehicle.listing.publishedAt ?? now;
    const rankingScore = computeRankingScore({
      price: dto.price,
      fipe: vehicle.fipe,
      views: vehicle.listing.views,
      favorites: vehicle.listing.favorites,
      photoCount: vehicle.photos.length,
      hasObs: !!vehicle.obs,
      year: vehicle.year,
      km: vehicle.km,
      publishedAt,
      now,
    });
    const listingId = vehicle.listing.id;
    await this.prisma.$transaction(async (tx) => {
      // um de cada vez neste carro (common/trava.ts): o negociador salvando no mesmo instante punha no ar o preço do
      // cliente por cima do de venda, e dois donos aprovando juntos gravavam um preço por cima do outro (15/12/2026)
      await travar(tx, `carro:${vehicle.id}`);
      const { count } = await tx.listing.updateMany({
        where: { id: listingId, status: "PENDING" },
        data: {
          status: "ACTIVE",
          approvedById: user.id,
          approvedAt: now,
          publishedAt,
          expiresAt: listingExpiresAt(now),
          rankingScore,
          bumpedAt: now,
        },
      });
      if (count === 0) {
        throw new ForbiddenException({
          code: "NOT_PENDING",
          message: "Esse veículo não está aguardando aprovação.",
        });
      }
      // O preço que veio do funcionário é o do cliente; o de venda (o que o comprador vê) é este (09/12/2026).
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { price: dto.price, clientPrice: vehicle.clientPrice ?? vehicle.price },
      });
    });

    this.logger.log({
      msg: "vehicle.approved",
      vehicleId,
      by: user.id,
    });

    return { id: vehicleId, status: "ACTIVE" as const };
  }

  /**
   * Carrega um veículo da loja para edição (lojista: qualquer um da loja; funcionário: só os que ele
   * cadastrou). Retorna todos os campos + as URLs das fotos atuais.
   */
  async findOneForEdit(user: SafeUser, vehicleId: string) {
    const v = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, deletedAt: null },
      include: { listing: { select: { status: true, createdById: true } } },
    });

    if (!v) {
      throw new NotFoundException({
        code: "VEHICLE_NOT_FOUND",
        message: "Veículo não encontrado.",
      });
    }
    garantirQuePodeMexer(user, v, "Você não tem permissão para editar este veículo.");

    return {
      id: v.id,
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
      // só o dono da loja recebe o preço de venda (09/12/2026)
      price: this.cuidaDoPrecoDeVenda(user) ? v.price : null,
      clientPrice: v.clientPrice ?? null,
      fipe: v.fipe,
      city: v.city,
      state: v.state,
      optionals: v.optionals,
      obs: v.obs,
      expensesNote: v.expensesNote ?? null,
      delivery: v.delivery,
      singleOwner: v.singleOwner,
      dealerServiceKm: v.dealerServiceKm ?? null,
      photos: v.photos,
      status: v.listing?.status ?? "DRAFT",
    };
  }

  /**
   * Atualiza um veículo da loja (lojista: qualquer um; funcionário: só os dele). As fotos seguem `photoOrder`:
   * cada item é uma URL existente (manter) ou "new:N" (arquivo novo na posição
   * N de `newPhotos`). Sobe as novas, remonta o array final e recalcula o score.
   */
  async update(
    user: SafeUser,
    vehicleId: string,
    dto: UpdateVehicleDto,
    newPhotos: UploadedPhoto[],
  ) {
    const existing = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, deletedAt: null },
      include: { listing: true },
    });

    if (!existing) {
      throw new NotFoundException({
        code: "VEHICLE_NOT_FOUND",
        message: "Veículo não encontrado.",
      });
    }
    garantirQuePodeMexer(user, existing, "Você não tem permissão para editar este veículo.");
    await this.assertCanSell(user.storeId!);
    const local = await this.localDaLoja(existing.storeId);

    // Monta o array final de fotos a partir do photoOrder.
    const currentUrls = new Set(existing.photos);
    const finalPhotos: string[] = [];
    // Sobe as fotos novas sob demanda (cache por índice N).
    const uploadedNew = new Map<number, string>();

    for (const item of dto.photoOrder) {
      if (item.startsWith("new:")) {
        const idx = Number(item.slice(4));
        if (!Number.isInteger(idx) || idx < 0 || idx >= newPhotos.length) {
          throw new BadRequestException({
            code: "INVALID_PHOTO_REF",
            message: "Referência de foto nova inválida.",
          });
        }
        let url = uploadedNew.get(idx);
        if (!url) {
          const processed = await this.processPhoto(newPhotos[idx]!.buffer);
          const key = `${existing.storeId}/${existing.id}/${idx}-${Date.now()}.webp`;
          const res = await this.storage.upload({
            key,
            buffer: processed,
            contentType: "image/webp",
            bucket: VEHICLES_BUCKET,
          });
          url = res.url;
          uploadedNew.set(idx, url);
        }
        finalPhotos.push(url);
      } else {
        // URL: a que o carro já tinha, ou uma que acabou de subir pelo POST /vehicles/photos (da própria loja).
        if (!currentUrls.has(item) && !this.fotoDaLoja(item, existing.storeId)) {
          throw new BadRequestException({
            code: "INVALID_PHOTO_REF",
            message: "Referência de foto inválida.",
          });
        }
        finalPhotos.push(item);
      }
    }

    if (finalPhotos.length === 0) {
      throw new BadRequestException({
        code: "PHOTOS_REQUIRED",
        message: "Adicione pelo menos uma foto do veículo.",
      });
    }
    if (finalPhotos.length > MAX_PHOTOS) {
      throw new BadRequestException({
        code: "TOO_MANY_PHOTOS",
        message: `Máximo de ${MAX_PHOTOS} fotos por veículo.`,
      });
    }

    const now = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      // Um de cada vez neste carro, com os preços e a situação relidos depois da trava: o dono pode ter publicado
      // enquanto esta edição subia as fotos, e o preço de venda dele não pode voltar pro do cliente.
      await travar(tx, `carro:${existing.id}`);
      const atual = await tx.vehicle.findUnique({
        where: { id: existing.id },
        select: { price: true, clientPrice: true, listing: { select: { status: true } } },
      });
      const precos = this.precosDaEdicao(user, dto, atual ?? existing);
      return tx.vehicle.update({
        where: { id: existing.id },
        data: {
          // A ficha (marca, modelo, versão, ano, km, câmbio, cor, placa, categoria) e a FIPE não mudam na edição: a tela
          // não mostra esses campos, e aceitar o que viesse no pedido deixava trocar o carro ou inflar a FIPE de um
          // anúncio já aprovado (15/12/2026).
          price: precos.venda,
          clientPrice: precos.cliente,
          city: local.city,
          state: local.state,
          optionals: dto.optionals ?? [],
          obs: dto.obs ?? null,
          // sem o campo (site antigo), os gastos ficam como estão; vazio apaga
          expensesNote:
            dto.expensesNote === undefined
              ? existing.expensesNote
              : dto.expensesNote.trim() || null,
          photos: finalPhotos,
          delivery: dto.delivery ?? false,
          // sem o campo (site antigo), fica o que estava
          singleOwner: dto.singleOwner ?? existing.singleOwner,
          dealerServiceKm:
            dto.dealerServiceKm === undefined ? existing.dealerServiceKm : dto.dealerServiceKm,
        },
      });
    });

    // Recalcula o Radar Score com os dados novos.
    if (existing.listing) {
      const rankingScore = computeRankingScore({
        price: updated.price,
        fipe: updated.fipe,
        views: existing.listing.views,
        favorites: existing.listing.favorites,
        photoCount: updated.photos.length,
        hasObs: !!updated.obs,
        year: updated.year,
        km: updated.km,
        publishedAt: existing.listing.publishedAt,
        now,
      });
      await this.prisma.listing.update({
        where: { id: existing.listing.id },
        // salvou com o anúncio no ar: volta pro topo de Meus veículos (12/12/2026)
        data: { rankingScore, ...(existing.listing.status === "ACTIVE" ? { bumpedAt: now } : {}) },
      });
    }

    this.logger.log({ msg: "vehicle.updated", vehicleId, by: user.id });
    return { id: updated.id, photos: finalPhotos };
  }

  /**
   * Pausa ou reativa um anúncio (ACTIVE ↔ INACTIVE) e marca/desmarca vendido. O lojista em qualquer carro
   * da loja; o funcionário só nos que ele cadastrou. Não permite pausar anúncios PENDING/SOLD/BLOCKED.
   */
  async setStatus(
    user: SafeUser,
    vehicleId: string,
    action: "pause" | "activate" | "sell" | "unsell",
  ) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, deletedAt: null },
      include: { listing: true },
    });

    if (!vehicle || !vehicle.listing) {
      throw new NotFoundException({
        code: "VEHICLE_NOT_FOUND",
        message: "Veículo não encontrado.",
      });
    }

    garantirQuePodeMexer(user, vehicle, "Você não tem permissão para alterar este veículo.");

    const current = vehicle.listing.status;

    // Regras de transição por ação.
    if (action === "pause" && current !== "ACTIVE") {
      throw new ConflictException({
        code: "INVALID_STATUS",
        message: "Apenas anúncios ativos podem ser pausados.",
      });
    }
    if (action === "activate" && current !== "INACTIVE") {
      throw new ConflictException({
        code: "INVALID_STATUS",
        message: "Apenas anúncios pausados podem ser reativados.",
      });
    }
    if (action === "sell" && current !== "ACTIVE" && current !== "INACTIVE") {
      throw new ConflictException({
        code: "INVALID_STATUS",
        message: "Apenas anúncios ativos ou pausados podem ser marcados como vendidos.",
      });
    }
    if (action === "unsell" && current !== "SOLD") {
      throw new ConflictException({
        code: "INVALID_STATUS",
        message: "Apenas anúncios vendidos podem ser revertidos.",
      });
    }

    const now = new Date();
    const transitions = {
      pause: { status: "INACTIVE", soldAt: null },
      activate: { status: "ACTIVE", soldAt: null },
      sell: { status: "SOLD", soldAt: now },
      unsell: { status: "ACTIVE", soldAt: null },
    } as const;
    const next = transitions[action];

    // Ativar/reativar renova a janela de 24h; publishedAt também atualiza para
    // o feed considerar o anúncio "fresco" de novo.
    const becomesActive = next.status === "ACTIVE";

    // Voltar pro ar exige a loja liberada pra vender: loja revogada pelo admin não reativa anúncio.
    if (becomesActive) await this.assertCanSell(vehicle.storeId);

    const updated = await this.prisma.listing.update({
      where: { id: vehicle.listing.id },
      data: {
        status: next.status,
        soldAt: next.soldAt,
        ...(becomesActive
          ? { expiresAt: listingExpiresAt(now), publishedAt: now, bumpedAt: now }
          : {}),
      },
      select: { status: true },
    });

    this.logger.log({ msg: "vehicle.status_changed", vehicleId, action, by: user.id });
    return { status: updated.status };
  }

  /**
   * Exclui um anúncio (soft delete via deletedAt). O lojista em qualquer carro da loja; o funcionário só
   * nos que ele cadastrou. Marca o Vehicle e o Listing como deletados.
   */
  async remove(user: SafeUser, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, deletedAt: null },
      include: { listing: true },
    });

    if (!vehicle) {
      throw new NotFoundException({
        code: "VEHICLE_NOT_FOUND",
        message: "Veículo não encontrado.",
      });
    }

    garantirQuePodeMexer(user, vehicle, "Você não tem permissão para excluir este veículo.");

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      if (vehicle.listing) {
        await tx.listing.update({
          where: { id: vehicle.listing.id },
          data: { deletedAt: now },
        });
      }
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { deletedAt: now },
      });
    });

    this.logger.log({ msg: "vehicle.removed", vehicleId, by: user.id });
    return { deleted: true };
  }

  /**
   * Sobe fotos de carro antes do cadastro/edição (12/12/2026: até 30 fotos, em lotes de até 6, pra cada envio
   * caber nos 4,5 MB da Vercel). Devolve as URLs na mesma ordem; o cadastro/edição manda só essas URLs.
   * Só quem é da loja; as fotos vão pra pasta da loja (o cadastro confere isso de novo).
   */
  async uploadPhotos(user: SafeUser, photos: UploadedPhoto[]): Promise<{ urls: string[] }> {
    if (!user.storeId || !ehDaLoja(user.role)) {
      throw new ForbiddenException({
        code: "NO_STORE",
        message: "Você não tem uma loja associada.",
      });
    }
    if (!photos || photos.length === 0) {
      throw new BadRequestException({
        code: "PHOTOS_REQUIRED",
        message: "Adicione pelo menos uma foto do veículo.",
      });
    }
    // avisa antes de subir as fotos que a loja está inativa (o cadastro também confere)
    await this.assertCanSell(user.storeId);
    if (photos.length > FOTOS_POR_ENVIO) {
      throw new BadRequestException({
        code: "TOO_MANY_PHOTOS",
        message: `Envie até ${FOTOS_POR_ENVIO} fotos por vez.`,
      });
    }
    const urls: string[] = [];
    for (const foto of photos) {
      const processed = await this.processPhoto(foto.buffer);
      const { url } = await this.storage.upload({
        key: `${user.storeId}/novas/${randomUUID()}.webp`,
        buffer: processed,
        contentType: "image/webp",
        bucket: VEHICLES_BUCKET,
      });
      urls.push(url);
    }
    this.logger.log({ msg: "vehicle.photos_uploaded", count: urls.length, by: user.id });
    return { urls };
  }

  /** A URL é uma foto do armazenamento de carros desta loja (do nosso storage, na pasta da loja). */
  private fotoDaLoja(url: string, storeId: string): boolean {
    return (
      !!this.storage.extractKey(url) &&
      url.includes(`/${VEHICLES_BUCKET}/${storeId}/`) &&
      !url.includes("..")
    );
  }

  private garantirFotoDaLoja(url: string, storeId: string): void {
    if (!this.fotoDaLoja(url, storeId)) {
      throw new BadRequestException({
        code: "INVALID_PHOTO_REF",
        message: "Referência de foto inválida.",
      });
    }
  }

  /** Normaliza foto: 4:3, cover, otimizada em webp. Foto corrompida ou com pixels demais: 400, com o motivo. */
  private async processPhoto(input: Buffer): Promise<Buffer> {
    return abrirImagem(input, (imagem) =>
      imagem
        .rotate() // respeita EXIF
        .resize(PHOTO_WIDTH, PHOTO_HEIGHT, { fit: "cover", position: "centre" })
        .webp({ quality: 82 })
        .toBuffer(),
    );
  }
}
