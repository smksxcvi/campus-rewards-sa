import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { IS_PUBLIC_KEY, ROLES_KEY } from "../decorators/roles.decorator.js";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;

    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, targets);
    if (!required || required.length === 0) return true; // default-deny handled by JwtAuthGuard for authed routes
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { roles?: string[] } | undefined;
    if (!user?.roles?.some((role) => required.includes(role))) throw new ForbiddenException();
    return true;
  }
}
