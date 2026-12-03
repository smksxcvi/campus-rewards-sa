import { BadRequestException, Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { collectionEvents, eventQuantities } from "../../database/schema/04-collections.js";
import { sites } from "../../database/schema/01-tenants.js";
import { materialVersions } from "../../database/schema/03-catalogue.js";
import { AuditService } from "../audit/audit.service.js";
import { positiveNumber, Principal, resolveOrgId } from "../../common/authorization.js";

interface CsvRow {
  [key: string]: string;
}

const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;
const UNITS = new Set(["kg", "unit", "litre"]);

@Injectable()
export class CsvImportService {
  constructor(private audit?: AuditService) {}

  /** Minimal, dependency-free CSV parser (quoted fields, embedded commas/newlines). */
  parseCsv(text: string): CsvRow[] {
    const rows: string[][] = [];
    let field = "";
    let row: string[] = [];
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (inQuotes) {
        if (char === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        row.push(field);
        field = "";
      } else if (char === "\n" || char === "\r") {
        if (field !== "" || row.length) {
          row.push(field);
          rows.push(row);
          row = [];
          field = "";
        }
        if (char === "\r" && text[i + 1] === "\n") i++;
      } else {
        field += char;
      }
    }
    if (field !== "" || row.length) {
      row.push(field);
      rows.push(row);
    }
    if (rows.length === 0) return [];
    const header = rows[0].map((value) => value.replace(/^\uFEFF/, "").trim().toLowerCase());
    return rows
      .slice(1)
      .filter((cells) => cells.some((value) => value.trim() !== ""))
      .map((cells) => Object.fromEntries(header.map((key, index) => [key, (cells[index] ?? "").trim()])));
  }

  async importCollectionsCsv(
    csvText: string,
    user: Principal,
    defaults: { orgId?: string; siteId?: string; materialVersionId?: string },
  ) {
    if (Buffer.byteLength(csvText, "utf8") > MAX_CSV_BYTES) {
      throw new BadRequestException("CSV exceeds the 5 MB import limit");
    }
    const orgId = resolveOrgId(user, defaults.orgId);
    const rows = this.parseCsv(csvText);
    if (rows.length === 0) throw new BadRequestException("no data rows");
    if (rows.length > MAX_ROWS) throw new BadRequestException(`CSV exceeds the ${MAX_ROWS}-row limit`);

    const result = {
      total: rows.length,
      created: 0,
      skippedDuplicate: 0,
      errors: [] as { row: number; message: string }[],
    };
    let rowNumber = 1;

    for (const row of rows) {
      rowNumber++;
      try {
        const siteId = row.siteid ?? row.site_id ?? defaults.siteId;
        const materialVersionId = row.materialversionid ?? row.material_version_id ?? defaults.materialVersionId;
        const occurredAtText = row.occurredat ?? row.occurred_at ?? row.datetime ?? row.date;
        const quantityText = row.quantity ?? row.submittedquantity ?? row.submitted_quantity ?? row.kg ?? row.weight;
        const externalRef = row.externalreference ?? row.external_reference ?? row.external_ref ?? null;

        if (!siteId) throw new Error("siteId missing");
        if (!materialVersionId) throw new Error("materialVersionId missing");
        if (!occurredAtText) throw new Error("occurredAt missing");
        const quantity = positiveNumber(quantityText, "quantity");
        const occurredAt = new Date(occurredAtText);
        if (Number.isNaN(occurredAt.getTime())) throw new Error("occurredAt is not a valid date");
        if (occurredAt.getTime() > Date.now() + 5 * 60 * 1000) throw new Error("occurredAt is in the future");

        const [site] = await db.select().from(sites).where(eq(sites.id, siteId)).limit(1);
        if (!site || site.orgId !== orgId) throw new Error("site not found in this organisation");
        if (site.status !== "active") throw new Error("site is not active");

        const [material] = await db.select().from(materialVersions).where(eq(materialVersions.id, materialVersionId)).limit(1);
        if (!material || material.approvalStatus !== "active") throw new Error("material version is not active");
        const day = occurredAt.toISOString().slice(0, 10);
        if (material.effectiveFrom > day) throw new Error("material version was not effective at the event time");
        if (material.effectiveTo && material.effectiveTo < day) throw new Error("material version had expired at the event time");

        const unit = row.unit ?? "kg";
        if (!UNITS.has(unit)) throw new Error("unit must be kg, unit or litre");

        // Scope the key to the organisation so two tenants can reuse an
        // external reference without one silently skipping the other's row.
        const idempotencyKey = externalRef ? `csv:${orgId}:${externalRef}` : null;
        if (idempotencyKey) {
          const [existing] = await db
            .select()
            .from(collectionEvents)
            .where(eq(collectionEvents.idempotencyKey, idempotencyKey))
            .limit(1);
          if (existing) {
            result.skippedDuplicate++;
            continue;
          }
        }

        await db.transaction(async (tx) => {
          const [inserted] = await tx
            .insert(collectionEvents)
            .values({
              orgId,
              siteId,
              materialVersionId,
              occurredAt,
              sourceChannel: "csv",
              measurementMethod: "import",
              status: "submitted",
              recordVersion: 1,
              idempotencyKey,
              sourceSystemRef: externalRef,
              submitterId: user.sub,
            })
            .returning();
          await tx.insert(eventQuantities).values({
            eventId: inserted.id,
            submittedQuantity: quantity.toString(),
            quantityUnit: unit,
            weightUnit: unit,
          });
        });
        result.created++;
      } catch (error) {
        // A concurrent import of the same external reference loses the unique
        // index race; treat that as a duplicate rather than a row failure.
        if ((error as { code?: string })?.code === "23505") {
          result.skippedDuplicate++;
          continue;
        }
        result.errors.push({ row: rowNumber, message: error instanceof Error ? error.message : "unknown error" });
      }
    }

    await this.audit?.log({
      orgId,
      actorId: user.sub,
      action: "collection.import_csv",
      objectType: "collection_event",
      beforeAfter: { total: result.total, created: result.created, skippedDuplicate: result.skippedDuplicate, errors: result.errors.length },
    });
    return result;
  }
}
