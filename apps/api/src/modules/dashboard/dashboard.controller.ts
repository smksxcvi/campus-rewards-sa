import { Controller, Get, Query } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { DashboardService } from "./dashboard.service.js";

@Controller("dashboard")
export class DashboardController {
  constructor(private svc: DashboardService) {}

  @Get("summary")
  summary(@CurrentUser() user: any, @Query("from") from?: string, @Query("to") to?: string) {
    return this.svc.summary(user, from, to);
  }
}
