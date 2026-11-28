import { Permission, PublicUser, UserRole } from '../types';

/**
 * Role-Based Access Control (RBAC) Matrix
 *
 * Security Control #2: Receptionists and Administrators have strictly separated permissions.
 * Every sensitive service action invokes `requirePermission(actor, permission)` before
 * reading unmasked PII or mutating records.
 */
const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  RECEPTIONIST: new Set<Permission>([
    'visitor:register',
    'visitor:checkin_checkout',
    'visitor:view_current',
    'visitor:view_logs',
    'approval:view',
  ]),
  ADMIN: new Set<Permission>([
    'visitor:register',
    'visitor:checkin_checkout',
    'visitor:view_current',
    'visitor:view_logs',
    'visitor:view_unmasked_pii',
    'visitor:edit',
    'visitor:archive',
    'approval:view',
    'approval:decide',
    'report:generate',
    'staff:manage',
    'audit:view',
  ]),
};

export class AuthorizationError extends Error {
  public readonly code = 'FORBIDDEN';
  public readonly statusCode = 403;

  constructor(message: string) {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function getPermissionsForRole(role: UserRole): Permission[] {
  return Array.from(ROLE_PERMISSIONS[role] ?? []);
}

export function requirePermission(
  actor: PublicUser | null | undefined,
  permission: Permission
): asserts actor is PublicUser {
  if (!actor) {
    throw new AuthorizationError('Authentication required to perform this action.');
  }
  if (!actor.isActive) {
    throw new AuthorizationError('User account is disabled. Contact an administrator.');
  }
  if (!hasPermission(actor.role, permission)) {
    throw new AuthorizationError(
      `Access denied: role "${actor.role}" lacks required permission "${permission}".`
    );
  }
}
