import { Controller, Get, Query, Res } from "@nestjs/common";
import type { Response } from "express";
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

  @Get("export")
  async export(@Query("metric") metric: string, @Query("from") from: string, @Query("to") to: string, @CurrentUser() u: any, @Res() res: Response) {
    const m = (metric ?? "m1").toLowerCase();
    let rows: Record<string, unknown>[] = [];
    let header = "";
    if (m === "m1") { const r = await this.svc.m1Submitted(u.orgId, from, to); rows = [r as any]; header = "metric,label,value,unit,basis"; }
    else if (m === "m2") { const r = await this.svc.m2Accepted(u.orgId, "collection", from, to); rows = [r as any]; header = "metric,checkpoint,value,unit,basis"; }
    else if (m === "m3") { const r = await this.svc.m3DownstreamConfirmed(u.orgId, from, to); rows = [r as any]; header = "metric,value,unknownTransfers,unit,basis"; }
    else if (m === "m4") { const r = await this.svc.m4Rejected(u.orgId, from, to); rows = [r as any]; header = "metric,value,unit,basis"; }
    else if (m === "m5") { const r = await this.svc.m5Variance(u.orgId, from, to); rows = [r as any]; header = "metric,declared,received,variance,openExceptions,unit,basis"; }
    else if (m === "m6") { const r = await this.svc.m6Completeness(u.orgId, from, to); rows = [r as any]; header = "metric,numerator,denominator,value,unit,basis"; }
    else if (m === "m7") { const r = await this.svc.m7MaterialMix(u.orgId, from, to); rows = r.rows.map((x: any) => ({ metric: "M7", key: x.key, value: x.value })); header = "metric,key,value"; }
    else { rows = []; header = "metric"; }

    const csv = [header, ...rows.map((r) => Object.values(r).map((v) => (v === null || v === undefined ? "" : String(v).replace(/,/g, ";"))).join(","))].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="crsa-${m}-${from.slice(0, 10)}-to-${to.slice(0, 10)}.csv"`);
    res.send(csv);
  }
}
