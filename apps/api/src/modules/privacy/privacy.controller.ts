import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { PrivacyService } from "./privacy.service.js";

@Controller("privacy")
export class PrivacyController {
  constructor(private svc: PrivacyService) {}
  @Post("requests") create(@Body() body: any, @CurrentUser() u: any) { return this.svc.createRequest({ orgId: body.orgId ?? u.orgId, dataSubjectRef: body.dataSubjectRef, requestType: body.requestType, dueBy: body.dueBy }); }
  @Get("requests") list(@Query("orgId") orgId: string, @CurrentUser() u: any) { return this.svc.listForOrg(orgId ?? u.orgId); }
  @Patch("requests/:id") update(@Param("id") id: string, @Body() body: any) { return this.svc.updateStatus(id, body); }
  @Post("consent") consent(@Body() body: any) { return this.svc.recordConsent(body); }
  @Patch("consent/:id/withdraw") withdraw(@Param("id") id: string) { return this.svc.withdrawConsent(id); }
}
