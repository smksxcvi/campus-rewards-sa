import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { sites, organisations } from "../../database/schema/01-tenants.js";
import { Principal, resolveOrgId, requireText } from "../../common/authorization.js";

@Injectable()
export class SitesService {
  async listForUser(user: Principal) {
    if (user.roles.includes("platform_admin")) return db.select().from(sites);
    if (!user.orgId) return [];
    return db.select().from(sites).where(eq(sites.orgId, user.orgId));
  }

  async findById(id: string, user: Principal) {
    const [site] = await db.select().from(sites).where(eq(sites.id, id)).limit(1);
    if (!site) throw new NotFoundException("site not found");
    if (!user.roles.includes("platform_admin") && site.orgId !== user.orgId) throw new ForbiddenException();
    return site;
  }

  async create(input: { orgId?: string; siteCode: string; name: string }, user: Principal) {
    const orgId = resolveOrgId(user, input.orgId);
    const [org] = await db.select().from(organisations).where(eq(organisations.id, orgId)).limit(1);
    if (!org) throw new BadRequestException("organisation not found");

    const siteCode = requireText(input.siteCode, "siteCode");
    const name = requireText(input.name, "name");
    try {
      const [site] = await db
        .insert(sites)
        .values({ orgId, siteCode, name, status: "active" })
        .returning();
      return site;
    } catch (error) {
      if ((error as { code?: string })?.code === "23505") {
        throw new ConflictException("siteCode is already used by this organisation");
      }
      throw error;
    }
  }
}
