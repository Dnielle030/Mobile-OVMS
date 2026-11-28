import {
  ActivityLog,
  AuditAction,
  AuthSession,
  CheckInMethod,
  LeaveApplication,
  PublicUser,
  ReportPeriod,
  RetentionPolicy,
  StaffUser,
  UserRole,
  VisitStatus,
  VisitorRecord,
  VisitorReport,
} from '../types';
import {
  createId,
  generateSessionToken,
  hashPassword,
  signQrPayload,
  verifyPassword,
  verifyQrPayload,
} from '../security/crypto';
import { computeStayDurationMinutes, getTodayIsoDate } from '../security/dataPrivacy';
import { requirePermission } from '../security/rbac';
import {
  ValidationError,
  VisitorFormInput,
  sanitizeText,
  validateLoginInput,
  validateStaffAccountInput,
  validateVisitorInput,
} from '../security/validation';
import { readJsonItem, writeJsonItem } from './storage';

/**
 * End-to-End Visitor Management Service Layer
 *
 * Implements authentication, RBAC guards, validation, QR check-in/out integrity,
 * approvals, reporting, retention/archiving, and immutable activity logging.
 * Persists state in AsyncStorage so the mobile app works immediately offline/on device
 * while mirroring the exact contract of `backend/server.js`.
 */

const DB_KEY = 'ovms_local_db_v1';
const SESSION_DURATION_MS = 1000 * 60 * 60 * 8; // 8-hour work shift session
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 1000 * 60 * 2; // 2-minute brute-force throttle

interface LocalDatabase {
  users: StaffUser[];
  visitors: VisitorRecord[];
  leaves: LeaveApplication[];
  logs: ActivityLog[];
  retention: RetentionPolicy;
}

interface FailedLoginTracker {
  count: number;
  lockedUntil?: number;
}

const failedAttempts = new Map<string, FailedLoginTracker>();
let initPromise: Promise<LocalDatabase> | null = null;

function toPublicUser(user: StaffUser): PublicUser {
  const { passwordHash: _omitted, ...safe } = user;
  return safe;
}

