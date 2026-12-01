import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { VerificationController } from "./verification.controller.js";
import { VerificationService } from "./verification.service.js";
@Module({ imports: [AuditModule], controllers: [VerificationController], providers: [VerificationService], exports: [VerificationService] })
export class VerificationModule {}
