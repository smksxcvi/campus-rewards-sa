import { Controller, Get, Query, Res } from "@nestjs/common";
import type { Response } from "express";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { AuditService } from "../audit/audit.service.js";
import { ReportingService } from "./reporting.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("reports")
@Roles("org_admin", "platform_admin", "finance_reporter")
export class ReportingController {
  constructor(
    private svc: ReportingService,
    private audit: AuditService,
  ) {}

  /** Defaults to the current calendar month instead of failing on missing dates. */
  private range(from?: string, to?: string) {
    const now = new Date();
    const parse = (value: string | undefined, fallback: Date) => {
      if (!value) return fallback;
      const parsed = new Date(value);
      return Number.isNaN(parsed.getTime()) ? fallback : parsed;
    };
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: parse(from, start), to: parse(to, now) };
  }

  @Get("m1") m1(@Query("from") from: string | undefined, @Query("to") to: string | undefined, @CurrentUser() u: Principal) {
    const p = this.range(from, to);
    return this.svc.m1Submitted(u.orgId, p.from.toISOString(), p.to.toISOString());
  }

  @Get("m2") m2(@Query("from") from: string | undefined, @Query("to") to: string | undefined, @Query("checkpoint") cp: string, @CurrentUser() u: Principal) {
    const p = this.range(from, to);
    return this.svc.m2Accepted(u.orgId, (cp as "collection" | "downstream") ?? "collection", p.from.toISOString(), p.to.toISOString());
  }

  @Get("m3") m3(@Query("from") from: string | undefined, @Query("to") to: string | undefined, @CurrentUser() u: Principal) {
    const p = this.range(from, to);
    return this.svc.m3DownstreamConfirmed(u.orgId, p.from.toISOString(), p.to.toISOString());
  }

  @Get("m4") m4(@Query("from") from: string | undefined, @Query("to") to: string | undefined, @CurrentUser() u: Principal) {
    const p = this.range(from, to);
    return this.svc.m4Rejected(u.orgId, p.from.toISOString(), p.to.toISOString());
  }

  @Get("m5") m5(@Query("from") from: string | undefined, @Query("to") to: string | undefined, @CurrentUser() u: Principal) {
    const p = this.range(from, to);
    return this.svc.m5Variance(u.orgId, p.from.toISOString(), p.to.toISOString());
  }

  @Get("m6") m6(@Query("from") from: string | undefined, @Query("to") to: string | undefined, @CurrentUser() u: Principal) {
    const p = this.range(from, to);
    return this.svc.m6Completeness(u.orgId, p.from.toISOString(), p.to.toISOString());
  }

  @Get("m7") m7(@Query("from") from: string | undefined, @Query("to") to: string | undefined, @CurrentUser() u: Principal) {
    const p = this.range(from, to);
    return this.svc.m7MaterialMix(u.orgId, p.from.toISOString(), p.to.toISOString());
  }

  @Get("export")
  async export(
    @Query("metric") metric: string,
    @Query("from") from: string | undefined,
    @Query("to") to: string | undefined,
    @CurrentUser() u: Principal,
    @Res() res: Response,
  ) {
    const p = this.range(from, to);
    const fromIso = p.from.toISOString();
    const toIso = p.to.toISOString();
    const m = (metric ?? "m1").toLowerCase();
    let rows: Record<string, unknown>[] = [];
    let header = "";
    if (m === "m1") { const r = await this.svc.m1Submitted(u.orgId, fromIso, toIso); rows = [r as any]; header = "metric,label,value,unit,basis"; }
    else if (m === "m2") { const r = await this.svc.m2Accepted(u.orgId, "collection", fromIso, toIso); rows = [r as any]; header = "metric,checkpoint,value,unit,basis"; }
    else if (m === "m3") { const r = await this.svc.m3DownstreamConfirmed(u.orgId, fromIso, toIso); rows = [r as any]; header = "metric,value,unknownTransfers,unit,basis"; }
    else if (m === "m4") { const r = await this.svc.m4Rejected(u.orgId, fromIso, toIso); rows = [r as any]; header = "metric,value,unit,basis"; }
    else if (m === "m5") { const r = await this.svc.m5Variance(u.orgId, fromIso, toIso); rows = [r as any]; header = "metric,declared,received,variance,openExceptions,unit,basis"; }
    else if (m === "m6") { const r = await this.svc.m6Completeness(u.orgId, fromIso, toIso); rows = [r as any]; header = "metric,numerator,denominator,value,unit,basis"; }
    else if (m === "m7") { const r = await this.svc.m7MaterialMix(u.orgId, fromIso, toIso); rows = r.rows.map((x: any) => ({ metric: "M7", key: x.key, value: x.value })); header = "metric,key,value"; }
    else { rows = []; header = "metric"; }

    // E8.2: every export carries its identity, generation time, period, scope
    // and methodology version. Cells are quoted and formula-prefixed to avoid
    // CSV injection in spreadsheet software.
    const metadata = {
      metric_id: m.toUpperCase(),
      generated_at: new Date().toISOString(),
      period_from: fromIso,
      period_to: toIso,
      org_scope: u.orgId ?? "all",
      methodology_version: "v1",
    };
    const columns = header.split(",");
    const csvHeader = [...Object.keys(metadata), ...columns].join(",");
    const cell = (value: unknown) => {
      const text = value === null || value === undefined ? "" : String(value);
      const guarded = /^[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${guarded.replace(/"/g, '""')}"`;
    };
    const csv = [
      csvHeader,
      ...rows.map((row) => [...Object.values(metadata), ...columns.map((key) => row[key])].map(cell).join(",")),
    ].join("\r\n");

    await this.audit.log({
      orgId: u.orgId,
      actorId: u.sub,
      action: "report.export",
      objectType: "report",
      objectId: m,
      beforeAfter: { from: fromIso, to: toIso, rows: rows.length },
    });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="crsa-${m}-${fromIso.slice(0, 10)}-to-${toIso.slice(0, 10)}.csv"`);
    res.send(csv);
  }
}
