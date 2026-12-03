import { Body, Controller, Param, Post } from "@nestjs/common";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { VerificationService } from "./verification.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("collections")
export class VerificationController {
  constructor(private svc: VerificationService) {}

  @Roles("verifier", "org_admin", "platform_admin")
  @Post(":id/verify")
  verify(@Param("id") id: string, @Body() body: any, @CurrentUser() user: Principal) {
    return this.svc.verify(
      id,
      {
        acceptedQuantity: body.acceptedQuantity,
        rejectedQuantity: body.rejectedQuantity ?? "0",
        reasonCodes: body.reasonCodes,
        qualityCategory: body.qualityCategory,
        contaminationPct: body.contaminationPct,
      },
      user,
    );
  }
}
