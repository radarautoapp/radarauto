/**
 * VehiclesModule
 *
 * Cadastro de veículos (Vehicle + Listing) via wizard.
 */
import { Module } from "@nestjs/common";

import { PrismaModule } from "../../prisma/prisma.module";
import { StorageModule } from "../storage/storage.module";
import { CarrosAdminController } from "./carros-admin.controller";
import { CarrosAdminService } from "./carros-admin.service";
import { VehiclesController } from "./vehicles.controller";
import { VehiclesService } from "./vehicles.service";
import { ListingExpiryService } from "./listing-expiry.service";

@Module({
  imports: [PrismaModule, StorageModule],
  controllers: [VehiclesController, CarrosAdminController],
  providers: [VehiclesService, ListingExpiryService, CarrosAdminService],
  exports: [VehiclesService, ListingExpiryService],
})
export class VehiclesModule {}
