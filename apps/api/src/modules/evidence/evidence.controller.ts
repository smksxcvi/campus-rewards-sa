import { BadRequestException, Body, Controller, Get, Headers, Param, Post, Query, Res } from "@nestjs/common";
import type { Response } from "express";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { Public } from "../identity/decorators/roles.decorator.js";
import { Roles } from "../identity/decorators/roles.decorator.js";
import { EvidenceService } from "./evidence.service.js";
import type { Principal } from "../../common/authorization.js";

@Controller("evidence")
@Roles("collector", "verifier", "transfers_officer", "org_admin", "platform_admin")
export class EvidenceController {
  constructor(private svc: EvidenceService) {}

  @Post("upload")
  async upload(
    @Body() body: { orgId?: string; eventId?: string; transferId?: string; type?: "photo" | "doc" | "ticket"; contentType: string; base64: string },
    @CurrentUser() user: Principal,
  ) {
    if (!body.base64) throw new BadRequestException("base64 required");
    const data = Buffer.from(body.base64, "base64");
    return this.svc.store({ ...body, data }, user);
  }

  @Post("signed-url")
  async signed(@Body() body: { evidenceId: string }, @CurrentUser() user: Principal) {
    if (!body.evidenceId) throw new BadRequestException("evidenceId required");
    return this.svc.signedUrl(body.evidenceId, user);
  }

  /** Machine-to-machine scanner callback; authenticated by shared secret. */
  @Public()
  @Post(":id/scan-result")
  scanResult(
    @Param("id") id: string,
    @Body() body: { status: "clean" | "blocked" },
    @Headers("x-scan-secret") secret: string | undefined,
  ) {
    return this.svc.recordScanResult(id, body.status, secret);
  }

  /** Signed URLs are the credential; no bearer token is available to <img>/<a>. */
  @Public()
  @Get("evidence-file")
  async file(@Query("key") key: string, @Query("expires") expires: string, @Query("sig") sig: string, @Res() res: Response) {
    const { data, contentType } = await this.svc.readSigned(key, Number(expires), sig);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(data);
  }
}
