import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { sites, organisations } from "../../database/schema/01-tenants.js";

@Injectable()
export class SitesService {
  async listForUser(user: { orgId: string | null; roles: string[] }) {
    if (user.roles.includes("platform_admin")) return db.select().from(sites);
    if (!user.orgId) return [];
    return db.select().from(sites).where(eq(sites.orgId, user.orgId));
  }

  async findById(id: string, user: { orgId: string | null; roles: string[] }) {
    const [site] = await db.select().from(sites).where(eq(sites.id, id)).limit(1);
    if (!site) throw new NotFoundException("site not found");
    if (!user.roles.includes("platform_admin") && site.orgId !== user.orgId) throw new ForbiddenException();
    return site;
  }

  async create(input: { orgId: string; siteCode: string; name: string }, actorId: string) {
    const [site] = await db.insert(sites).values({
      orgId: input.orgId,
      siteCode: input.siteCode,
      name: input.name,
      status: "active",
    }).returning();
    return site;
  }
}
