import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuditModule } from "../audit/audit.module.js";
import { AuthService } from "./auth.service.js";
import { MfaService } from "./mfa.service.js";
import { UsersService } from "./users.service.js";
import { JwtStrategy } from "./strategies/jwt.strategy.js";
import { AuthController } from "./auth.controller.js";
import { MfaController } from "./mfa.controller.js";
import { JwtAuthGuard } from "./guards/jwt-auth.guard.js";
import { RolesGuard } from "./guards/roles.guard.js";
import { OrgScopeGuard } from "./guards/org-scope.guard.js";

const jwtSecret = process.env.JWT_SIGNING_KEY;
if (process.env.NODE_ENV === "production" && !jwtSecret) {
  throw new Error("JWT_SIGNING_KEY is required in production");
}

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: "jwt" }),
    JwtModule.register({
      secret: jwtSecret ?? "dev-only-insecure-key-change-me",
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
    AuditModule,
  ],
  controllers: [AuthController, MfaController],
  providers: [AuthService, MfaService, UsersService, JwtStrategy, JwtAuthGuard, RolesGuard, OrgScopeGuard],
  exports: [AuthService, MfaService, UsersService, JwtAuthGuard, RolesGuard, OrgScopeGuard],
})
export class IdentityModule {}
