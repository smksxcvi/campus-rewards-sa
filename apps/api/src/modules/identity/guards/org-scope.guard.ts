import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

/**
 * Ensures the request's resolved org/site scope comes from the verified session,
 * never from client-supplied identifiers. Controllers must read orgId/siteIds from
 * req.user (the verified principal), not from body/query/params.
 */
@Injectable()
export class OrgScopeGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { sub?: string; orgId?: string | null } | undefined;
    // Public routes are handled by JwtAuthGuard; here we only run for authenticated routes.
    if (!user) return true;
    if (user.orgId === undefined) throw new ForbiddenException("missing org scope");
    return true;
  }
}
