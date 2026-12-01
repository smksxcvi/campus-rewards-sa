import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { RewardsController } from "./rewards.controller.js";
import { RewardsService } from "./rewards.service.js";
@Module({ imports: [AuditModule], controllers: [RewardsController], providers: [RewardsService], exports: [RewardsService] })
export class RewardsModule {}
