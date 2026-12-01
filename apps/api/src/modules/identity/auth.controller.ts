import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import { AuthService } from "./auth.service.js";
import { JwtAuthGuard } from "./guards/jwt-auth.guard.js";
import { CurrentUser } from "./decorators/current-user.decorator.js";
import { Public } from "./decorators/roles.decorator.js";
import { LoginDto, MfaVerifyDto, RefreshDto } from "./dto/auth.dto.js";

@Controller("auth")
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = (await this.auth.login(dto.email, dto.password)) as { mfaRequired?: boolean; refreshToken?: string };
    if (!result.mfaRequired && result.refreshToken) {
      res.cookie("refresh_token", result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/auth/refresh", maxAge: 14 * 24 * 60 * 60 * 1000 });
    }
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post("mfa/verify")
  @HttpCode(HttpStatus.OK)
  async mfaVerify(@Body() dto: MfaVerifyDto, @Res({ passthrough: true }) res: Response) {
    const result = (await this.auth.verifyMfa(dto.mfaToken, dto.code)) as { refreshToken?: string };
    if (result.refreshToken) {
      res.cookie("refresh_token", result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/auth/refresh", maxAge: 14 * 24 * 60 * 60 * 1000 });
    }
    return result;
  }

  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: { cookies?: { refresh_token?: string } }, @Body() dto: RefreshDto, @Res({ passthrough: true }) res: Response) {
    const token = dto.refreshToken ?? req.cookies?.refresh_token;
    if (!token) throw new (await import("@nestjs/common")).UnauthorizedException("missing refresh token");
    const result = (await this.auth.refresh(token)) as { refreshToken?: string };
    if (result.refreshToken) {
      res.cookie("refresh_token", result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/auth/refresh", maxAge: 14 * 24 * 60 * 60 * 1000 });
    }
    return result;
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie("refresh_token", { path: "/auth/refresh" });
    return;
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  me(@CurrentUser() user: unknown) {
    return user;
  }
}
