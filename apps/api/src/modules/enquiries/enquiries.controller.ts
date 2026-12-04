import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { Public, Roles } from "../identity/decorators/roles.decorator.js";
import { EnquiriesService } from "./enquiries.service.js";

@Controller("enquiries")
export class EnquiriesController {
  constructor(private svc: EnquiriesService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  create(@Body() body: unknown) {
    return this.svc.create((body ?? {}) as Record<string, unknown>);
  }

  @Roles("platform_admin")
  @Get()
  list(@Query("limit") limit?: string) {
    return this.svc.list(limit ? Number(limit) : undefined);
  }
}
