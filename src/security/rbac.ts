import { Permission, PublicUser, UserRole } from '../types';

/**
 * Role-Based Access Control (RBAC) Matrix
 * Enforces strict permission boundaries across Administrator, Receptionist, and Student roles.
 */
const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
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
    'book:browse',
    'book:review',
    'book:social',
    'campus:view_schedule',
    'campus:manage_tasks',
    'campus:manage_schedule',
    'campus:admin_dashboard',
  ]),
  RECEPTIONIST: new Set<Permission>([
    'visitor:register',
    'visitor:checkin_checkout',
    'visitor:view_current',
    'visitor:view_logs',
    'approval:view',
    'book:browse',
    'book:review',
    'book:social',
  ]),
  STUDENT: new Set<Permission>([
    'book:browse',
    'book:review',
    'book:social',
    'campus:view_schedule',
    'campus:attendance_self',
  ]),
};

export class AuthorizationError extends Error {
  public readonly statusCode = 403;
  constructor(message: string) {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function requirePermission(
  actor: PublicUser | null | undefined,
  permission: Permission
): asserts actor is PublicUser {
  if (!actor) {
    throw new AuthorizationError('Authentication required.');
  }
  if (!actor.isActive) {
    throw new AuthorizationError('User account is deactivated.');
  }
  if (!hasPermission(actor.role, permission)) {
    throw new AuthorizationError(
      `Access denied: role "${actor.role}" lacks permission "${permission}".`
    );
  }
}
