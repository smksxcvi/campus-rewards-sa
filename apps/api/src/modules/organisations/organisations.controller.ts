import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { RolesGuard } from "../identity/guards/roles.guard.js";
import { OrganisationsService } from "./organisations.service.js";

@Controller("organisations")
export class OrganisationsController {
  constructor(private svc: OrganisationsService) {}

  @Get()
  list(@CurrentUser() user: any) {
    return this.svc.listForUser(user);
  }

  /** Receiver directory for transfer dispatch. Names only, active organisations. */
  @Roles("transfers_officer", "org_admin", "platform_admin")
  @Get("directory")
  directory(@CurrentUser() user: any) {
    return this.svc.directoryForUser(user);
  }

  @Get(":id")
  get(@Param("id") id: string, @CurrentUser() user: any) {
    return this.svc.findById(id, user);
  }

  @Roles("platform_admin")
  @UseGuards(RolesGuard)
  @Post()
  create(@Body() body: { legalName: string; displayName: string; orgType: string }, @CurrentUser() user: any) {
    return this.svc.create(body, user.sub);
  }
}
