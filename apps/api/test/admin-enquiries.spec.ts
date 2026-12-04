import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { db, pool } from "../src/database/db.js";
import { organisations, userAccounts } from "../src/database/schema/index.js";
import { auditEvents } from "../src/database/schema/05-audit.js";
import { enquiries } from "../src/database/schema/11-enquiries.js";
import { AuditService } from "../src/modules/audit/audit.service.js";
import { AdminService } from "../src/modules/admin/admin.service.js";
import { EnquiriesService } from "../src/modules/enquiries/enquiries.service.js";
import type { Principal } from "../src/common/authorization.js";

describe("administration and public enquiries", () => {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const admin = new AdminService(new AuditService());
  const enquiriesSvc = new EnquiriesService(new AuditService());

  let orgAId: string;
  let orgBId: string;
  let orgAdminA: Principal;
  let orgAdminB: Principal;
  let platformAdmin: Principal;
  let platformUserId: string;
  let enquiryId: string | undefined;

  beforeAll(async () => {
    const [orgA] = await db
      .insert(organisations)
      .values({
        legalName: `Admin Test A ${suffix}`,
        displayName: "Admin Test A",
        orgType: "institution",
        status: "active",
        permittedScopes: [],
      })
      .returning();
    const [orgB] = await db
      .insert(organisations)
      .values({
        legalName: `Admin Test B ${suffix}`,
        displayName: "Admin Test B",
        orgType: "recycler",
        status: "active",
        permittedScopes: [],
      })
      .returning();
    orgAId = orgA.id;
    orgBId = orgB.id;

    const [userA] = await db
      .insert(userAccounts)
      .values({
        orgId: orgAId,
        role: "org_admin",
        accountStatus: "active",
        authProvider: "embedded",
        contactEmail: `admin-a-${suffix}@test.invalid`,
      })
      .returning();
    await db
      .insert(userAccounts)
      .values({
        orgId: orgAId,
        role: "collector",
        accountStatus: "active",
        authProvider: "embedded",
        contactEmail: `collector-a-${suffix}@test.invalid`,
      })
      .returning();
    const [userB] = await db
      .insert(userAccounts)
      .values({
        orgId: orgBId,
        role: "org_admin",
        accountStatus: "active",
        authProvider: "embedded",
        contactEmail: `admin-b-${suffix}@test.invalid`,
      })
      .returning();
    const [platformUser] = await db
      .insert(userAccounts)
      .values({
        orgId: null,
        role: "platform_admin",
        accountStatus: "active",
        authProvider: "embedded",
        contactEmail: `platform-${suffix}@test.invalid`,
      })
      .returning();
    platformUserId = platformUser.id;

    orgAdminA = { sub: userA.id, orgId: orgAId, roles: ["org_admin"] };
    orgAdminB = { sub: userB.id, orgId: orgBId, roles: ["org_admin"] };
    platformAdmin = { sub: platformUser.id, orgId: null, roles: ["platform_admin"] };
  });

  afterAll(async () => {
    if (enquiryId) await db.delete(enquiries).where(eq(enquiries.id, enquiryId));
    await db.delete(auditEvents).where(eq(auditEvents.orgId, orgAId));
    await db.delete(auditEvents).where(eq(auditEvents.orgId, orgBId));
    await db.delete(userAccounts).where(eq(userAccounts.id, platformUserId));
    await db.delete(userAccounts).where(eq(userAccounts.orgId, orgAId));
    await db.delete(userAccounts).where(eq(userAccounts.orgId, orgBId));
    await db.delete(organisations).where(eq(organisations.id, orgAId));
    await db.delete(organisations).where(eq(organisations.id, orgBId));
    await pool.end();
  });

  it("rejects an enquiry with an invalid email", async () => {
    await expect(
      enquiriesSvc.create({ name: "Test", email: "not-an-email", message: "A long enough enquiry message." }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("rejects an enquiry with an unknown type", async () => {
    await expect(
      enquiriesSvc.create({
        name: "Test",
        email: `enquiry-${suffix}@test.invalid`,
        enquiryType: "advertising",
        message: "A long enough enquiry message.",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("stores a valid enquiry without tenant data", async () => {
    const created = await enquiriesSvc.create({
      name: "Enquiry Test",
      email: `enquiry-${suffix}@test.invalid`,
      organisation: "Test Org",
      enquiryType: "university",
      message: "This is a valid test enquiry message.",
    });
    enquiryId = created.id;
    expect(created.id).toBeTruthy();

    const rows = await enquiriesSvc.list(200);
    expect(rows.some((row) => row.id === created.id && row.enquiryType === "university")).toBe(true);
  });

  it("scopes the user directory to the administrator's organisation", async () => {
    const orgRows = await admin.listUsers(orgAdminA);
    expect(orgRows.every((row) => row.orgId === orgAId)).toBe(true);
    expect(orgRows.some((row) => row.contactEmail?.startsWith("admin-b-"))).toBe(false);

    const platformRows = await admin.listUsers(platformAdmin);
    expect(platformRows.some((row) => row.id === platformUserId)).toBe(true);
    expect(platformRows.some((row) => row.contactEmail?.startsWith("admin-a-"))).toBe(true);
  });

  it("blocks an organisation administrator from changing a platform account", async () => {
    await expect(admin.updateUser(platformUserId, { accountStatus: "disabled" }, orgAdminA)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("blocks an organisation administrator from granting platform administrator", async () => {
    const rows = await admin.listUsers(orgAdminA);
    const target = rows.find((row) => row.orgId === orgAId && row.id !== orgAdminA.sub);
    if (target) {
      await expect(admin.updateUser(target.id, { role: "platform_admin" }, orgAdminA)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    }
  });

  it("blocks self role and status changes", async () => {
    await expect(admin.updateUser(orgAdminA.sub, { accountStatus: "disabled" }, orgAdminA)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it("scopes the audit trail to the administrator's organisation", async () => {
    await new AuditService().log({
      orgId: orgAId,
      actorId: orgAdminA.sub,
      action: "test.admin.scope",
      objectType: "test",
    });
    await new AuditService().log({
      orgId: orgBId,
      actorId: orgAdminB.sub,
      action: "test.admin.scope",
      objectType: "test",
    });

    const result = await admin.listAudit(orgAdminA, { action: "test.admin.scope" });
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items.every((item) => item.orgId === orgAId)).toBe(true);
  });
});
