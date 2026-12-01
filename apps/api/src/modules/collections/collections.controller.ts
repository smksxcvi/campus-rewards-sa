import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { CollectionsService } from "./collections.service.js";

@Controller("collections")
export class CollectionsController {
  constructor(private svc: CollectionsService) {}
  @Get() list(@CurrentUser() user: any) { return this.svc.listForUser(user); }
  @Get(":id") get(@Param("id") id: string, @CurrentUser() user: any) { return this.svc.findById(id, user); }
  @Post() create(@Body() body: any, @CurrentUser() user: any) {
    return this.svc.create({ ...body, orgId: body.orgId ?? user.orgId }, user.sub);
  }
}
