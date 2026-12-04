import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { pool } from "../database/db.js";
import { Public } from "../modules/identity/decorators/roles.decorator.js";

const VERSION = process.env.APP_VERSION ?? "0.1.0";

@Controller()
export class HealthController {
  /** Liveness: the process can answer HTTP. Does not touch dependencies. */
  @Public()
  @Get("healthz")
  check() {
    return {
      status: "ok",
      service: "crsa-api",
      version: VERSION,
      uptimeSeconds: Math.round(process.uptime()),
    };
  }

  /** Readiness: the API can reach its database and serve requests. */
  @Public()
  @Get("readyz")
  async ready() {
    try {
      await pool.query("select 1");
    } catch {
      throw new ServiceUnavailableException({
        status: "unavailable",
        service: "crsa-api",
        checks: { database: "unavailable" },
      });
    }
    return {
      status: "ok",
      service: "crsa-api",
      version: VERSION,
      checks: { database: "ok" },
    };
  }
}
