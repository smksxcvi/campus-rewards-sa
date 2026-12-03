import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { RewardsService } from "./rewards.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("rewards")
export class RewardsController {
  constructor(private svc: RewardsService) {}

  @Roles("org_admin", "platform_admin", "finance_reporter")
  @Get("balance/:participantRef")
  async balance(@Param("participantRef") participantRef: string, @Query("orgId") orgId: string | undefined, @CurrentUser() user: Principal) {
    const scoped = await this.svc.getBalance(participantRef, orgId, user);
    return { participantRef, balance: scoped };
  }

  @Roles("org_admin", "platform_admin", "finance_reporter")
  @Get("ledger/:participantRef")
  async ledger(@Param("participantRef") participantRef: string, @Query("orgId") orgId: string | undefined, @CurrentUser() user: Principal) {
    return this.svc.listLedger(participantRef, orgId, user);
  }

  @Roles("org_admin", "platform_admin", "finance_reporter")
  @Get("catalogue")
  catalogue(@Query("orgId") orgId: string | undefined, @CurrentUser() user: Principal) {
    return this.svc.listCatalogue(orgId, user);
  }

  @Roles("org_admin", "platform_admin")
  @Post("catalogue")
  createCatalogue(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.createCatalogueItem(body, user);
  }

  @Roles("org_admin", "platform_admin")
  @Post("award")
  award(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.awardPoints(body, user);
  }

  @Roles("org_admin", "platform_admin")
  @Post("redeem")
  redeem(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.redeem(body, user);
  }

  @Roles("org_admin", "platform_admin")
  @Post("adjust")
  adjust(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.adjust(body, user);
  }
}
