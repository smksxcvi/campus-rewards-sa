import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { evidenceAttachments } from "../../database/schema/04-collections.js";
import { collectionEvents } from "../../database/schema/04-collections.js";
import { transfers } from "../../database/schema/06-transfers.js";
import { AuditService } from "../audit/audit.service.js";
import { Principal, resolveOrgId } from "../../common/authorization.js";

const STORAGE_ROOT = resolve(process.cwd(), process.env.STORAGE_LOCAL_DIR ?? ".data/storage");
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX_BYTES = 8 * 1024 * 1024;
const URL_TTL_SECONDS = Number(process.env.EVIDENCE_URL_TTL_SECONDS ?? 300);
// In development there is no scanner, so uploads are marked clean to make the
// review screens usable. Production defaults to pending until a scanner calls
// POST /evidence/:id/scan-result with EVIDENCE_SCAN_SECRET.
const SCAN_MODE = process.env.EVIDENCE_SCAN_MODE ?? (process.env.NODE_ENV === "production" ? "pending" : "clean");
const SECRET =
  process.env.EVIDENCE_SIGNING_KEY ??
  process.env.JWT_SIGNING_KEY ??
  "dev-only-insecure-key-change-me-please-32chars";

@Injectable()
export class EvidenceService {
  constructor(private audit?: AuditService) {}

  /** Store an uploaded file privately. Never public; returns metadata, not a URL. */
  async store(
    input: {
      orgId?: string;
      eventId?: string;
      transferId?: string;
      type?: "photo" | "doc" | "ticket";
      contentType: string;
      data: Buffer;
      classification?: "internal" | "confidential" | "restricted";
    },
    user: Principal,
  ) {
    const orgId = resolveOrgId(user, input.orgId);
    if (!input.eventId && !input.transferId) throw new BadRequestException("eventId or transferId is required");
    if (!ALLOWED_MIME.has(input.contentType)) throw new BadRequestException("content type not allowed");
    if (input.data.length === 0) throw new BadRequestException("file is empty");
    if (input.data.length > MAX_BYTES) throw new BadRequestException("file too large (8 MB maximum)");

    if (input.eventId) {
      const [event] = await db.select().from(collectionEvents).where(eq(collectionEvents.id, input.eventId)).limit(1);
      if (!event || event.orgId !== orgId) throw new BadRequestException("collection event not found in this organisation");
    }
    if (input.transferId) {
      const [transfer] = await db.select().from(transfers).where(eq(transfers.id, input.transferId)).limit(1);
      if (!transfer || (transfer.orgId !== orgId && transfer.receiverOrgId !== orgId)) {
        throw new BadRequestException("transfer not found in this organisation");
      }
    }

    const checksum = createHash("sha256").update(input.data).digest("hex");
    const objectKey = `evidence/${orgId}/${randomBytes(16).toString("hex")}`;
    const absPath = this.absolutePath(objectKey);
    await mkdir(join(STORAGE_ROOT, "evidence", orgId), { recursive: true });
    await writeFile(absPath, input.data);

    const [record] = await db
      .insert(evidenceAttachments)
      .values({
        orgId,
        eventId: input.eventId ?? null,
        transferId: input.transferId ?? null,
        attachmentType: input.type ?? "photo",
        objectKey,
        checksumSha256: checksum,
        sizeBytes: input.data.length,
        contentType: input.contentType,
        uploadedBy: user.sub,
        accessClassification: input.classification ?? "internal",
        malwareScanStatus: SCAN_MODE === "clean" ? "clean" : "pending",
        scannedAt: SCAN_MODE === "clean" ? new Date() : null,
      })
      .returning();

    await this.audit?.log({
      orgId,
      actorId: user.sub,
      action: "evidence.upload",
      objectType: "evidence_attachment",
      objectId: record.id,
      beforeAfter: { contentType: record.contentType, sizeBytes: record.sizeBytes, eventId: input.eventId ?? null, transferId: input.transferId ?? null },
    });
    return record;
  }

