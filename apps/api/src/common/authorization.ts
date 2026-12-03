import { BadRequestException, ForbiddenException } from "@nestjs/common";

/** The authenticated principal attached to the request by JwtStrategy. */
export interface Principal {
  sub: string;
  orgId: string | null;
  roles: string[];
}

export function isPlatformAdmin(user: Principal): boolean {
  return user.roles.includes("platform_admin");
}

/**
 * Resolve the organisation a write belongs to.
 *
 * Non-platform users are always pinned to the organisation in their verified
 * session; a client-supplied orgId may only confirm it, never change it.
 * Platform administrators must name the target organisation explicitly.
 */
export function resolveOrgId(user: Principal, requested?: string | null): string {
  if (isPlatformAdmin(user)) {
    if (!requested) throw new BadRequestException("orgId is required for platform administrators");
    return requested;
  }
  if (!user.orgId) throw new ForbiddenException("missing organisation scope");
  if (requested && requested !== user.orgId) throw new ForbiddenException("organisation scope mismatch");
  return user.orgId;
}

/** Read access check for a record that already carries an orgId. */
export function assertOrgAccess(user: Principal, orgId: string): void {
  if (!isPlatformAdmin(user) && user.orgId !== orgId) {
    throw new ForbiddenException("organisation scope mismatch");
  }
}

/** Parse a required non-negative number without accepting NaN/Infinity. */
export function nonNegativeNumber(value: unknown, field: string): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    throw new BadRequestException(`${field} must be a non-negative number`);
  }
  return n;
}

export function positiveNumber(value: unknown, field: string): number {
  const n = nonNegativeNumber(value, field);
  if (n <= 0) throw new BadRequestException(`${field} must be greater than zero`);
  return n;
}

export function requireText(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new BadRequestException(`${field} is required`);
  }
  return value.trim();
}
