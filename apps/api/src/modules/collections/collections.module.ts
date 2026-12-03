import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { CollectionsController } from "./collections.controller.js";
import { CsvImportController } from "./csv-import.controller.js";
import { CollectionsService } from "./collections.service.js";
import { CsvImportService } from "./csv-import.service.js";
@Module({ imports: [AuditModule], controllers: [CollectionsController, CsvImportController], providers: [CollectionsService, CsvImportService], exports: [CollectionsService, CsvImportService] })
export class CollectionsModule {}
