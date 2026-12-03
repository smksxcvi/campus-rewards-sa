import { Body, Controller, Get, Post, Query, Req, Res, BadRequestException } from "@nestjs/common";
import type { Response } from "express";
import { CurrentUser } from "../identity/decorators/current-user.decorator.js";
import { EvidenceService } from "./evidence.service.js";

@Controller("evidence")
export class EvidenceController {
  constructor(private svc: EvidenceService) {}

  @Post("upload")
  async upload(@Body() body: { eventId?: string; transferId?: string; type?: "photo" | "doc" | "ticket"; contentType: string; base64: string }, @CurrentUser() u: any) {
    if (!body.base64) throw new BadRequestException("base64 required");
    const data = Buffer.from(body.base64, "base64");
    return this.svc.store({ orgId: u.orgId, eventId: body.eventId, transferId: body.transferId, type: body.type ?? "photo", contentType: body.contentType, data, uploadedBy: u.sub });
  }

  @Post("signed-url")
  async signed(@Body() body: { objectKey: string }) { return { url: this.svc.signedUrl(body.objectKey) }; }

  @Get("evidence-file")
  async file(@Query("key") key: string, @Query("expires") expires: string, @Query("sig") sig: string, @Res() res: Response) {
    const buf = await this.svc.readSigned(key, Number(expires), sig);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    res.send(buf);
  }
}
