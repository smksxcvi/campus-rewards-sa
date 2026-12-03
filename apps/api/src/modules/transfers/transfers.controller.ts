import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { TransfersService } from "./transfers.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("transfers")
@Roles("transfers_officer", "org_admin", "platform_admin")
export class TransfersController {
  constructor(private svc: TransfersService) {}

  @Get()
  list(@CurrentUser() user: Principal) {
    return this.svc.listForUser(user);
  }

  @Get("inbox")
  inbox(@CurrentUser() user: Principal) {
    return this.svc.inboxForUser(user);
  }

  @Get(":id")
  get(@Param("id") id: string, @CurrentUser() user: Principal) {
    return this.svc.findById(id, user);
  }

  @Post()
  create(@Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.create(body, user);
  }

  @Post(":id/receipt")
  receipt(@Param("id") id: string, @Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.confirmReceipt(id, body, user);
  }

  @Post(":id/recovery")
  recovery(@Param("id") id: string, @Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.confirmRecovery(id, body, user);
  }
}
