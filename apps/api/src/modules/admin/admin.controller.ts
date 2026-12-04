import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { AdminService } from "./admin.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("admin")
@Roles("platform_admin", "org_admin")
export class AdminController {
  constructor(private svc: AdminService) {}

  @Get("users")
  users(@CurrentUser() user: Principal) {
    return this.svc.listUsers(user);
  }

  @Patch("users/:id")
  updateUser(@Param("id") id: string, @Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.updateUser(id, body, user);
  }

  @Get("audit")
  audit(
    @CurrentUser() user: Principal,
    @Query("action") action?: string,
    @Query("objectType") objectType?: string,
    @Query("success") success?: string,
    @Query("limit") limit?: string,
    @Query("offset") offset?: string,
  ) {
    return this.svc.listAudit(user, { action, objectType, success, limit, offset });
  }
}
