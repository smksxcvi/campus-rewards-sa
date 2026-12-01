import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { TransfersService } from "./transfers.service.js";

@Controller("transfers")
export class TransfersController {
  constructor(private svc: TransfersService) {}
  @Get() list(@CurrentUser() user: any) { return this.svc.listForUser(user); }
  @Get("inbox") inbox(@CurrentUser() user: any) { return this.svc.inboxForUser(user); }
  @Get(":id") get(@Param("id") id: string, @CurrentUser() user: any) { return this.svc.findById(id, user); }
  @Post() create(@Body() body: any, @CurrentUser() user: any) {
    return this.svc.create({ ...body, orgId: body.orgId ?? user.orgId }, user.sub);
  }
  @Post(":id/receipt") receipt(@Param("id") id: string, @Body() body: any, @CurrentUser() user: any) {
    return this.svc.confirmReceipt(id, { ...body, receiverOrgId: body.receiverOrgId ?? user.orgId });
  }
  @Post(":id/recovery") recovery(@Param("id") id: string, @Body() body: any, @CurrentUser() user: any) {
    return this.svc.confirmRecovery(id, { ...body, orgId: body.orgId ?? user.orgId });
  }
}
