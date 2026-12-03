import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { sql } from "drizzle-orm";
import { db } from "../../database/db.js";
import { retentionRules } from "../../database/schema/09-privacy.js";
import { AuditService } from "../audit/audit.service.js";

/**
 * Retention runs only against data that is safe to remove. Collection events,
 * status history, audit events and the reward ledger are never hard-deleted by
 * this job: they are the chain-of-custody record and have their own holds.
 * Evidence files are removed when their retention date has passed.
 */
const TARGETS: Record<string, { table: string; tsColumn: string }> = {
  evidence_attachment: { table: "evidence_attachment", tsColumn: "uploaded_at" },
};

@Injectable()
export class RetentionService {
  private readonly log = new Logger(RetentionService.name);
  constructor(private audit: AuditService) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async scheduledPurge() {
    if (process.env.JOB_QUEUE_ENABLED === "false") return;
    await this.purge();
  }

  async purge() {
    const rules = await db.select().from(retentionRules);
    const report: { category: string; deleted: number; skipped?: string }[] = [];

    for (const rule of rules) {
      const target = TARGETS[rule.dataCategory];
      if (!target) {
        report.push({ category: rule.dataCategory, deleted: 0, skipped: "not an approved retention target" });
        continue;
      }

      const days = Math.max(0, Math.floor(rule.retentionDays));
      const tableName = target.table; // trusted constant
      const tsColumn = target.tsColumn; // trusted constant
      try {
        // Identifiers are trusted constants; days and orgId are bound values.
        const query = rule.orgId
          ? sql`DELETE FROM ${sql.raw(tableName)} WHERE ${sql.raw(tsColumn)} < now() - (${days} * interval '1 day') AND org_id = ${rule.orgId}`
          : sql`DELETE FROM ${sql.raw(tableName)} WHERE ${sql.raw(tsColumn)} < now() - (${days} * interval '1 day')`;
        const result = await db.execute(query);
        const deleted = Number((result as { rowCount?: number })?.rowCount ?? 0);
        report.push({ category: rule.dataCategory, deleted });
        await this.audit.log({
          orgId: rule.orgId ?? null,
          actorId: null,
          actorType: "system",
          action: "retention.purge",
          objectType: tableName,
          success: true,
          reason: `retention ${days}d`,
          beforeAfter: { deleted },
        });
      } catch (error) {
        this.log.error(`retention purge failed for ${rule.dataCategory}`, error instanceof Error ? error.stack : String(error));
        report.push({ category: rule.dataCategory, deleted: 0, skipped: "purge failed" });
      }
    }

    return { ranAt: new Date().toISOString(), report };
  }
}
