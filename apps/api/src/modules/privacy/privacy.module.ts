import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { PrivacyController } from "./privacy.controller.js";
import { PrivacyService } from "./privacy.service.js";
import { RetentionService } from "./retention.service.js";

@Module({
  imports: [AuditModule],
  controllers: [PrivacyController],
  providers: [PrivacyService, RetentionService],
  exports: [PrivacyService, RetentionService],
})
export class PrivacyModule {}
