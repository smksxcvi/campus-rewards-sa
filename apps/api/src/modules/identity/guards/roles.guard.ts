import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorators/roles.decorator.js";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!required || required.length === 0) return true; // default-deny handled by JwtAuthGuard for authed routes; public routes skip
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { roles?: string[] } | undefined;
    if (!user?.roles?.some((r) => required.includes(r))) throw new ForbiddenException();
    return true;
  }
}
