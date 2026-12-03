import { Body, Controller, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { CsvImportService } from "./csv-import.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("collections")
export class CsvImportController {
  constructor(private svc: CsvImportService) {}

  @Roles("collector", "org_admin", "platform_admin")
  @Post("import-csv")
  async import(
    @Body() body: { csv: string; orgId?: string; siteId?: string; materialVersionId?: string },
    @CurrentUser() user: Principal,
  ) {
    return this.svc.importCollectionsCsv(body.csv ?? "", user, {
      orgId: body.orgId,
      siteId: body.siteId,
      materialVersionId: body.materialVersionId,
    });
  }
}
