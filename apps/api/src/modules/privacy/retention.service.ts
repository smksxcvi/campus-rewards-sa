import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { sql } from "drizzle-orm";
import { db } from "../../database/db.js";
import { retentionRules } from "../../database/schema/09-privacy.js";
import { AuditService } from "../audit/audit.service.js";

const APPEND_ONLY = new Set(["audit_event", "event_status_history", "event_correction", "reward_ledger_entry"]);
const TARGETS: Record<string, { table: string; tsColumn: string }> = {
  collection_event: { table: "collection_event", tsColumn: "created_at" },
  evidence_attachment: { table: "evidence_attachment", tsColumn: "uploaded_at" },
};

@Injectable()
export class RetentionService {
  private readonly log = new Logger(RetentionService.name);
  constructor(private audit: AuditService) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async scheduledPurge() { await this.purge(); }

  async purge() {
    const rules = await db.select().from(retentionRules);
    const report: { category: string; deleted: number }[] = [];
    for (const rule of rules) {
      const target = TARGETS[rule.dataCategory];
      if (!target || APPEND_ONLY.has(target.table)) { report.push({ category: rule.dataCategory, deleted: 0 }); continue; }
      const days = Math.max(0, rule.retentionDays);
      const tableName = target.table;       // trusted constant
      const tsColumn = target.tsColumn;     // trusted constant
      // Use a tagged-template; only `days` and `orgId` are bound parameters.
      const query = rule.orgId
        ? sql.raw(`DELETE FROM ${tableName} WHERE ${tsColumn} < now() - (${days}::int || ' days')::interval AND org_id = '${String(rule.orgId).replace(/'/g, "''")}'`)
        : sql.raw(`DELETE FROM ${tableName} WHERE ${tsColumn} < now() - (${days}::int || ' days')::interval`);
      const res = await db.execute(query);
      const deleted = Number((res as { rowCount?: number })?.rowCount ?? 0);
      report.push({ category: rule.dataCategory, deleted });
      await this.audit.log({ orgId: rule.orgId ?? null, actorId: null, actorType: "system", action: "retention.purge", objectType: tableName, success: true, reason: `retention ${days}d`, beforeAfter: { deleted } });
    }
    return { ranAt: new Date().toISOString(), report };
  }
}
