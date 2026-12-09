import {
  ActivityLog,
  AuditAction,
  AuthSession,
  CheckInMethod,
  DepartmentName,
  LeaveApplication,
  PublicUser,
  ReportPeriod,
  RetentionPolicy,
  SystemUser,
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
import { computeStayMinutes, getTodayIsoDate } from '../security/dataPrivacy';
import { hasPermission, requirePermission } from '../security/rbac';
import {
  ValidationError,
  VisitorFormInput,
  assertSafeText,
  sanitizeText,
  validateLoginInput,
  validateStaffInput,
  validateVisitorInput,
} from '../security/validation';
import { buildInitialDatabase, UnifiedDatabase } from './seedData';
import { readJsonItem, writeJsonItem } from './storage';

const DB_KEY = 'campus_hub_ovms_db_v2';
const SESSION_DURATION_MS = 1000 * 60 * 60 * 8;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 1000 * 60 * 2;

const failedLogins = new Map<string, { count: number; lockedUntil?: number }>();
let dbPromise: Promise<UnifiedDatabase> | null = null;

function toPublicUser(user: SystemUser): PublicUser {
  const { passwordHash: _omitted, ...safe } = user;
  return safe;
}

function daysAgoIsoDate(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

async function getDb(): Promise<UnifiedDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const existing = await readJsonItem<UnifiedDatabase>(DB_KEY);
      if (existing && Array.isArray(existing.users) && Array.isArray(existing.visitors)) {
        // Migration: student accounts were removed (visitors no longer need an account).
        let changed = false;
        const usersBefore = existing.users.length;
        existing.users = existing.users.filter((u) => (u.role as string) !== 'STUDENT');
        if (existing.users.length !== usersBefore) changed = true;
        const loose = existing as unknown as Record<string, unknown>;
        if ('studentVisitPrefs' in loose) {
          delete loose.studentVisitPrefs;
          changed = true;
        }
        for (const visitor of existing.visitors) {
          if (
            visitor.registeredByUserId === 'self_service' &&
            visitor.status === 'APPROVED' &&
            visitor.timeIn === null
          ) {
            visitor.status = 'AWAITING_CHECK_IN';
            changed = true;
          }
        }
        if (changed) await writeJsonItem(DB_KEY, existing);
        return existing;
      }
      const seeded = await buildInitialDatabase();
      await writeJsonItem(DB_KEY, seeded);
      return seeded;
    })();
  }
  return dbPromise;
}

async function saveDb(db: UnifiedDatabase): Promise<void> {
  await writeJsonItem(DB_KEY, db);
}

function appendAudit(
  db: UnifiedDatabase,
  actor: PublicUser | { id: string; fullName: string; role: UserRole | 'SYSTEM' },
  action: AuditAction,
  targetType: ActivityLog['targetType'],
  summary: string,
  targetId?: string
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
  });
}

async function resolveOrImportVisitorByQr(
  db: UnifiedDatabase,
  actor: PublicUser,
  verified: { visitorId?: string; badgeCode?: string; meta?: import('../security/crypto').PortableQrMeta },
  rawPayload: string
): Promise<VisitorRecord | undefined> {
  let visitor = db.visitors.find((v) => v.id === verified.visitorId);
  if (visitor || !verified.meta || !verified.visitorId) return visitor;

  const nowIso = new Date().toISOString();
  visitor = {
    id: verified.visitorId,
    badgeCode: verified.badgeCode ?? `V-${new Date().getFullYear()}-${1001 + db.visitors.length}`,
    fullName: verified.meta.fullName,
    contactNumber: verified.meta.contactNumber ?? '09170000000',
    companyOrAddress: verified.meta.companyOrAddress,
    purpose: verified.meta.purpose,
    hostEmployee: verified.meta.hostEmployee,
    department: (verified.meta.department as DepartmentName) ?? 'DIT',
    arrivalDate: verified.meta.arrivalDate ?? getTodayIsoDate(),
    timeIn: null,
    timeOut: null,
    status: verified.meta.pendingApproval ? 'PENDING_APPROVAL' : 'APPROVED',
    checkInMethod: 'QR_CODE',
    qrPayload: rawPayload.trim(),
    registeredByUserId: 'portable_qr',
    registeredByName: 'Portable QR Pass',
    updatedAt: nowIso,
  };
  db.visitors.unshift(visitor);
  appendAudit(
    db,
    actor,
    'VISITOR_REGISTERED',
    'VISITOR',
    `Imported portable QR pass for ${visitor.fullName} (${visitor.badgeCode})${verified.meta.pendingApproval ? ' — awaiting admin approval' : ''}.`,
    visitor.id
  );
  await saveDb(db);
  return visitor;
}

