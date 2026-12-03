import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { SitesService } from "./sites.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("sites")
export class SitesController {
  constructor(private svc: SitesService) {}

  @Get()
  list(@CurrentUser() user: Principal) {
    return this.svc.listForUser(user);
  }

  @Get(":id")
  get(@Param("id") id: string, @CurrentUser() user: Principal) {
    return this.svc.findById(id, user);
  }

  @Roles("org_admin", "platform_admin")
  @Post()
  create(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.create(body, user);
  }
}