function daysAgoIsoDate(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isoAtDaysAgo(daysAgo: number, hour: number, minute: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  dt.setHours(hour, minute, 0, 0);
  return dt.toISOString();
}

async function seedDatabase(): Promise<LocalDatabase> {
  const today = getTodayIsoDate();

  const adminPass = await hashPassword('Admin@2026');
  const staffPass = await hashPassword('Staff@2026');

  const users: StaffUser[] = [
    {
      id: 'usr_admin_01',
      username: 'admin',
      fullName: 'Elena Santos',
      email: 'elena.santos@office.gov',
      role: 'ADMIN',
      department: 'Administration & Security',
      isActive: true,
      passwordHash: adminPass,
      createdAt: isoAtDaysAgo(60, 8, 0),
      lastLoginAt: isoAtDaysAgo(0, 8, 5),
    },
    {
      id: 'usr_recep_01',
      username: 'receptionist',
      fullName: 'Marco Reyes',
      email: 'marco.reyes@office.gov',
      role: 'RECEPTIONIST',
      department: 'Front Desk',
      isActive: true,
      passwordHash: staffPass,
      createdAt: isoAtDaysAgo(45, 8, 0),
      lastLoginAt: isoAtDaysAgo(0, 7, 50),
    },
    {
      id: 'usr_recep_02',
      username: 'claire.desk',
      fullName: 'Claire Mendoza',
      email: 'claire.mendoza@office.gov',
      role: 'RECEPTIONIST',
      department: 'Front Desk',
      isActive: true,
      passwordHash: staffPass,
      createdAt: isoAtDaysAgo(20, 8, 0),
    },
  ];

  const visitorsSeed: Array<Omit<VisitorRecord, 'qrPayload'>> = [
    {
      id: 'vis_1001',
      badgeCode: 'V-2026-1001',
      fullName: 'Daniela Cruz',
      contactNumber: '09171234501',
      companyOrAddress: 'Apex Tech Solutions',
      purpose: 'IT Security Audit Meeting',
      hostEmployee: 'Engr. Ramon Villanueva',
      department: 'IT Department',
      arrivalDate: today,
      timeIn: isoAtDaysAgo(0, 9, 15),
      timeOut: null,
      status: 'CHECKED_IN',
      checkInMethod: 'QR_CODE',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Marco Reyes',
      approvedByUserId: 'usr_admin_01',
      approvedByName: 'Elena Santos',
      notes: 'Brought laptop (Asset tag #IT-441)',
      updatedAt: isoAtDaysAgo(0, 9, 15),
    },
    {
      id: 'vis_1002',
      badgeCode: 'V-2026-1002',
      fullName: 'Gabriel Lim',
      contactNumber: '09182345612',
      companyOrAddress: 'Metro Courier Services',
      purpose: 'Legal Document Delivery',
      hostEmployee: 'Atty. Sofia Navarro',
      department: 'Legal & Compliance',
      arrivalDate: today,
      timeIn: isoAtDaysAgo(0, 10, 5),
      timeOut: null,
      status: 'CHECKED_IN',
      checkInMethod: 'MANUAL',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Marco Reyes',
      updatedAt: isoAtDaysAgo(0, 10, 5),
    },
    {
      id: 'vis_1003',
      badgeCode: 'V-2026-1003',
      fullName: 'Patricia Tan',
      contactNumber: '09209876543',
      companyOrAddress: 'Northstar Consultancy',
      purpose: 'Vendor Onboarding Briefing',
      hostEmployee: 'Dir. Lourdes Bautista',
      department: 'Procurement',
      arrivalDate: today,
      timeIn: null,
      timeOut: null,
      status: 'PENDING_APPROVAL',
      checkInMethod: 'QR_CODE',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Marco Reyes',
      notes: 'Requires restricted server room escort approval',
      updatedAt: isoAtDaysAgo(0, 8, 30),
    },
    {
      id: 'vis_1004',
      badgeCode: 'V-2026-1004',
      fullName: 'Rafael Aquino',
      contactNumber: '09175559012',
      companyOrAddress: 'Civic Engineers Group',
      purpose: 'Facility Inspection',
      hostEmployee: 'Engr. Jose Mercado',
      department: 'Facilities',
      arrivalDate: today,
      timeIn: isoAtDaysAgo(0, 8, 10),
      timeOut: isoAtDaysAgo(0, 9, 45),
      status: 'CHECKED_OUT',
      checkInMethod: 'MANUAL',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Marco Reyes',
      checkedOutByUserId: 'usr_recep_01',
      checkedOutByName: 'Marco Reyes',
      updatedAt: isoAtDaysAgo(0, 9, 45),
    },
    {
      id: 'vis_1005',
      badgeCode: 'V-2026-1005',
      fullName: 'Hannah Dizon',
      contactNumber: '09193334455',
      companyOrAddress: 'Peak HR Partners',
      purpose: 'Applicant Final Interview',
      hostEmployee: 'Ms. Bea Alonzo',
      department: 'Human Resources',
      arrivalDate: daysAgoIsoDate(2),
      timeIn: isoAtDaysAgo(2, 13, 20),
      timeOut: isoAtDaysAgo(2, 14, 50),
      status: 'CHECKED_OUT',
      checkInMethod: 'QR_CODE',
      registeredByUserId: 'usr_recep_02',
      registeredByName: 'Claire Mendoza',
      checkedOutByUserId: 'usr_recep_02',
      checkedOutByName: 'Claire Mendoza',
      updatedAt: isoAtDaysAgo(2, 14, 50),
    },
    {
      id: 'vis_1006',
      badgeCode: 'V-2026-1006',
      fullName: 'Victor Soriano',
      contactNumber: '09164448899',
      companyOrAddress: 'External Auditor',
      purpose: 'Quarterly Financial Review',
      hostEmployee: 'Mr. Carlo Gomez',
      department: 'Finance',
      arrivalDate: daysAgoIsoDate(12),
      timeIn: isoAtDaysAgo(12, 9, 0),
      timeOut: isoAtDaysAgo(12, 16, 15),
      status: 'CHECKED_OUT',
      checkInMethod: 'MANUAL',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Marco Reyes',
      checkedOutByUserId: 'usr_recep_01',
      checkedOutByName: 'Marco Reyes',
      updatedAt: isoAtDaysAgo(12, 16, 15),
    },
    {
      id: 'vis_1007',
      badgeCode: 'V-2026-1007',
      fullName: 'Nadia Flores',
      contactNumber: '09152223344',
      companyOrAddress: 'Skyline Telecom',
      purpose: 'Fiber Line Maintenance',
      hostEmployee: 'Engr. Ramon Villanueva',
      department: 'IT Department',
      arrivalDate: daysAgoIsoDate(120),
      timeIn: isoAtDaysAgo(120, 10, 0),
      timeOut: isoAtDaysAgo(120, 12, 30),
      status: 'CHECKED_OUT',
      checkInMethod: 'MANUAL',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Marco Reyes',
      checkedOutByUserId: 'usr_recep_01',
      checkedOutByName: 'Marco Reyes',
      updatedAt: isoAtDaysAgo(120, 12, 30),
    },
  ];

  const visitors: VisitorRecord[] = await Promise.all(
    visitorsSeed.map(async (item) => ({
      ...item,
      qrPayload: await signQrPayload(item.id, item.badgeCode),
    }))
  );

  const leaves: LeaveApplication[] = [
    {
      id: 'lv_301',
      staffUserId: 'usr_recep_01',
      staffName: 'Marco Reyes',
      department: 'Front Desk',
      leaveType: 'VACATION',
      startDate: daysAgoIsoDate(-5),
      endDate: daysAgoIsoDate(-6),
      reason: 'Scheduled family out-of-town trip',
      status: 'PENDING',
      createdAt: isoAtDaysAgo(1, 16, 0),
    },
    {
      id: 'lv_302',
      staffUserId: 'usr_recep_02',
      staffName: 'Claire Mendoza',
      department: 'Front Desk',
      leaveType: 'SICK',
      startDate: daysAgoIsoDate(4),
      endDate: daysAgoIsoDate(4),
      reason: 'Medical checkup and rest',
      status: 'APPROVED',
      reviewedByName: 'Elena Santos',
      reviewedAt: isoAtDaysAgo(3, 9, 10),
      createdAt: isoAtDaysAgo(4, 7, 30),
    },
  ];

  const logs: ActivityLog[] = [
    {
      id: 'log_001',
      timestamp: isoAtDaysAgo(0, 10, 5),
      actorUserId: 'usr_recep_01',
      actorName: 'Marco Reyes',
      actorRole: 'RECEPTIONIST',
      action: 'VISITOR_REGISTERED',
      targetType: 'VISITOR',
      targetId: 'vis_1002',
      summary: 'Registered and checked in Gabriel Lim (Legal & Compliance).',
    },
    {
      id: 'log_002',
      timestamp: isoAtDaysAgo(0, 9, 45),
      actorUserId: 'usr_recep_01',
      actorName: 'Marco Reyes',
      actorRole: 'RECEPTIONIST',
      action: 'VISITOR_CHECKED_OUT',
      targetType: 'VISITOR',
      targetId: 'vis_1004',
      summary: 'Checked out Rafael Aquino (Badge V-2026-1004).',
    },
    {
      id: 'log_003',
      timestamp: isoAtDaysAgo(0, 9, 15),
      actorUserId: 'usr_recep_01',
      actorName: 'Marco Reyes',
      actorRole: 'RECEPTIONIST',
      action: 'VISITOR_QR_SCANNED',
      targetType: 'VISITOR',
      targetId: 'vis_1001',
      summary: 'QR check-in completed for Daniela Cruz (IT Department).',
    },
    {
      id: 'log_004',
      timestamp: isoAtDaysAgo(0, 8, 30),
      actorUserId: 'usr_recep_01',
      actorName: 'Marco Reyes',
      actorRole: 'RECEPTIONIST',
      action: 'VISITOR_REGISTERED',
      targetType: 'VISITOR',
      targetId: 'vis_1003',
      summary: 'Submitted pre-registration approval request for Patricia Tan.',
    },
  ];

  const db: LocalDatabase = {
    users,
    visitors,
    leaves,
    logs,
    retention: {
      retentionDays: 90,
      autoArchiveEnabled: false,
    },
  };

  await writeJsonItem(DB_KEY, db);
  return db;
}

async function getDb(): Promise<LocalDatabase> {
  if (!initPromise) {
    initPromise = (async () => {
      const existing = await readJsonItem<LocalDatabase>(DB_KEY);
      if (existing && Array.isArray(existing.users) && Array.isArray(existing.visitors)) {
        return existing;
      }
      return seedDatabase();
    })();
  }
  return initPromise;
}

async function saveDb(db: LocalDatabase): Promise<void> {
  await writeJsonItem(DB_KEY, db);
}

function appendAudit(
  db: LocalDatabase,
  actor: PublicUser | { id: string; fullName: string; role: UserRole | 'SYSTEM' },
  action: AuditAction,
  targetType: ActivityLog['targetType'],
  summary: string,
  targetId?: string,
  metadata?: Record<string, string | number | boolean>
): void {
  db.logs.unshift({
    id: createId('log'),
    timestamp: new Date().toISOString(),
    actorUserId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    targetType,
    targetId,
    summary,
    metadata,
  });
}

export const visitorService = {
  async login(rawUsername: string, rawPassword: string): Promise<AuthSession> {
    const { username, password } = validateLoginInput(rawUsername, rawPassword);
    const db = await getDb();

    const tracker = failedAttempts.get(username);
    if (tracker?.lockedUntil && tracker.lockedUntil > Date.now()) {
      const waitSec = Math.ceil((tracker.lockedUntil - Date.now()) / 1000);
      throw new Error(`Account temporarily locked due to failed attempts. Try again in ${waitSec}s.`);
    }

    const user = db.users.find((u) => u.username.toLowerCase() === username);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      const nextCount = (tracker?.count ?? 0) + 1;
      failedAttempts.set(username, {
        count: nextCount,
        lockedUntil: nextCount >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : undefined,
      });

      appendAudit(
        db,
        { id: user?.id ?? 'unknown', fullName: username, role: 'SYSTEM' },
        'AUTH_LOGIN_FAILED',
        'SESSION',
        `Failed login attempt #${nextCount} for username "${username}".`
      );
      await saveDb(db);
      throw new Error('Invalid username or password.');
    }

    if (!user.isActive) {
      appendAudit(
        db,
        toPublicUser(user),
        'AUTH_LOGIN_FAILED',
        'SESSION',
        `Blocked login attempt for disabled account "${username}".`
      );
      await saveDb(db);
      throw new Error('This staff account has been deactivated by an administrator.');
    }

    failedAttempts.delete(username);
    const now = new Date();
    user.lastLoginAt = now.toISOString();
    const publicUser = toPublicUser(user);

    appendAudit(
      db,
      publicUser,
      'AUTH_LOGIN_SUCCESS',
      'SESSION',
      `${publicUser.fullName} (${publicUser.role}) signed in.`
    );
    await saveDb(db);

    return {
      token: await generateSessionToken(),
      user: publicUser,
      issuedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + SESSION_DURATION_MS).toISOString(),
    };
  },

  async logLogout(actor: PublicUser): Promise<void> {
    const db = await getDb();
    appendAudit(db, actor, 'AUTH_LOGOUT', 'SESSION', `${actor.fullName} signed out.`);
    await saveDb(db);
  },

  async getVisitors(
    actor: PublicUser,
    filters?: { search?: string; date?: string; status?: VisitStatus | 'ALL' }
  ): Promise<VisitorRecord[]> {
    requirePermission(actor, 'visitor:view_logs');
    const db = await getDb();
    const q = filters?.search ? sanitizeText(filters.search).toLowerCase() : '';
    const dateFilter = filters?.date?.trim() ?? '';
    const statusFilter = filters?.status ?? 'ALL';

    return db.visitors
      .filter((v) => {
        if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
        if (dateFilter && v.arrivalDate !== dateFilter) return false;
        if (q) {
          const haystack = `${v.fullName} ${v.badgeCode} ${v.purpose} ${v.hostEmployee} ${v.department} ${v.companyOrAddress ?? ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.updatedAt > a.updatedAt ? 1 : -1));
  },

  async getCurrentVisitors(actor: PublicUser): Promise<VisitorRecord[]> {
    requirePermission(actor, 'visitor:view_current');
    const db = await getDb();
    return db.visitors
      .filter((v) => v.status === 'CHECKED_IN')
      .sort((a, b) => (b.timeIn ?? '').localeCompare(a.timeIn ?? ''));
  },

  async registerVisitor(
    actor: PublicUser,
    rawInput: VisitorFormInput,
    options?: { requireApproval?: boolean; checkInMethod?: CheckInMethod }
  ): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:register');
    const input = validateVisitorInput(rawInput);
    const db = await getDb();

    const id = createId('vis');
    const sequence = 1001 + db.visitors.length;
    const badgeCode = `V-${new Date().getFullYear()}-${sequence}`;
    const nowIso = new Date().toISOString();
    const requiresApproval = Boolean(options?.requireApproval);
    const checkInMethod: CheckInMethod = options?.checkInMethod ?? 'MANUAL';
    const qrPayload = await signQrPayload(id, badgeCode);

    const record: VisitorRecord = {
      id,
      badgeCode,
      fullName: input.fullName,
      contactNumber: input.contactNumber,
      companyOrAddress: input.companyOrAddress,
      purpose: input.purpose,
      hostEmployee: input.hostEmployee,
      department: input.department,
      arrivalDate: input.arrivalDate,
      timeIn: requiresApproval ? null : nowIso,
      timeOut: null,
      status: requiresApproval ? 'PENDING_APPROVAL' : 'CHECKED_IN',
      checkInMethod,
      qrPayload,
      registeredByUserId: actor.id,
      registeredByName: actor.fullName,
      notes: input.notes,
      updatedAt: nowIso,
    };

    db.visitors.unshift(record);
    appendAudit(
      db,
      actor,
      'VISITOR_REGISTERED',
      'VISITOR',
      requiresApproval
        ? `Submitted visit approval request for ${record.fullName} (${record.department}).`
        : `Registered and checked in ${record.fullName} (${record.department}) via ${checkInMethod}.`,
      record.id,
      { badgeCode: record.badgeCode, status: record.status }
    );
    await saveDb(db);
    return record;
  },

  async checkInVisitor(
    actor: PublicUser,
    visitorId: string,
    method: CheckInMethod = 'MANUAL'
  ): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:checkin_checkout');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor record not found.');
    if (record.status === 'REJECTED' || record.status === 'ARCHIVED') {
      throw new Error(`Cannot check in a ${record.status.toLowerCase()} visitor.`);
    }
    if (record.status === 'PENDING_APPROVAL') {
      throw new Error('Visit is still pending administrator approval.');
    }
    if (record.status === 'CHECKED_IN') {
      throw new Error(`${record.fullName} is already checked in.`);
    }
    if (record.status === 'CHECKED_OUT') {
      throw new Error('Visitor has already completed their visit. Register a new visit instead.');
    }

    const nowIso = new Date().toISOString();
    record.status = 'CHECKED_IN';
    record.timeIn = nowIso;
    record.checkInMethod = method;
    record.updatedAt = nowIso;

    appendAudit(
      db,
      actor,
      method === 'QR_CODE' ? 'VISITOR_QR_SCANNED' : 'VISITOR_CHECKED_IN',
      'VISITOR',
      `Checked in ${record.fullName} (Badge ${record.badgeCode}) via ${method}.`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  async checkOutVisitor(
    actor: PublicUser,
    visitorId: string,
    method: CheckInMethod = 'MANUAL'
  ): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:checkin_checkout');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor record not found.');
    if (record.status !== 'CHECKED_IN') {
      throw new Error(`Cannot check out: visitor status is "${record.status}".`);
    }

    const nowIso = new Date().toISOString();
    record.status = 'CHECKED_OUT';
    record.timeOut = nowIso;
    record.checkedOutByUserId = actor.id;
    record.checkedOutByName = actor.fullName;
    record.updatedAt = nowIso;

    appendAudit(
      db,
      actor,
      'VISITOR_CHECKED_OUT',
      'VISITOR',
      `Checked out ${record.fullName} (Badge ${record.badgeCode}) via ${method}.`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  async processQrScan(
    actor: PublicUser,
    qrPayload: string
  ): Promise<{ visitor: VisitorRecord; action: 'CHECKED_IN' | 'CHECKED_OUT' }> {
    requirePermission(actor, 'visitor:checkin_checkout');
    const verification = await verifyQrPayload(qrPayload);
    if (!verification.valid || !verification.visitorId) {
      throw new ValidationError(verification.reason ?? 'Invalid QR code.');
    }

    const db = await getDb();
    const record = db.visitors.find((v) => v.id === verification.visitorId);
    if (!record) {
      throw new Error('QR pass does not match any visitor record.');
    }

    if (record.status === 'APPROVED') {
      const updated = await this.checkInVisitor(actor, record.id, 'QR_CODE');
      return { visitor: updated, action: 'CHECKED_IN' };
    }
    if (record.status === 'CHECKED_IN') {
      const updated = await this.checkOutVisitor(actor, record.id, 'QR_CODE');
      return { visitor: updated, action: 'CHECKED_OUT' };
    }
    if (record.status === 'PENDING_APPROVAL') {
      throw new Error(
        `QR pass for ${record.fullName} is pending Admin approval before check-in is allowed.`
      );
    }
    throw new Error(`QR pass cannot be used because visit status is ${record.status}.`);
  },

  async editVisitorRecord(
    actor: PublicUser,
    visitorId: string,
    updates: VisitorFormInput,
    editReason: string
  ): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:edit');
    const cleanReason = sanitizeText(editReason);
    if (cleanReason.length < 5) {
      throw new ValidationError('Provide an audit reason (at least 5 characters) for editing.');
    }
    const validated = validateVisitorInput(updates);
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor record not found.');
    if (record.status === 'ARCHIVED') {
      throw new Error('Archived records are read-only for data integrity.');
    }

    const changedFields: string[] = [];
    if (record.fullName !== validated.fullName) changedFields.push('fullName');
    if (record.contactNumber !== validated.contactNumber) changedFields.push('contactNumber');
    if (record.purpose !== validated.purpose) changedFields.push('purpose');
    if (record.hostEmployee !== validated.hostEmployee) changedFields.push('hostEmployee');
    if (record.department !== validated.department) changedFields.push('department');

    record.fullName = validated.fullName;
    record.contactNumber = validated.contactNumber;
    record.companyOrAddress = validated.companyOrAddress;
    record.purpose = validated.purpose;
    record.hostEmployee = validated.hostEmployee;
    record.department = validated.department;
    record.arrivalDate = validated.arrivalDate;
    record.notes = validated.notes;
    record.updatedAt = new Date().toISOString();

    appendAudit(
      db,
      actor,
      'VISITOR_EDITED',
      'VISITOR',
      `Edited record ${record.badgeCode} (${record.fullName}). Fields: ${changedFields.join(', ') || 'details'}. Reason: ${cleanReason}`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  async decideVisitApproval(
    actor: PublicUser,
    visitorId: string,
    decision: 'APPROVED' | 'REJECTED'
  ): Promise<VisitorRecord> {
    requirePermission(actor, 'approval:decide');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor record not found.');
    if (record.status !== 'PENDING_APPROVAL') {
      throw new Error('Only pending visit requests can be approved or rejected.');
    }

    record.status = decision;
    record.approvedByUserId = actor.id;
    record.approvedByName = actor.fullName;
    record.updatedAt = new Date().toISOString();

    appendAudit(
      db,
      actor,
      decision === 'APPROVED' ? 'VISITOR_APPROVED' : 'VISITOR_REJECTED',
      'VISITOR',
      `${decision === 'APPROVED' ? 'Approved' : 'Rejected'} visit request for ${record.fullName} (${record.badgeCode}).`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  async getLeaveApplications(actor: PublicUser): Promise<LeaveApplication[]> {
    requirePermission(actor, 'approval:view');
    const db = await getDb();
    if (actor.role === 'ADMIN') {
      return [...db.leaves].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return db.leaves
      .filter((l) => l.staffUserId === actor.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async submitLeaveApplication(
    actor: PublicUser,
    input: {
      leaveType: LeaveApplication['leaveType'];
      startDate: string;
      endDate: string;
      reason: string;
    }
  ): Promise<LeaveApplication> {
    const cleanReason = sanitizeText(input.reason);
    if (cleanReason.length < 5) {
      throw new ValidationError('Leave reason must be at least 5 characters.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(input.endDate)) {
      throw new ValidationError('Dates must follow YYYY-MM-DD format.');
    }
    const db = await getDb();
    const item: LeaveApplication = {
      id: createId('lv'),
      staffUserId: actor.id,
      staffName: actor.fullName,
      department: actor.department,
      leaveType: input.leaveType,
      startDate: input.startDate,
      endDate: input.endDate,
      reason: cleanReason,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    db.leaves.unshift(item);
    appendAudit(
      db,
      actor,
      'LEAVE_SUBMITTED',
      'LEAVE',
      `${actor.fullName} submitted ${input.leaveType} leave request (${input.startDate} to ${input.endDate}).`,
      item.id
    );
    await saveDb(db);
    return item;
  },

  async decideLeaveApplication(
    actor: PublicUser,
    leaveId: string,
    decision: 'APPROVED' | 'REJECTED'
  ): Promise<LeaveApplication> {
    requirePermission(actor, 'approval:decide');
    const db = await getDb();
    const leave = db.leaves.find((l) => l.id === leaveId);
    if (!leave) throw new Error('Leave application not found.');
    if (leave.status !== 'PENDING') {
      throw new Error('Leave application has already been processed.');
    }

    leave.status = decision;
    leave.reviewedByName = actor.fullName;
    leave.reviewedAt = new Date().toISOString();

    appendAudit(
      db,
      actor,
      'LEAVE_DECIDED',
      'LEAVE',
      `${decision} leave request of ${leave.staffName} (${leave.startDate} to ${leave.endDate}).`,
      leave.id
    );
    await saveDb(db);
    return leave;
  },

  async generateReport(actor: PublicUser, period: ReportPeriod): Promise<VisitorReport> {
    requirePermission(actor, 'report:generate');
    const db = await getDb();
    const endDate = getTodayIsoDate();
    const daysSpan = period === 'DAILY' ? 0 : period === 'WEEKLY' ? 6 : 29;
    const startDate = daysAgoIsoDate(daysSpan);

    const matching = db.visitors.filter(
      (v) => v.arrivalDate >= startDate && v.arrivalDate <= endDate
    );

    const deptCounts = new Map<string, number>();
    const purposeCounts = new Map<string, number>();
    let totalDuration = 0;
    let durationSamples = 0;

    for (const v of matching) {
      deptCounts.set(v.department, (deptCounts.get(v.department) ?? 0) + 1);
      purposeCounts.set(v.purpose, (purposeCounts.get(v.purpose) ?? 0) + 1);
      if (v.timeIn && v.timeOut) {
        totalDuration += computeStayDurationMinutes(v.timeIn, v.timeOut);
        durationSamples += 1;
      }
    }

    const report: VisitorReport = {
      period,
      generatedAt: new Date().toISOString(),
      generatedBy: actor.fullName,
      startDate,
      endDate,
      totalVisitors: matching.length,
      currentlyInside: matching.filter((v) => v.status === 'CHECKED_IN').length,
      checkedOutCount: matching.filter((v) => v.status === 'CHECKED_OUT').length,
      pendingApprovalCount: matching.filter((v) => v.status === 'PENDING_APPROVAL').length,
      rejectedCount: matching.filter((v) => v.status === 'REJECTED').length,
      qrCheckInCount: matching.filter((v) => v.checkInMethod === 'QR_CODE').length,
      manualCheckInCount: matching.filter((v) => v.checkInMethod === 'MANUAL').length,
      averageDurationMinutes: durationSamples > 0 ? Math.round(totalDuration / durationSamples) : 0,
      byDepartment: Array.from(deptCounts.entries())
        .map(([department, count]) => ({ department, count }))
        .sort((a, b) => b.count - a.count),
      byPurpose: Array.from(purposeCounts.entries())
        .map(([purpose, count]) => ({ purpose, count }))
        .sort((a, b) => b.count - a.count),
      records: matching,
    };

    appendAudit(
      db,
      actor,
      'REPORT_GENERATED',
      'REPORT',
      `Generated ${period} visitor report (${startDate} to ${endDate}, ${matching.length} records).`
    );
    await saveDb(db);
    return report;
  },

  async getActivityLogs(actor: PublicUser): Promise<ActivityLog[]> {
    requirePermission(actor, 'audit:view');
    const db = await getDb();
    return [...db.logs];
  },

  async getStaffUsers(actor: PublicUser): Promise<PublicUser[]> {
    requirePermission(actor, 'staff:manage');
    const db = await getDb();
    return db.users.map(toPublicUser);
  },

  async createStaffUser(
    actor: PublicUser,
    input: {
      username: string;
      fullName: string;
      email: string;
      department: string;
      role: UserRole;
      password: string;
    }
  ): Promise<PublicUser> {
    requirePermission(actor, 'staff:manage');
    validateStaffAccountInput({ ...input, isNew: true });

    const db = await getDb();
    const cleanUsername = sanitizeText(input.username).toLowerCase();
    if (db.users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      throw new ValidationError('Username is already taken.');
    }

    const newUser: StaffUser = {
      id: createId('usr'),
      username: cleanUsername,
      fullName: sanitizeText(input.fullName),
      email: sanitizeText(input.email).toLowerCase(),
      role: input.role,
      department: sanitizeText(input.department),
      isActive: true,
      passwordHash: await hashPassword(input.password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    appendAudit(
      db,
      actor,
      'STAFF_CREATED',
      'STAFF',
      `Created ${newUser.role} account for ${newUser.fullName} (@${newUser.username}).`,
      newUser.id
    );
    await saveDb(db);
    return toPublicUser(newUser);
  },

  async toggleStaffActive(actor: PublicUser, targetUserId: string): Promise<PublicUser> {
    requirePermission(actor, 'staff:manage');
    if (actor.id === targetUserId) {
      throw new Error('Administrators cannot deactivate their own active account.');
    }
    const db = await getDb();
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('Staff account not found.');

    target.isActive = !target.isActive;
    appendAudit(
      db,
      actor,
      'STAFF_UPDATED',
      'STAFF',
      `${target.isActive ? 'Activated' : 'Deactivated'} staff account @${target.username}.`,
      target.id
    );
    await saveDb(db);
    return toPublicUser(target);
  },

  async changeStaffRole(actor: PublicUser, targetUserId: string, role: UserRole): Promise<PublicUser> {
    requirePermission(actor, 'staff:manage');
    if (actor.id === targetUserId && role !== 'ADMIN') {
      throw new Error('Cannot demote your own admin role while signed in.');
    }
    const db = await getDb();
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('Staff account not found.');
    target.role = role;
    appendAudit(
      db,
      actor,
      'STAFF_UPDATED',
      'STAFF',
      `Updated role for @${target.username} to ${role}.`,
      target.id
    );
    await saveDb(db);
    return toPublicUser(target);
  },

  async getRetentionPolicy(actor: PublicUser): Promise<RetentionPolicy> {
    requirePermission(actor, 'visitor:archive');
    const db = await getDb();
    return { ...db.retention };
  },

  async archiveOldVisitorRecords(
    actor: PublicUser,
    retentionDays: number
  ): Promise<{ archivedCount: number; policy: RetentionPolicy }> {
    requirePermission(actor, 'visitor:archive');
    if (!Number.isFinite(retentionDays) || retentionDays < 1 || retentionDays > 3650) {
      throw new ValidationError('Retention period must be between 1 and 3650 days.');
    }
    const db = await getDb();
    const cutoffDate = daysAgoIsoDate(retentionDays);
    const nowIso = new Date().toISOString();
    let archivedCount = 0;

    for (const v of db.visitors) {
      if (
        v.arrivalDate <= cutoffDate &&
        v.status !== 'CHECKED_IN' &&
        v.status !== 'ARCHIVED'
      ) {
        v.status = 'ARCHIVED';
        v.archivedAt = nowIso;
        v.updatedAt = nowIso;
        archivedCount += 1;
      }
    }

    db.retention = {
      retentionDays,
      autoArchiveEnabled: db.retention.autoArchiveEnabled,
      lastRunAt: nowIso,
      lastArchivedCount: archivedCount,
    };

    appendAudit(
      db,
      actor,
      'RETENTION_EXECUTED',
      'SYSTEM',
      `Archived ${archivedCount} visitor record(s) older than ${retentionDays} days (cutoff ${cutoffDate}).`
    );
    await saveDb(db);
    return { archivedCount, policy: { ...db.retention } };
  },

  async archiveSingleVisitor(actor: PublicUser, visitorId: string): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:archive');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor record not found.');
    if (record.status === 'CHECKED_IN') {
      throw new Error('Cannot archive an active visitor currently inside the office.');
    }
    if (record.status === 'ARCHIVED') return record;

    const nowIso = new Date().toISOString();
    record.status = 'ARCHIVED';
    record.archivedAt = nowIso;
    record.updatedAt = nowIso;

    appendAudit(
      db,
      actor,
      'VISITOR_ARCHIVED',
      'VISITOR',
      `Manually archived visitor record ${record.badgeCode} (${record.fullName}).`,
      record.id
    );
    await saveDb(db);
    return record;
  },
};
