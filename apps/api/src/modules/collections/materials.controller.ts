import { Controller, Get } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { materials, materialVersions } from "../../database/schema/03-catalogue.js";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import type { Principal } from "../../common/authorization.js";

/** Active material versions a collector or verifier may record against. */
@Controller("materials")
@Roles("collector", "verifier", "transfers_officer", "org_admin", "platform_admin")
export class MaterialsController {
  @Get()
  list(@CurrentUser() user: Principal) {
    const scope = user.roles.includes("platform_admin")
      ? undefined
      : user.orgId
        ? eq(materials.orgId, user.orgId)
        : eq(materials.id, "00000000-0000-0000-0000-000000000000");
    return db
      .select({
        id: materialVersions.id,
        materialId: materials.id,
        orgId: materials.orgId,
        materialCode: materials.materialCode,
        displayLabel: materialVersions.displayLabel,
        family: materialVersions.family,
        standardUnit: materialVersions.standardUnit,
        effectiveFrom: materialVersions.effectiveFrom,
        effectiveTo: materialVersions.effectiveTo,
        approvalStatus: materialVersions.approvalStatus,
      })
      .from(materialVersions)
      .innerJoin(materials, eq(materials.id, materialVersions.materialId))
      .where(and(eq(materialVersions.approvalStatus, "active"), scope))
      .orderBy(materials.materialCode, materialVersions.version);
  }
}
