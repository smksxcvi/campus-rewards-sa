import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { SitesService } from "./sites.service.js";

@Controller("sites")
export class SitesController {
  constructor(private svc: SitesService) {}
  @Get() list(@CurrentUser() user: any) { return this.svc.listForUser(user); }
  @Get(":id") get(@Param("id") id: string, @CurrentUser() user: any) { return this.svc.findById(id, user); }
  @Post() create(@Body() body: { orgId: string; siteCode: string; name: string }, @CurrentUser() user: any) {
    return this.svc.create(body, user.sub);
  }
}
