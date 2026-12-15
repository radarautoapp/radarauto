/**
 * VehiclesController
 *
 * POST /vehicles — cria veículo (multipart/form-data):
 *   - campo "data": JSON com os dados do veículo (CreateVehicleDto)
 *   - campos "photos": arquivos de imagem (o site antigo); desde 12/12/2026 o site sobe as fotos antes
 *     por POST /vehicles/photos (até 6 por vez) e manda só as URLs em data.photoUrls — até 30 por carro
 * POST /vehicles/photos — sobe até 6 fotos e devolve as URLs (cada envio cabe nos 4,5 MB da Vercel)
 *
 * Autenticado. Aprovação por role no service.
 */
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { plainToInstance } from "class-transformer";
import { validateOrReject } from "class-validator";

import { SafeUser } from "../auth/auth.service";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { formatoDaFoto, FORMATOS_DE_FOTO_ACEITOS } from "../../common/imagem/formato-da-foto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CreateVehicleDto } from "./dto/create-vehicle.dto";
import { UpdateVehicleDto } from "./dto/update-vehicle.dto";
import { ApproveVehicleDto } from "./dto/approve-vehicle.dto";
import { StatusVehicleDto } from "./dto/status-vehicle.dto";
import { VehiclesService } from "./vehicles.service";

const MAX_PHOTOS = 30;
/** Fotos por envio no POST /vehicles/photos (mesmo número do service). */
const FOTOS_POR_ENVIO = 6;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024; // 8MB por foto

interface MulterFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

/**
 * Só JPEG, PNG e WebP de verdade entram no sharp (formato conferido pelos primeiros bytes, não pelo tipo que o
 * navegador declara). Vale pra criar e pra editar o anúncio.
 */
export function garantirFotosAceitas(photos: MulterFile[] | undefined): void {
  for (const f of photos ?? []) {
    if (!formatoDaFoto(f.buffer)) {
      throw new BadRequestException({
        code: "INVALID_PHOTO_TYPE",
        message: `Todas as fotos devem ser ${FORMATOS_DE_FOTO_ACEITOS}.`,
      });
    }
  }
}

@Controller("vehicles")
@UseGuards(JwtAuthGuard)
export class VehiclesController {
  constructor(private readonly vehicles: VehiclesService) {}

  @Get()
  async list(@CurrentUser() user: SafeUser) {
    const vehicles = await this.vehicles.list(user);
    return { vehicles };
  }

  @Get(":id")
  async findOne(@CurrentUser() user: SafeUser, @Param("id") id: string) {
    return this.vehicles.findOneForEdit(user, id);
  }

  @Post(":id/approve")
  async approve(
    @CurrentUser() user: SafeUser,
    @Param("id") id: string,
    @Body() dto: ApproveVehicleDto,
  ) {
    return this.vehicles.approve(user, id, dto);
  }

  @Patch(":id/status")
  async setStatus(
    @CurrentUser() user: SafeUser,
    @Param("id") id: string,
    @Body() dto: StatusVehicleDto,
  ) {
    return this.vehicles.setStatus(user, id, dto.action);
  }

  @Delete(":id")
  async remove(@CurrentUser() user: SafeUser, @Param("id") id: string) {
    return this.vehicles.remove(user, id);
  }

  /** Sobe fotos antes do cadastro/edição (até 6 por vez) e devolve as URLs na mesma ordem. */
  @Post("photos")
  @UseInterceptors(
    FilesInterceptor("photos", FOTOS_POR_ENVIO, {
      limits: { fileSize: MAX_PHOTO_BYTES },
    }),
  )
  async uploadPhotos(@CurrentUser() user: SafeUser, @UploadedFiles() photos: MulterFile[]) {
    garantirFotosAceitas(photos);
    return this.vehicles.uploadPhotos(user, photos ?? []);
  }

  @Post()
  @UseInterceptors(
    FilesInterceptor("photos", MAX_PHOTOS, {
      limits: { fileSize: MAX_PHOTO_BYTES },
    }),
  )
  async create(
    @CurrentUser() user: SafeUser,
    @Body("data") rawData: string,
    @UploadedFiles() photos: MulterFile[],
  ) {
    if (!rawData) {
      throw new BadRequestException({
        code: "MISSING_DATA",
        message: "Dados do veículo ausentes.",
      });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      throw new BadRequestException({
        code: "INVALID_DATA",
        message: "Dados do veículo em formato inválido.",
      });
    }

    const dto = plainToInstance(CreateVehicleDto, parsed);
    try {
      await validateOrReject(dto, { whitelist: true });
    } catch (errors) {
      throw new BadRequestException({
        code: "VALIDATION_FAILED",
        message: "Há campos inválidos no cadastro.",
        details: errors,
      });
    }

    garantirFotosAceitas(photos);

    return this.vehicles.create(user, dto, photos ?? []);
  }

  @Patch(":id")
  @UseInterceptors(
    FilesInterceptor("photos", MAX_PHOTOS, {
      limits: { fileSize: MAX_PHOTO_BYTES },
    }),
  )
  async update(
    @CurrentUser() user: SafeUser,
    @Param("id") id: string,
    @Body("data") rawData: string,
    @UploadedFiles() photos: MulterFile[],
  ) {
    if (!rawData) {
      throw new BadRequestException({
        code: "MISSING_DATA",
        message: "Dados do veículo ausentes.",
      });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      throw new BadRequestException({
        code: "INVALID_DATA",
        message: "Dados do veículo em formato inválido.",
      });
    }

    const dto = plainToInstance(UpdateVehicleDto, parsed);
    try {
      await validateOrReject(dto, { whitelist: true });
    } catch (errors) {
      throw new BadRequestException({
        code: "VALIDATION_FAILED",
        message: "Há campos inválidos na edição.",
        details: errors,
      });
    }

    garantirFotosAceitas(photos);

    return this.vehicles.update(user, id, dto, photos ?? []);
  }
}
