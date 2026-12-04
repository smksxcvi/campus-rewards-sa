import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { EnquiriesController } from "./enquiries.controller.js";
import { EnquiriesService } from "./enquiries.service.js";

@Module({
  imports: [AuditModule],
  controllers: [EnquiriesController],
  providers: [EnquiriesService],
})
export class EnquiriesModule {}
