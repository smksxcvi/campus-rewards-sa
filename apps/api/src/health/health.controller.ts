import { Controller, Get } from "@nestjs/common";

@Controller("healthz")
export class HealthController {
  @Get()
  check() {
    return { status: "ok", service: "crsa-api", version: "0.1.0" };
  }
}
