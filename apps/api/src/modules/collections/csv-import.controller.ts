import { Body, Controller, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { CsvImportService } from "./csv-import.service.js";

@Controller("collections")
export class CsvImportController {
  constructor(private svc: CsvImportService) {}
  @Post("import-csv")
  async import(@Body() body: { csv: string; siteId?: string; materialVersionId?: string }, @CurrentUser() u: any) {
    return this.svc.importCollectionsCsv(body.csv ?? "", u.orgId, u.sub, { siteId: body.siteId, materialVersionId: body.materialVersionId });
  }
}
