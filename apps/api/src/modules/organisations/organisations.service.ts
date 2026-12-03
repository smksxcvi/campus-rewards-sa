import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { organisations } from "../../database/schema/01-tenants.js";
import { userAccounts } from "../../database/schema/02-identity.js";

@Injectable()
export class OrganisationsService {
  async listForUser(user: { sub: string; orgId: string | null; roles: string[] }) {
    if (user.roles.includes("platform_admin")) {
      return db.select().from(organisations);
    }
    if (!user.orgId) return [];
    return db.select().from(organisations).where(eq(organisations.id, user.orgId));
  }

  async findById(id: string, user: { orgId: string | null; roles: string[] }) {
    const [org] = await db.select().from(organisations).where(eq(organisations.id, id)).limit(1);
    if (!org) throw new NotFoundException("organisation not found");
    if (!user.roles.includes("platform_admin") && org.id !== user.orgId) {
      throw new ForbiddenException(); // no existence leak
    }
    return org;
  }

  /** Active receiver organisations for transfer dispatch. */
  async directoryForUser(user: { orgId: string | null; roles: string[] }) {
    if (!user.orgId && !user.roles.includes("platform_admin")) return [];
    return db
      .select({
        id: organisations.id,
        displayName: organisations.displayName,
        orgType: organisations.orgType,
        status: organisations.status,
      })
      .from(organisations)
      .where(eq(organisations.status, "active"))
      .orderBy(organisations.displayName);
  }

  async create(input: { legalName: string; displayName: string; orgType: string }, actorId: string) {
    const [org] = await db.insert(organisations).values({
      legalName: input.legalName,
      displayName: input.displayName,
      orgType: input.orgType as "institution" | "recycler" | "brand" | "crsa" | "buyback" | "other",
      status: "active",
      permittedScopes: [],
    }).returning();
    return org;
  }
}
