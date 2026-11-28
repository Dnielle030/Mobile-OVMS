import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  ActivityLog,
  AttendanceRecord,
  AuditAction,
  AuthSession,
  BookItem,
  BookRecommendation,
  BookReview,
  CheckInMethod,
  DepartmentName,
  Genre,
  LeaveApplication,
  PublicUser,
  ReadingListEntry,
  ReadingShelf,
  ReportPeriod,
  RetentionPolicy,
  ReviewerProfile,
  ScheduleItem,
  ScheduleNotification,
  ShortVideoReel,
  SystemUser,
  TaskAssignment,
  TaskStatus,
  UserRole,
  VisitStatus,
  VisitorRecord,
  VisitorReport,
  WeekDay,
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
import { requirePermission } from '../security/rbac';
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

const DB_KEY = 'campus_hub_unified_db_v1';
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
      if (existing && Array.isArray(existing.users) && Array.isArray(existing.schedules)) {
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

async function triggerLocalAlert(title: string, body: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (perms.status !== 'granted') await Notifications.requestPermissionsAsync();
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: null,
    });
  } catch {
    // Graceful fallback inside Expo Go
  }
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
      qrPayload: await signQrPayload(id, badgeCode),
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

  async checkInVisitor(actor: PublicUser, visitorId: string, method: CheckInMethod = 'MANUAL'): Promise<VisitorRecord> {
    requirePermission(actor, 'visitor:checkin_checkout');
    const db = await getDb();
    const record = db.visitors.find((v) => v.id === visitorId);
    if (!record) throw new Error('Visitor record not found.');
    if (record.status !== 'APPROVED') {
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
    const record = db.visitors.find((v) => v.id === verified.visitorId);
    if (!record) throw new Error('QR pass does not match any visitor.');

    if (record.status === 'APPROVED') {
      return { visitor: await this.checkInVisitor(actor, record.id, 'QR_CODE'), action: 'CHECKED_IN' };
    }
    if (record.status === 'CHECKED_IN') {
      return { visitor: await this.checkOutVisitor(actor, record.id, 'QR_CODE'), action: 'CHECKED_OUT' };
    }
    throw new Error(`QR pass cannot be used because status is ${record.status}.`);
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
      section: input.role === 'STUDENT' ? 'BSIT 3-6' : undefined,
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

  /* ==================== 2. BOOK REVIEWS & SOCIAL READING ==================== */
  async getBookHubData(actor: PublicUser): Promise<{
    books: BookItem[];
    reviews: BookReview[];
    reels: ShortVideoReel[];
    reviewers: ReviewerProfile[];
    readingList: ReadingListEntry[];
    followingIds: string[];
    preferredGenres: Genre[];
    recommendations: BookRecommendation[];
  }> {
    requirePermission(actor, 'book:browse');
    const db = await getDb();
    const followingIds = db.followingByUser[actor.id] ?? [];
    const preferredGenres = db.preferredGenresByUser[actor.id] ?? ['Security & Tech', 'Sci-Fi'];
    const myShelves = db.readingList.filter((e) => e.userId === actor.id);

    const shelfMap = new Map(myShelves.map((e) => [e.bookId, e.shelf]));
    const genreSet = new Set(preferredGenres);
    const followSet = new Set(followingIds);

    const recommendations = db.books
      .filter((b) => shelfMap.get(b.id) !== 'COMPLETED')
      .map((book) => {
        const matches = db.reviews.filter((r) => r.bookId === book.id);
        const avgRating =
          matches.length > 0
            ? Number((matches.reduce((s, r) => s + r.rating, 0) / matches.length).toFixed(1))
            : 4.5;
        const genreMatch = genreSet.has(book.genre);
        const followedLiked = matches.some((r) => followSet.has(r.reviewerId) && r.rating >= 4);
        const score = (genreMatch ? 3 : 0) + (followedLiked ? 2 : 0) + avgRating;
        const reason =
          genreMatch && followedLiked
            ? `Matches ${book.genre} & followed reviewers`
            : genreMatch
            ? `Matches your ${book.genre} interest`
            : followedLiked
            ? 'Recommended by creators you follow'
            : `Top rated (${avgRating}★)`;
        return { book, avgRating, reviewCount: matches.length, reason, score };
      })
      .sort((a, b) => b.score - a.score)
      .map(({ score: _s, ...rest }) => rest);

    return {
      books: db.books,
      reviews: db.reviews,
      reels: db.reels,
      reviewers: db.reviewers,
      readingList: myShelves,
      followingIds,
      preferredGenres,
      recommendations,
    };
  },

  async saveBookReview(
    actor: PublicUser,
    input: { reviewId?: string; bookId: string; rating: number; comment: string }
  ): Promise<void> {
    requirePermission(actor, 'book:review');
    const comment = assertSafeText(input.comment, 'Book review');
    if (comment.length < 4) throw new ValidationError('Write at least 4 characters for your review.');
    const rating = Math.max(1, Math.min(5, Math.round(input.rating)));
    const db = await getDb();

    if (input.reviewId) {
      const existing = db.reviews.find((r) => r.id === input.reviewId);
      if (!existing) throw new Error('Review not found.');
      if (existing.reviewerId !== actor.id && actor.role !== 'ADMIN') {
        throw new Error('You can only edit your own book reviews.');
      }
      existing.rating = rating;
      existing.comment = comment;
      existing.updatedAt = 'Edited just now';
      appendAudit(db, actor, 'BOOK_REVIEW_EDITED', 'BOOK', `Edited book review ${existing.id}.`, existing.id);
    } else {
      const created: BookReview = {
        id: createId('br'),
        bookId: input.bookId,
        reviewerId: actor.id,
        reviewerName: actor.fullName,
        reviewerHandle: `@${actor.username}`,
        rating,
        comment,
        likesCount: 0,
        likedByIds: [],
        createdAt: 'Just now',
      };
      db.reviews.unshift(created);
      appendAudit(db, actor, 'BOOK_REVIEW_CREATED', 'BOOK', `Posted ${rating}★ review on book ${input.bookId}.`, created.id);
    }
    await saveDb(db);
  },

  async toggleReviewLike(actor: PublicUser, reviewId: string): Promise<void> {
    requirePermission(actor, 'book:social');
    const db = await getDb();
    const rev = db.reviews.find((r) => r.id === reviewId);
    if (!rev) return;
    const liked = rev.likedByIds.includes(actor.id);
    rev.likedByIds = liked
      ? rev.likedByIds.filter((id) => id !== actor.id)
      : [...rev.likedByIds, actor.id];
    rev.likesCount = Math.max(0, rev.likesCount + (liked ? -1 : 1));
    await saveDb(db);
  },

  async toggleReelLike(actor: PublicUser, reelId: string): Promise<void> {
    requirePermission(actor, 'book:social');
    const db = await getDb();
    const reel = db.reels.find((r) => r.id === reelId);
    if (!reel) return;
    const liked = reel.likedByIds.includes(actor.id);
    reel.likedByIds = liked
      ? reel.likedByIds.filter((id) => id !== actor.id)
      : [...reel.likedByIds, actor.id];
    reel.likesCount = Math.max(0, reel.likesCount + (liked ? -1 : 1));
    await saveDb(db);
  },

  async addReelComment(actor: PublicUser, reelId: string, text: string): Promise<void> {
    requirePermission(actor, 'book:social');
    const clean = assertSafeText(text, 'Comment');
    if (!clean) throw new ValidationError('Comment cannot be empty.');
    const db = await getDb();
    const reel = db.reels.find((r) => r.id === reelId);
    if (!reel) return;
    reel.comments.unshift({
      id: createId('rc'),
      authorName: actor.fullName,
      authorHandle: `@${actor.username}`,
      text: clean,
      createdAt: 'Just now',
    });
    await saveDb(db);
  },

  async toggleFollowReviewer(actor: PublicUser, reviewerId: string): Promise<void> {
    requirePermission(actor, 'book:social');
    const db = await getDb();
    const current = db.followingByUser[actor.id] ?? [];
    const isFollowing = current.includes(reviewerId);
    db.followingByUser[actor.id] = isFollowing
      ? current.filter((id) => id !== reviewerId)
      : [...current, reviewerId];
    const reviewer = db.reviewers.find((r) => r.id === reviewerId);
    if (reviewer) {
      reviewer.followersCount += isFollowing ? -1 : 1;
    }
    await saveDb(db);
  },

  async togglePreferredGenre(actor: PublicUser, genre: Genre): Promise<void> {
    requirePermission(actor, 'book:browse');
    const db = await getDb();
    const current = db.preferredGenresByUser[actor.id] ?? [];
    db.preferredGenresByUser[actor.id] = current.includes(genre)
      ? current.filter((g) => g !== genre)
      : [...current, genre];
    await saveDb(db);
  },

  async updateReadingProgress(
    actor: PublicUser,
    bookId: string,
    options: { shelf?: ReadingShelf; pagesRead?: number }
  ): Promise<void> {
    requirePermission(actor, 'book:browse');
    const db = await getDb();
    const book = db.books.find((b) => b.id === bookId);
    if (!book) return;
    const idx = db.readingList.findIndex((e) => e.userId === actor.id && e.bookId === bookId);
    const existing = idx >= 0 ? db.readingList[idx] : undefined;

    let pagesRead = options.pagesRead ?? existing?.pagesRead ?? 0;
    let shelf: ReadingShelf = options.shelf ?? existing?.shelf ?? 'READING';
    if (options.shelf === 'COMPLETED') pagesRead = book.totalPages;
    if (options.shelf === 'WANT_TO_READ') pagesRead = 0;
    pagesRead = Math.max(0, Math.min(book.totalPages, pagesRead));
    if (options.pagesRead !== undefined) {
      shelf = pagesRead >= book.totalPages ? 'COMPLETED' : pagesRead > 0 ? 'READING' : 'WANT_TO_READ';
    }

    const entry: ReadingListEntry = {
      userId: actor.id,
      bookId,
      shelf,
      pagesRead,
      updatedAt: 'Just now',
    };
    if (idx >= 0) db.readingList[idx] = entry;
    else db.readingList.unshift(entry);
    await saveDb(db);
  },

  /* ==================== 3. STUDENT SCHEDULE, TASKS & ATTENDANCE ==================== */
  async getCampusData(actor: PublicUser): Promise<{
    schedules: ScheduleItem[];
    tasks: TaskAssignment[];
    attendance: AttendanceRecord[];
    notifications: ScheduleNotification[];
    students: PublicUser[];
  }> {
    requirePermission(actor, 'campus:view_schedule');
    const db = await getDb();
    const isAdmin = actor.role === 'ADMIN';
    return {
      schedules: db.schedules,
      tasks: isAdmin ? db.tasks : db.tasks.filter((t) => t.assignedToUserId === actor.id),
      attendance: isAdmin
        ? db.attendance
        : db.attendance.filter((a) => a.studentUserId === actor.id),
      notifications: db.notifications.filter(
        (n) => n.recipientUserId === 'ALL' || n.recipientUserId === actor.id
      ),
      students: db.users.filter((u) => u.role === 'STUDENT').map(toPublicUser),
    };
  },

  async recordStudentTimeIn(actor: PublicUser, schedule: ScheduleItem): Promise<void> {
    requirePermission(actor, 'campus:attendance_self');
    const db = await getDb();
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const rec: AttendanceRecord = {
      id: createId('att'),
      studentUserId: actor.id,
      studentName: actor.fullName,
      department: actor.department,
      date: getTodayIsoDate(),
      courseCode: schedule.courseCode,
      courseTitle: schedule.courseTitle,
      timeIn: timeLabel,
      timeOut: null,
      status: 'PRESENT',
    };
    db.attendance.unshift(rec);
    db.notifications.unshift({
      id: createId('not'),
      recipientUserId: actor.id,
      title: `Time-In: ${schedule.courseCode}`,
      body: `Recorded attendance at ${timeLabel} (${schedule.room}).`,
      category: 'ATTENDANCE',
      isReadByIds: [],
      createdAt: timeLabel,
    });
    appendAudit(db, actor, 'ATTENDANCE_RECORDED', 'CAMPUS', `${actor.fullName} timed in for ${schedule.courseCode}.`, rec.id);
    await saveDb(db);
  },

  async recordStudentTimeOut(actor: PublicUser, attendanceId: string): Promise<void> {
    requirePermission(actor, 'campus:attendance_self');
    const db = await getDb();
    const rec = db.attendance.find((a) => a.id === attendanceId && a.studentUserId === actor.id);
    if (!rec || rec.timeOut) return;
    rec.timeOut = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    rec.status = 'COMPLETED';
    await saveDb(db);
  },

  async updateTaskStatus(actor: PublicUser, taskId: string, status: TaskStatus): Promise<void> {
    const db = await getDb();
    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) return;
    if (actor.role !== 'ADMIN' && task.assignedToUserId !== actor.id) {
      throw new Error('Cannot update another student task.');
    }
    task.status = status;
    appendAudit(db, actor, 'TASK_UPDATED', 'CAMPUS', `Updated task "${task.title}" to ${status}.`, task.id);
    await saveDb(db);
  },

  async assignTask(
    actor: PublicUser,
    input: {
      title: string;
      description: string;
      assignedToUserId: string;
      dueDate: string;
      priority: TaskAssignment['priority'];
    }
  ): Promise<void> {
    requirePermission(actor, 'campus:manage_tasks');
    const title = assertSafeText(input.title, 'Task title');
    const description = assertSafeText(input.description, 'Task description');
    if (title.length < 3) throw new ValidationError('Task title must be at least 3 characters.');
    const db = await getDb();
    const student = db.users.find((u) => u.id === input.assignedToUserId);
    if (!student) throw new Error('Student not found.');

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newTask: TaskAssignment = {
      id: createId('tsk'),
      title,
      description: description || 'Assigned by administrator.',
      assignedToUserId: student.id,
      assignedToName: student.fullName,
      assignedByName: actor.fullName,
      department: student.department,
      dueDate: input.dueDate || getTodayIsoDate(),
      priority: input.priority,
      status: 'PENDING',
      createdAt: `Today ${nowTime}`,
    };
    db.tasks.unshift(newTask);
    const notif: ScheduleNotification = {
      id: createId('not'),
      recipientUserId: student.id,
      title: `Task Assigned: ${title}`,
      body: `${actor.fullName} assigned a ${input.priority} priority task due ${newTask.dueDate}.`,
      category: 'TASK',
      isReadByIds: [],
      createdAt: nowTime,
    };
    db.notifications.unshift(notif);
    appendAudit(db, actor, 'TASK_ASSIGNED', 'CAMPUS', `Assigned "${title}" to ${student.fullName}.`, newTask.id);
    await saveDb(db);
    await triggerLocalAlert(notif.title, notif.body);
  },

  async addScheduleSlot(
    actor: PublicUser,
    input: {
      courseCode: string;
      courseTitle: string;
      sessionType: 'LEC' | 'LAB';
      day: WeekDay;
      startTime: string;
      endTime: string;
      room: string;
      instructor: string;
      department: DepartmentName;
    }
  ): Promise<void> {
    requirePermission(actor, 'campus:manage_schedule');
    const courseCode = assertSafeText(input.courseCode, 'Course code').toUpperCase();
    const courseTitle = assertSafeText(input.courseTitle, 'Course title');
    if (!courseCode || !courseTitle) throw new ValidationError('Course code and title are required.');
    const db = await getDb();
    const item: ScheduleItem = {
      id: createId('sch'),
      courseCode,
      courseTitle,
      sessionType: input.sessionType,
      day: input.day,
      startTime: sanitizeText(input.startTime) || '9:00 AM',
      endTime: sanitizeText(input.endTime) || '11:00 AM',
      room: sanitizeText(input.room) || 'Async',
      instructor: sanitizeText(input.instructor) || actor.fullName,
      section: 'BSIT 3-6',
      department: input.department,
    };
    db.schedules.unshift(item);
    const notif: ScheduleNotification = {
      id: createId('not'),
      recipientUserId: 'ALL',
      title: `Schedule Added: ${item.courseCode} (${item.sessionType})`,
      body: `${item.day} ${item.startTime}–${item.endTime} • ${item.room} • ${item.instructor}`,
      category: 'SCHEDULE',
      isReadByIds: [],
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    db.notifications.unshift(notif);
    appendAudit(db, actor, 'SCHEDULE_ADDED', 'CAMPUS', `Added ${item.courseCode} on ${item.day}.`, item.id);
    await saveDb(db);
    await triggerLocalAlert(notif.title, notif.body);
  },

  async sendScheduleReminder(actor: PublicUser, item: ScheduleItem): Promise<void> {
    requirePermission(actor, 'campus:view_schedule');
    const db = await getDb();
    const title = `Reminder: ${item.courseCode} (${item.sessionType})`;
    const body = `${item.day} ${item.startTime}–${item.endTime} • ${item.room} • ${item.instructor}`;
    db.notifications.unshift({
      id: createId('not'),
      recipientUserId: actor.id,
      title,
      body,
      category: 'SCHEDULE',
      isReadByIds: [],
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    await saveDb(db);
    await triggerLocalAlert(title, body);
  },

  async markNotificationsRead(actor: PublicUser): Promise<void> {
    const db = await getDb();
    for (const n of db.notifications) {
      if ((n.recipientUserId === 'ALL' || n.recipientUserId === actor.id) && !n.isReadByIds.includes(actor.id)) {
        n.isReadByIds.push(actor.id);
      }
    }
    await saveDb(db);
  },
};
