import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { CollectionsService } from "./collections.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("collections")
export class CollectionsController {
  constructor(private svc: CollectionsService) {}

  @Get()
  list(@CurrentUser() user: Principal) {
    return this.svc.listForUser(user);
  }

  @Get(":id")
  get(@Param("id") id: string, @CurrentUser() user: Principal) {
    return this.svc.findById(id, user);
  }

  @Roles("collector", "org_admin", "platform_admin")
  @Post()
  create(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.create(body, user);
  }

  @Roles("collector", "org_admin", "platform_admin")
  @Patch(":id")
  updateDraft(@Param("id") id: string, @Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.updateDraft(id, body, user);
  }

  @Roles("collector", "org_admin", "platform_admin")
  @Post(":id/submit")
  submitDraft(@Param("id") id: string, @CurrentUser() user: Principal) {
    return this.svc.submitDraft(id, user);
  }
}
