import { Controller, Get, Query } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { ReportingService } from "./reporting.service.js";

@Controller("reports")
export class ReportingController {
  constructor(private svc: ReportingService) {}
  @Get("m1") m1(@Query("from") from: string, @Query("to") to: string, @CurrentUser() u: any) { return this.svc.m1Submitted(u.orgId, from, to); }
  @Get("m2") m2(@Query("from") from: string, @Query("to") to: string, @Query("checkpoint") cp: string, @CurrentUser() u: any) { return this.svc.m2Accepted(u.orgId, (cp as "collection" | "downstream") ?? "collection", from, to); }
  @Get("m3") m3(@Query("from") from: string, @Query("to") to: string, @CurrentUser() u: any) { return this.svc.m3DownstreamConfirmed(u.orgId, from, to); }
  @Get("m4") m4(@Query("from") from: string, @Query("to") to: string, @CurrentUser() u: any) { return this.svc.m4Rejected(u.orgId, from, to); }
  @Get("m5") m5(@Query("from") from: string, @Query("to") to: string, @CurrentUser() u: any) { return this.svc.m5Variance(u.orgId, from, to); }
  @Get("m6") m6(@Query("from") from: string, @Query("to") to: string, @CurrentUser() u: any) { return this.svc.m6Completeness(u.orgId, from, to); }
  @Get("m7") m7(@Query("from") from: string, @Query("to") to: string, @CurrentUser() u: any) { return this.svc.m7MaterialMix(u.orgId, from, to); }
}
