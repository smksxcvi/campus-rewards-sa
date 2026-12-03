import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { PrivacyService } from "./privacy.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("privacy")
@Roles("org_admin", "platform_admin")
export class PrivacyController {
  constructor(private svc: PrivacyService) {}

  @Post("requests")
  create(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.createRequest(body, user);
  }

  @Get("requests")
  list(@Query("orgId") orgId: string | undefined, @CurrentUser() user: Principal) {
    return this.svc.listForOrg(orgId, user);
  }

  @Patch("requests/:id")
  update(@Param("id") id: string, @Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.updateStatus(id, body, user);
  }

  @Post("consent")
  consent(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.recordConsent(body, user);
  }

  @Patch("consent/:id/withdraw")
  withdraw(@Param("id") id: string, @CurrentUser() user: Principal) {
    return this.svc.withdrawConsent(id, user);
  }
}