export const hubService = {
  /* ==================== AUTH & SESSION ==================== */
  async login(rawUsername: string, rawPassword: string): Promise<AuthSession> {
    const { username, password } = validateLoginInput(rawUsername, rawPassword);
    const db = await getDb();

    const tracker = failedLogins.get(username);
    if (tracker?.lockedUntil && tracker.lockedUntil > Date.now()) {
      const sec = Math.ceil((tracker.lockedUntil - Date.now()) / 1000);
      throw new Error(`Account temporarily locked. Try again in ${sec}s.`);
    }

    const user = db.users.find((u) => u.username.toLowerCase() === username);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      const next = (tracker?.count ?? 0) + 1;
      failedLogins.set(username, {
        count: next,
        lockedUntil: next >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : undefined,
      });
      appendAudit(
        db,
        { id: user?.id ?? 'unknown', fullName: username, role: 'SYSTEM' },
        'AUTH_LOGIN_FAILED',
        'SESSION',
        `Failed login attempt #${next} for "${username}".`
      );
      await saveDb(db);
      throw new Error('Invalid username or password.');
    }

    if (!user.isActive) {
      throw new Error('Account is deactivated. Contact Administrator.');
    }

    failedLogins.delete(username);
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

  /* ==================== 1. VISITOR MANAGEMENT & SECURITY ==================== */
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
          const text = `${v.fullName} ${v.badgeCode} ${v.purpose} ${v.hostEmployee} ${v.department}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.updatedAt > a.updatedAt ? 1 : -1));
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
    const badgeCode = `V-${new Date().getFullYear()}-${1001 + db.visitors.length}`;
    const nowIso = new Date().toISOString();
    const requiresApproval = Boolean(options?.requireApproval);
    const checkInMethod: CheckInMethod = options?.checkInMethod ?? 'MANUAL';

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
      qrPayload: await signQrPayload(id, badgeCode, {
        fullName: input.fullName,
        contactNumber: input.contactNumber,
        companyOrAddress: input.companyOrAddress,
        purpose: input.purpose,
        hostEmployee: input.hostEmployee,
        department: input.department,
        arrivalDate: input.arrivalDate,
        pendingApproval: requiresApproval,
      }),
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
      `${requiresApproval ? 'Requested approval for' : 'Registered & checked in'} ${record.fullName} (${record.department}).`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  /**
   * PUBLIC (no login). A visitor fills the form and receives a signed QR pass.
   * The visitor remains unapproved and outside until the receptionist scans
   * the pass to check them in.
   */
  async registerVisitorSelfService(rawInput: VisitorFormInput): Promise<VisitorRecord> {
    const input = validateVisitorInput(rawInput);
    const db = await getDb();

    // Basic anti-spam: max 3 unused passes per contact number per arrival date.
    const unused = db.visitors.filter(
      (v) =>
        v.contactNumber === input.contactNumber &&
        v.arrivalDate === input.arrivalDate &&
<<<<<<< HEAD
        (v.status === 'APPROVED' || v.status === 'PENDING_APPROVAL')
=======
        (v.status === 'APPROVED' || v.status === 'AWAITING_CHECK_IN')
>>>>>>> 83866fca33218636e77dcceb8dc45b8e6281d2f9
    ).length;
    if (unused >= 3) {
      throw new ValidationError('Too many unused passes for this contact number. Please see the receptionist.');
    }

    const id = createId('vis');
    const badgeCode = `V-${new Date().getFullYear()}-${1001 + db.visitors.length}`;
    const nowIso = new Date().toISOString();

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
      timeIn: null,
      timeOut: null,
<<<<<<< HEAD
      status: 'PENDING_APPROVAL',
=======
      status: 'AWAITING_CHECK_IN',
>>>>>>> 83866fca33218636e77dcceb8dc45b8e6281d2f9
      checkInMethod: 'QR_CODE',
      qrPayload: await signQrPayload(id, badgeCode, {
        fullName: input.fullName,
        contactNumber: input.contactNumber,
        companyOrAddress: input.companyOrAddress,
        purpose: input.purpose,
        hostEmployee: input.hostEmployee,
        department: input.department,
        arrivalDate: input.arrivalDate,
        pendingApproval: true,
      }),
      registeredByUserId: 'self_service',
      registeredByName: 'Self-Service (Visitor)',
      notes: input.notes,
      updatedAt: nowIso,
    };

    db.visitors.unshift(record);
    appendAudit(
      db,
      { id: 'self_service', fullName: record.fullName, role: 'SYSTEM' },
      'VISITOR_REGISTERED',
      'VISITOR',
      `Self-registered ${record.fullName} (${record.department}). Awaiting admin approval (${badgeCode}).`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  /**
   * Scan step 1: verify the signed QR and identify the visitor WITHOUT changing anything.
   * The receptionist then confirms Check In / Check Out explicitly.
   */
  async lookupVisitorByQr(
    actor: PublicUser,
    qrPayload: string
  ): Promise<{ visitor: VisitorRecord; nextAction: 'CHECK_IN' | 'CHECK_OUT' | null; reason?: string }> {
    requirePermission(actor, 'visitor:checkin_checkout');
    const verified = await verifyQrPayload(qrPayload);
    if (!verified.valid || !verified.visitorId) {
      throw new ValidationError(verified.reason ?? 'Invalid QR code.');
    }
    const db = await getDb();
    const visitor = await resolveOrImportVisitorByQr(db, actor, verified, qrPayload);
    if (!visitor) throw new Error('QR pass does not match any registered visitor.');

<<<<<<< HEAD
    if (visitor.status === 'PENDING_APPROVAL') {
      if (hasPermission(actor.role, 'approval:decide')) {
        const nowIso = new Date().toISOString();
        visitor.status = 'APPROVED';
        visitor.approvedByUserId = actor.id;
        visitor.approvedByName = actor.fullName;
        visitor.updatedAt = nowIso;
        appendAudit(
          db,
          actor,
          'VISITOR_APPROVED',
          'VISITOR',
          `Auto-approved ${visitor.badgeCode} (${visitor.fullName}) via Admin QR scan.`,
          visitor.id
        );
        await saveDb(db);
        return { visitor, nextAction: 'CHECK_IN' };
      }
      return { visitor, nextAction: null, reason: 'Awaiting administrator approval before entry.' };
    }
    if (visitor.status === 'APPROVED') return { visitor, nextAction: 'CHECK_IN' };
=======
    if (visitor.status === 'APPROVED' || visitor.status === 'AWAITING_CHECK_IN') {
      return { visitor, nextAction: 'CHECK_IN' };
    }
>>>>>>> 83866fca33218636e77dcceb8dc45b8e6281d2f9
    if (visitor.status === 'CHECKED_IN') return { visitor, nextAction: 'CHECK_OUT' };
    return { visitor, nextAction: null, reason: `This pass cannot be used (status: ${visitor.status}).` };
  },

  async checkInVisitor(actor: PublicUser, visitorId: string, method: CheckInMethod = 'MANUAL'): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:checkin_checkout');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor record not found.');
    if (
      record.status !== 'APPROVED' &&
      !(record.status === 'AWAITING_CHECK_IN' && method === 'QR_CODE')
    ) {
      throw new Error(`Visitor cannot check in from status "${record.status}".`);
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
      `Checked in ${record.fullName} (${record.badgeCode}) via ${method}.`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  async checkOutVisitor(actor: PublicUser, visitorId: string, method: CheckInMethod = 'MANUAL'): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:checkin_checkout');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor record not found.');
    if (record.status !== 'CHECKED_IN') {
      throw new Error(`Cannot check out: status is ${record.status}.`);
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
      `Checked out ${record.fullName} (${record.badgeCode}) via ${method}.`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  async processQrScan(actor: PublicUser, qrPayload: string): Promise<{ visitor: VisitorRecord; action: 'CHECKED_IN' | 'CHECKED_OUT' }> {
    requirePermission(actor, 'visitor:checkin_checkout');
    const verified = await verifyQrPayload(qrPayload);
    if (!verified.valid || !verified.visitorId) {
      throw new ValidationError(verified.reason ?? 'Invalid QR code.');
    }
    const db = await getDb();
    const record = await resolveOrImportVisitorByQr(db, actor, verified, qrPayload);
    if (record) {
<<<<<<< HEAD
      if (record.status === 'PENDING_APPROVAL' && hasPermission(actor.role, 'approval:decide')) {
        const nowIso = new Date().toISOString();
        record.status = 'APPROVED';
        record.approvedByUserId = actor.id;
        record.approvedByName = actor.fullName;
        record.updatedAt = nowIso;
        appendAudit(
          db,
          actor,
          'VISITOR_APPROVED',
          'VISITOR',
          `Auto-approved ${record.badgeCode} (${record.fullName}) via Admin QR scan.`,
          record.id
        );
        await saveDb(db);
      }
      if (record.status === 'APPROVED') {
=======
      if (record.status === 'APPROVED' || record.status === 'AWAITING_CHECK_IN') {
>>>>>>> 83866fca33218636e77dcceb8dc45b8e6281d2f9
        return { visitor: await this.checkInVisitor(actor, record.id, 'QR_CODE'), action: 'CHECKED_IN' };
      }
      if (record.status === 'CHECKED_IN') {
        return { visitor: await this.checkOutVisitor(actor, record.id, 'QR_CODE'), action: 'CHECKED_OUT' };
      }
      throw new Error(`QR pass cannot be used because status is ${record.status}.`);
    }

    throw new Error('QR pass does not match any registered visitor.');
  },

  async editVisitorRecord(actor: PublicUser, visitorId: string, updates: VisitorFormInput, reason: string): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:edit');
    const cleanReason = assertSafeText(reason, 'Edit reason');
    if (cleanReason.length < 5) throw new ValidationError('Provide an audit reason (5+ chars).');
    const valid = validateVisitorInput(updates);
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor not found.');
    if (record.status === 'ARCHIVED') throw new Error('Archived records are read-only.');

    record.fullName = valid.fullName;
    record.contactNumber = valid.contactNumber;
    record.companyOrAddress = valid.companyOrAddress;
    record.purpose = valid.purpose;
    record.hostEmployee = valid.hostEmployee;
    record.department = valid.department;
    record.arrivalDate = valid.arrivalDate;
    record.notes = valid.notes;
    record.updatedAt = new Date().toISOString();

    appendAudit(
      db,
      actor,
      'VISITOR_EDITED',
      'VISITOR',
      `Edited ${record.badgeCode} (${record.fullName}). Reason: ${cleanReason}`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  async decideVisitApproval(actor: PublicUser, visitorId: string, decision: 'APPROVED' | 'REJECTED'): Promise<VisitorRecord> {
    requirePermission(actor, 'approval:decide');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record || record.status !== 'PENDING_APPROVAL') {
      throw new Error('Visit request is not pending approval.');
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
      `${decision} visit request for ${record.fullName} (${record.badgeCode}).`,
      record.id
    );
    await saveDb(db);
    return record;
  },

  async getLeaves(actor: PublicUser): Promise<LeaveApplication[]> {
    requirePermission(actor, 'approval:view');
    const db = await getDb();
    return actor.role === 'ADMIN'
      ? [...db.leaves]
      : db.leaves.filter((l) => l.staffUserId === actor.id);
  },

  async submitLeave(
    actor: PublicUser,
    input: { leaveType: LeaveApplication['leaveType']; startDate: string; endDate: string; reason: string }
  ): Promise<LeaveApplication> {
    const cleanReason = assertSafeText(input.reason, 'Leave reason');
    if (cleanReason.length < 5) throw new ValidationError('Leave reason must be 5+ characters.');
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
    appendAudit(db, actor, 'LEAVE_SUBMITTED', 'LEAVE', `${actor.fullName} submitted leave request.`);
    await saveDb(db);
    return item;
  },

  async decideLeave(actor: PublicUser, leaveId: string, decision: 'APPROVED' | 'REJECTED'): Promise<LeaveApplication> {
    requirePermission(actor, 'approval:decide');
    const db = await getDb();
    const item = db.leaves.find((l) => l.id === leaveId);
    if (!item || item.status !== 'PENDING') throw new Error('Leave request not pending.');
    item.status = decision;
    item.reviewedByName = actor.fullName;
    item.reviewedAt = new Date().toISOString();
    appendAudit(db, actor, 'LEAVE_DECIDED', 'LEAVE', `${decision} leave of ${item.staffName}.`, item.id);
    await saveDb(db);
    return item;
  },

  async generateReport(actor: PublicUser, period: ReportPeriod): Promise<VisitorReport> {
    requirePermission(actor, 'report:generate');
    const db = await getDb();
    const endDate = getTodayIsoDate();
    const startDate = daysAgoIsoDate(period === 'DAILY' ? 0 : period === 'WEEKLY' ? 6 : 29);
    const matching = db.visitors.filter((v) => v.arrivalDate >= startDate && v.arrivalDate <= endDate);

    const deptMap = new Map<string, number>();
    let totalMin = 0;
    let samples = 0;
    for (const v of matching) {
      deptMap.set(v.department, (deptMap.get(v.department) ?? 0) + 1);
      if (v.timeIn && v.timeOut) {
        totalMin += computeStayMinutes(v.timeIn, v.timeOut);
        samples += 1;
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
      qrCheckInCount: matching.filter((v) => v.checkInMethod === 'QR_CODE').length,
      manualCheckInCount: matching.filter((v) => v.checkInMethod === 'MANUAL').length,
      averageDurationMinutes: samples > 0 ? Math.round(totalMin / samples) : 0,
      byDepartment: Array.from(deptMap.entries())
        .map(([department, count]) => ({ department, count }))
        .sort((a, b) => b.count - a.count),
    };

    appendAudit(db, actor, 'REPORT_GENERATED', 'REPORT', `Generated ${period} report (${matching.length} records).`);
    await saveDb(db);
    return report;
  },

  async getActivityLogs(actor: PublicUser): Promise<ActivityLog[]> {
    requirePermission(actor, 'audit:view');
    const db = await getDb();
    return [...db.logs];
  },

  async getUsers(actor: PublicUser): Promise<PublicUser[]> {
    requirePermission(actor, 'staff:manage');
    const db = await getDb();
    return db.users.map(toPublicUser);
  },

  async createAccount(
    actor: PublicUser,
    input: {
      username: string;
      fullName: string;
      email: string;
      department: DepartmentName;
      role: UserRole;
      password: string;
    }
  ): Promise<PublicUser> {
    requirePermission(actor, 'staff:manage');
    validateStaffInput(input);
    const db = await getDb();
    const cleanUser = sanitizeText(input.username).toLowerCase();
    if (db.users.some((u) => u.username.toLowerCase() === cleanUser)) {
      throw new ValidationError('Username already exists.');
    }
    const newUser: SystemUser = {
      id: createId('usr'),
      username: cleanUser,
      fullName: sanitizeText(input.fullName),
      email: sanitizeText(input.email).toLowerCase(),
      role: input.role,
      department: input.department,
      isActive: true,
      passwordHash: await hashPassword(input.password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    appendAudit(db, actor, 'STAFF_CREATED', 'STAFF', `Created ${newUser.role} account @${newUser.username}.`, newUser.id);
    await saveDb(db);
    return toPublicUser(newUser);
  },

  async toggleAccountActive(actor: PublicUser, targetId: string): Promise<PublicUser> {
    requirePermission(actor, 'staff:manage');
    if (actor.id === targetId) throw new Error('Cannot deactivate your own active session.');
    const db = await getDb();
    const target = db.users.find((u) => u.id === targetId);
    if (!target) throw new Error('Account not found.');
    target.isActive = !target.isActive;
    appendAudit(db, actor, 'STAFF_UPDATED', 'STAFF', `${target.isActive ? 'Activated' : 'Deactivated'} @${target.username}.`, target.id);
    await saveDb(db);
    return toPublicUser(target);
  },

  async getRetentionPolicy(actor: PublicUser): Promise<RetentionPolicy> {
    requirePermission(actor, 'visitor:archive');
    const db = await getDb();
    return { ...db.retention };
  },

  async archiveOldVisitors(actor: PublicUser, retentionDays: number): Promise<{ archivedCount: number; policy: RetentionPolicy }> {
    requirePermission(actor, 'visitor:archive');
    if (!Number.isFinite(retentionDays) || retentionDays < 1 || retentionDays > 3650) {
      throw new ValidationError('Retention days must be 1 to 3650.');
    }
    const db = await getDb();
    const cutoff = daysAgoIsoDate(retentionDays);
    const nowIso = new Date().toISOString();
    let archivedCount = 0;

    for (const v of db.visitors) {
      if (v.arrivalDate <= cutoff && v.status !== 'CHECKED_IN' && v.status !== 'ARCHIVED') {
        v.status = 'ARCHIVED';
        v.archivedAt = nowIso;
        v.updatedAt = nowIso;
        archivedCount += 1;
      }
    }
    db.retention = { retentionDays, lastRunAt: nowIso, lastArchivedCount: archivedCount };
    appendAudit(db, actor, 'RETENTION_EXECUTED', 'SYSTEM', `Archived ${archivedCount} record(s) older than ${retentionDays} days.`);
    await saveDb(db);
    return { archivedCount, policy: { ...db.retention } };
  },

  async archiveSingleVisitor(actor: PublicUser, visitorId: string): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:archive');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor not found.');
    if (record.status === 'CHECKED_IN') throw new Error('Cannot archive active inside visitor.');
    record.status = 'ARCHIVED';
    record.archivedAt = new Date().toISOString();
    record.updatedAt = record.archivedAt;
    appendAudit(db, actor, 'VISITOR_ARCHIVED', 'VISITOR', `Archived ${record.badgeCode} (${record.fullName}).`, record.id);
    await saveDb(db);
    return record;
  },
};