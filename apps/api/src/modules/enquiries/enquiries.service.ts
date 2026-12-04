import { BadRequestException, Injectable } from "@nestjs/common";
import { desc } from "drizzle-orm";
import { db } from "../../database/db.js";
import { enquiries } from "../../database/schema/11-enquiries.js";
import { AuditService } from "../audit/audit.service.js";

type EnquiryType = "university" | "brand" | "recovery_partner" | "student" | "general";

const TYPES: readonly EnquiryType[] = ["university", "brand", "recovery_partner", "student", "general"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class EnquiriesService {
  constructor(private audit?: AuditService) {}

  async create(input: {
    name?: unknown;
    email?: unknown;
    organisation?: unknown;
    enquiryType?: unknown;
    message?: unknown;
  }) {
    const name = this.text(input.name, "name", 2, 120);
    const email = this.text(input.email, "email", 5, 254).toLowerCase();
    if (!EMAIL.test(email)) throw new BadRequestException("email is not valid");
    const message = this.text(input.message, "message", 10, 4000);
    const organisation = input.organisation ? this.text(input.organisation, "organisation", 1, 160) : null;
    const rawType = typeof input.enquiryType === "string" ? input.enquiryType : "general";
    if (!TYPES.includes(rawType as EnquiryType)) throw new BadRequestException("enquiryType is not recognised");
    const enquiryType = rawType as EnquiryType;

    const [enquiry] = await db
      .insert(enquiries)
      .values({ name, email, organisation, enquiryType, message })
      .returning({ id: enquiries.id, createdAt: enquiries.createdAt });

    await this.audit?.log({
      orgId: null,
      actorId: null,
      actorType: "service",
      action: "enquiry.create",
      objectType: "enquiry",
      objectId: enquiry.id,
      beforeAfter: { enquiryType },
    });

    return { id: enquiry.id, receivedAt: enquiry.createdAt };
  }

  async list(limit = 100) {
    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
    return db.select().from(enquiries).orderBy(desc(enquiries.createdAt)).limit(safeLimit);
  }

  private text(value: unknown, field: string, min: number, max: number): string {
    if (typeof value !== "string") throw new BadRequestException(`${field} is required`);
    const trimmed = value.trim();
    if (trimmed.length < min) throw new BadRequestException(`${field} is too short`);
    if (trimmed.length > max) throw new BadRequestException(`${field} is too long`);
    return trimmed;
  }
}
