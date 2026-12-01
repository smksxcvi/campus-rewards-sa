import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { RewardsService } from "./rewards.service.js";

@Controller("rewards")
export class RewardsController {
  constructor(private svc: RewardsService) {}
  @Get("balance/:participantRef") balance(@Param("participantRef") p: string) { return this.svc.getBalance(p).then((v) => ({ participantRef: p, balance: v })); }
  @Get("ledger/:participantRef") ledger(@Param("participantRef") p: string) { return this.svc.listLedger(p); }
  @Get("catalogue") catalogue(@Query("orgId") orgId: string) { return this.svc.listCatalogue(orgId ?? null); }
  @Post("catalogue") createCatalogue(@Body() body: any) { return this.svc.createCatalogueItem(body); }
  @Post("award") award(@Body() body: any) { return this.svc.awardPoints(body); }
  @Post("redeem") redeem(@Body() body: any, @CurrentUser() u: any) { return this.svc.redeem({ orgId: body.orgId ?? u.orgId, participantRef: body.participantRef, rewardCatalogueId: body.rewardCatalogueId, actorId: u.sub }); }
  @Post("adjust") adjust(@Body() body: any, @CurrentUser() u: any) { return this.svc.adjust({ orgId: body.orgId ?? u.orgId, participantRef: body.participantRef, value: body.value, reason: body.reason, actorId: u.sub }); }
}