  /** Issue a short-lived signed URL after checking tenant scope and scan status. */
  async signedUrl(evidenceId: string, user: Principal): Promise<{ url: string; expiresAt: string }> {
    const [record] = await db.select().from(evidenceAttachments).where(eq(evidenceAttachments.id, evidenceId)).limit(1);
    if (!record) throw new NotFoundException("evidence not found");
    if (!user.roles.includes("platform_admin") && record.orgId !== user.orgId) throw new ForbiddenException();
    if (record.malwareScanStatus === "blocked") throw new ForbiddenException("evidence was blocked by the malware scan");
    if (record.malwareScanStatus !== "clean") throw new BadRequestException("evidence is awaiting a malware scan");

    const expires = Math.floor(Date.now() / 1000) + URL_TTL_SECONDS;
    return {
      url: this.buildSignedUrl(record.objectKey, expires),
      expiresAt: new Date(expires * 1000).toISOString(),
    };
  }

  /**
   * Scanner callback. Only available when EVIDENCE_SCAN_SECRET is configured;
   * the scanner authenticates with that shared secret, not a staff session.
   */
  async recordScanResult(evidenceId: string, status: "clean" | "blocked", secret: string | undefined) {
    const expected = process.env.EVIDENCE_SCAN_SECRET;
    if (!expected || !secret || secret !== expected) {
      throw new ForbiddenException("scanner credentials are not configured or are invalid");
    }
    if (status !== "clean" && status !== "blocked") throw new BadRequestException("invalid scan status");
    const [updated] = await db
      .update(evidenceAttachments)
      .set({ malwareScanStatus: status, scannedAt: new Date() })
      .where(eq(evidenceAttachments.id, evidenceId))
      .returning();
    if (!updated) throw new NotFoundException("evidence not found");
    await this.audit?.log({
      orgId: updated.orgId,
      actorId: null,
      actorType: "service",
      action: "evidence.scan",
      objectType: "evidence_attachment",
      objectId: updated.id,
      beforeAfter: { status },
    });
    return { id: updated.id, malwareScanStatus: updated.malwareScanStatus, scannedAt: updated.scannedAt };
  }

  /** Serve a previously-stored object after verifying a signed URL. */
  async readSigned(objectKey: string, expires: number, sig: string): Promise<{ data: Buffer; contentType: string }> {
    if (!this.verifySignedUrl(objectKey, expires, sig)) throw new ForbiddenException("invalid or expired link");
    const [record] = await db.select().from(evidenceAttachments).where(eq(evidenceAttachments.objectKey, objectKey)).limit(1);
    if (!record) throw new NotFoundException("evidence not found");
    if (record.malwareScanStatus !== "clean") throw new ForbiddenException("evidence is not available");

    const absPath = this.absolutePath(objectKey);
    try {
      const info = await stat(absPath);
      if (!info.isFile()) throw new NotFoundException();
    } catch {
      throw new NotFoundException("evidence not found");
    }
    return { data: await readFile(absPath), contentType: record.contentType };
  }

  private buildSignedUrl(objectKey: string, expires: number): string {
    const sig = createHmac("sha256", SECRET).update(`${objectKey}.${expires}`).digest("hex");
    return `/evidence/evidence-file?key=${encodeURIComponent(objectKey)}&expires=${expires}&sig=${sig}`;
  }

  private verifySignedUrl(objectKey: string, expires: number, sig: string): boolean {
    if (!Number.isInteger(expires) || expires < Math.floor(Date.now() / 1000)) return false;
    const expected = createHmac("sha256", SECRET).update(`${objectKey}.${expires}`).digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(sig ?? "", "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  }

  private absolutePath(objectKey: string): string {
    const safeKey = objectKey.replace(/^([./\\])+/, "");
    const absPath = resolve(STORAGE_ROOT, safeKey);
    if (absPath !== STORAGE_ROOT && !absPath.startsWith(STORAGE_ROOT + sep)) {
      throw new ForbiddenException("invalid path");
    }
    return absPath;
  }
}
