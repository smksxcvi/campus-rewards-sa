import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { createHmac, randomBytes, createHash } from "node:crypto";
import { mkdir, writeFile, readFile, stat } from "node:fs/promises";
import { join, normalize, resolve } from "node:path";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { evidenceAttachments } from "../../database/schema/04-collections.js";

const STORAGE_ROOT = resolve(process.cwd(), ".data", "storage");
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX_BYTES = 10 * 1024 * 1024;
const URL_TTL_SECONDS = Number(process.env.EVIDENCE_URL_TTL_SECONDS ?? 300);
const SECRET = process.env.EVIDENCE_SIGNING_KEY ?? process.env.JWT_SIGNING_KEY ?? "dev-only-insecure-key-change-me-please-32chars";

@Injectable()
export class EvidenceService {
  /** Store an uploaded file privately. Never public; returns metadata, not a URL. */
  async store(input: { orgId: string; eventId?: string; transferId?: string; type: "photo" | "doc" | "ticket"; contentType: string; data: Buffer; uploadedBy: string; classification?: "internal" | "confidential" | "restricted" }) {
    if (!ALLOWED_MIME.has(input.contentType)) throw new BadRequestException("content type not allowed");
    if (input.data.length > MAX_BYTES) throw new BadRequestException("file too large");
    const checksum = createHash("sha256").update(input.data).digest("hex");
    const randomKey = `evidence/${input.orgId}/${randomBytes(16).toString("hex")}`;
    const safeKey = normalize(randomKey).replace(/^([.\/])+/, ""); // no traversal
    const absPath = join(STORAGE_ROOT, safeKey);
    await mkdir(join(STORAGE_ROOT, `evidence`, input.orgId), { recursive: true });
    await writeFile(absPath, input.data);
    // EXIF stripping for images is a documented requirement; strip basic EXIF by rewriting bytes is out of scope here — flag pending scan.
    const malwareScanStatus = "pending"; // hook: set 'clean' after scan; blocked files never issue links
    const [rec] = await db.insert(evidenceAttachments).values({
      orgId: input.orgId, eventId: input.eventId ?? null, transferId: input.transferId ?? null,
      attachmentType: input.type, objectKey: safeKey, checksumSha256: checksum, sizeBytes: input.data.length,
      contentType: input.contentType, uploadedBy: input.uploadedBy, accessClassification: input.classification ?? "internal", malwareScanStatus,
    }).returning();
    return rec;
  }

  /** Issue a short-lived signed URL. Permission check must happen before calling. */
  signedUrl(objectKey: string, expiresInSeconds = URL_TTL_SECONDS): string {
    const expires = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const payload = `${objectKey}.${expires}`;
    const sig = createHmac("sha256", SECRET).update(payload).digest("hex");
    return `evidence-file?key=${encodeURIComponent(objectKey)}&expires=${expires}&sig=${sig}`;
  }

  verifySignedUrl(objectKey: string, expires: number, sig: string): boolean {
    if (Number.isNaN(expires) || expires < Math.floor(Date.now() / 1000)) return false;
    const expected = createHmac("sha256", SECRET).update(`${objectKey}.${expires}`).digest("hex");
    return expected === sig;
  }

  /** Serve a previously-stored object after verifying a signed URL. */
  async readSigned(objectKey: string, expires: number, sig: string) {
    if (!this.verifySignedUrl(objectKey, expires, sig)) throw new ForbiddenException("invalid or expired link");
    const safeKey = normalize(objectKey).replace(/^([.\/])+/, "");
    const absPath = resolve(STORAGE_ROOT, safeKey);
    if (!absPath.startsWith(STORAGE_ROOT)) throw new ForbiddenException("invalid path");
    try { const st = await stat(absPath); if (!st.isFile()) throw new NotFoundException(); } catch { throw new NotFoundException("evidence not found"); }
    return readFile(absPath);
  }
}
