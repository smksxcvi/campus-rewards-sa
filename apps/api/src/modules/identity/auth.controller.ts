import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import { AuthService } from "./auth.service.js";
import { JwtAuthGuard } from "./guards/jwt-auth.guard.js";
import { CurrentUser } from "./decorators/current-user.decorator.js";
import { Public } from "./decorators/roles.decorator.js";
import {
  ChangePasswordDto,
  LoginDto,
  MfaActivateDto,
  MfaEnrolDto,
  MfaRecoveryDto,
  MfaVerifyDto,
  RefreshDto,
} from "./dto/auth.dto.js";
import type { Principal } from "../../common/authorization.js";

const REFRESH_COOKIE = "refresh_token";
const REFRESH_PATH = "/auth";
const REFRESH_MAX_AGE = 14 * 24 * 60 * 60 * 1000;

function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: REFRESH_PATH,
    maxAge: REFRESH_MAX_AGE,
  };
}

function setRefreshCookie(res: Response, refreshToken: string | undefined) {
  if (!refreshToken) return;
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
}

@Controller("auth")
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = (await this.auth.login(dto.email, dto.password)) as { refreshToken?: string };
    setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post("mfa/verify")
  @HttpCode(HttpStatus.OK)
  async mfaVerify(@Body() dto: MfaVerifyDto, @Res({ passthrough: true }) res: Response) {
    const result = (await this.auth.verifyMfa(dto.mfaToken, dto.code)) as { refreshToken?: string };
    setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post("mfa/recovery")
  @HttpCode(HttpStatus.OK)
  async mfaRecovery(@Body() dto: MfaRecoveryDto, @Res({ passthrough: true }) res: Response) {
    const result = (await this.auth.verifyRecovery(dto.mfaToken, dto.code)) as { refreshToken?: string };
    setRefreshCookie(res, result.refreshToken);
    return result;
  }

  /** Begin MFA enrolment using the short-lived token returned by login. */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("mfa/enrol")
  @HttpCode(HttpStatus.OK)
  enrol(@Body() dto: MfaEnrolDto) {
    return this.auth.enrolMfa(dto.enrolToken);
  }

  /** Confirm the authenticator code; returns one-time recovery codes and a session. */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("mfa/activate")
  @HttpCode(HttpStatus.OK)
  async activate(@Body() dto: MfaActivateDto, @Res({ passthrough: true }) res: Response) {
    const result = (await this.auth.activateMfa(dto.enrolToken, dto.code)) as { refreshToken?: string };
    setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: { cookies?: Record<string, string | undefined> },
    @Body() dto: RefreshDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = dto.refreshToken ?? req.cookies?.[REFRESH_COOKIE];
    if (!token) throw new (await import("@nestjs/common")).UnauthorizedException("missing refresh token");
    const result = (await this.auth.refresh(token)) as { refreshToken?: string };
    setRefreshCookie(res, result.refreshToken);
    return result;
  }

  /**
   * Revoke the refresh session and clear the cookie. Public so that an expired
   * access token cannot trap a user in a signed-in state.
   */
  @Public()
  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() req: { cookies?: Record<string, string | undefined> },
    @Body() dto: RefreshDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logoutWithRefresh(dto?.refreshToken ?? req.cookies?.[REFRESH_COOKIE]);
    res.clearCookie(REFRESH_COOKIE, { path: REFRESH_PATH });
  }

  @UseGuards(JwtAuthGuard)
  @Post("password")
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(@Body() dto: ChangePasswordDto, @CurrentUser() user: Principal) {
    await this.auth.changePassword(user.sub, dto.currentPassword, dto.newPassword);
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  me(@CurrentUser() user: unknown) {
    return user;
  }
}
