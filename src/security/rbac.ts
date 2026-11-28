import { Permission, PublicUser, UserRole } from '../types';

/**
 * Role-Based Access Control (RBAC) Matrix
<<<<<<< HEAD
 * Enforces strict permission boundaries across Administrator, Receptionist, and Student roles.
 */
const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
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
<<<<<<< HEAD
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
=======
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  ]),
};

export class AuthorizationError extends Error {
<<<<<<< HEAD
  public readonly statusCode = 403;
=======
  public readonly code = 'FORBIDDEN';
  public readonly statusCode = 403;

>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  constructor(message: string) {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

<<<<<<< HEAD
=======
export function getPermissionsForRole(role: UserRole): Permission[] {
  return Array.from(ROLE_PERMISSIONS[role] ?? []);
}

>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
export function requirePermission(
  actor: PublicUser | null | undefined,
  permission: Permission
): asserts actor is PublicUser {
  if (!actor) {
<<<<<<< HEAD
    throw new AuthorizationError('Authentication required.');
  }
  if (!actor.isActive) {
    throw new AuthorizationError('User account is deactivated.');
  }
  if (!hasPermission(actor.role, permission)) {
    throw new AuthorizationError(
      `Access denied: role "${actor.role}" lacks permission "${permission}".`
=======
    throw new AuthorizationError('Authentication required to perform this action.');
  }
  if (!actor.isActive) {
    throw new AuthorizationError('User account is disabled. Contact an administrator.');
  }
  if (!hasPermission(actor.role, permission)) {
    throw new AuthorizationError(
      `Access denied: role "${actor.role}" lacks required permission "${permission}".`
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    );
  }
}
