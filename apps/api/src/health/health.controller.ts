import { Controller, Get } from "@nestjs/common";
import { Public } from "../modules/identity/decorators/roles.decorator.js";

@Controller("healthz")
export class HealthController {
  @Public()
  @Get()
  check() {
    return { status: "ok", service: "crsa-api", version: "0.1.0" };
  }
}
