import { Injectable, BadRequestException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { collectionEvents, eventQuantities } from "../../database/schema/04-collections.js";
import { sites } from "../../database/schema/01-tenants.js";

interface CsvRow { [k: string]: string }

@Injectable()
export class CsvImportService {
  // Minimal, dependency-free CSV parser (handles quoted fields, embedded commas/newlines).
  parseCsv(text: string): CsvRow[] {
    const rows: string[][] = [];
    let field = ""; let row: string[] = []; let inQ = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQ) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
        else field += c;
      } else if (c === '"') inQ = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") { if (field !== "" || row.length) { row.push(field); rows.push(row); row = []; field = ""; } if (c === "\r" && text[i + 1] === "\n") i++; }
      else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    if (rows.length === 0) return [];
    const header = rows[0].map((h) => h.trim().toLowerCase());
    return rows.slice(1).filter((r) => r.some((x) => x.trim() !== "")).map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? "").trim()])));
  }

  async importCollectionsCsv(csvText: string, orgId: string, actorId: string, defaults: { siteId?: string; materialVersionId?: string }) {
    const rows = this.parseCsv(csvText);
    if (rows.length === 0) throw new BadRequestException("no data rows");
    const result = { total: rows.length, created: 0, skippedDuplicate: 0, errors: [] as { row: number; message: string }[] };
    let rowNum = 1;
    for (const row of rows) {
      rowNum++;
      try {
        const siteId = row.siteid ?? row.site_id ?? defaults.siteId;
        const materialVersionId = row.materialversionid ?? row.material_version_id ?? defaults.materialVersionId;
        const occurredAt = row.occurredat ?? row.occurred_at ?? row.datetime ?? row.date;
        const submittedQuantity = row.quantity ?? row.submittedquantity ?? row.submitted_quantity ?? row.kg ?? row.weight;
        const externalRef = row.externalreference ?? row.external_reference ?? row.external_ref ?? null;
        if (!siteId) throw new Error("siteId missing");
        if (!materialVersionId) throw new Error("materialVersionId missing");
        if (!occurredAt) throw new Error("occurredAt missing");
        if (!submittedQuantity || isNaN(Number(submittedQuantity))) throw new Error("submitted quantity missing/not numeric");
        const [site] = await db.select().from(sites).where(eq(sites.id, siteId)).limit(1);
        if (!site || site.orgId !== orgId) throw new Error("site not found in org");
        // dedup: unique idempotency key = externalRef if provided
        const idemKey = externalRef ? `csv:${externalRef}` : null;
        if (idemKey) {
          const [existing] = await db.select().from(collectionEvents).where(eq(collectionEvents.idempotencyKey, idemKey)).limit(1);
          if (existing) { result.skippedDuplicate++; continue; }
        }
        const [ev] = await db.insert(collectionEvents).values({
          orgId, siteId, materialVersionId,
          occurredAt: new Date(occurredAt),
          sourceChannel: "csv", measurementMethod: "import", status: "submitted", recordVersion: 1,
          idempotencyKey: idemKey, sourceSystemRef: externalRef, submitterId: actorId,
        }).returning();
        await db.insert(eventQuantities).values({ eventId: ev.id, submittedQuantity, quantityUnit: row.unit ?? "kg", weightUnit: row.unit ?? "kg" });
        result.created++;
      } catch (e: any) { result.errors.push({ row: rowNum, message: e?.message ?? "unknown" }); }
    }
    return result;
  }
}
