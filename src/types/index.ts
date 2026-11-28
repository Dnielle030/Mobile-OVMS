<<<<<<< HEAD
export type UserRole = 'ADMIN' | 'RECEPTIONIST' | 'STUDENT';
=======
export type UserRole = 'RECEPTIONIST' | 'ADMIN';
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c

export type Permission =
  | 'visitor:register'
  | 'visitor:checkin_checkout'
  | 'visitor:view_current'
  | 'visitor:view_logs'
  | 'visitor:view_unmasked_pii'
  | 'visitor:edit'
  | 'visitor:archive'
  | 'approval:view'
  | 'approval:decide'
  | 'report:generate'
  | 'staff:manage'
<<<<<<< HEAD
  | 'audit:view'
  | 'book:browse'
  | 'book:review'
  | 'book:social'
  | 'campus:view_schedule'
  | 'campus:attendance_self'
  | 'campus:manage_tasks'
  | 'campus:manage_schedule'
  | 'campus:admin_dashboard';

export type DepartmentName =
  | 'DIT'
  | 'CEIT'
  | 'DIET'
  | 'IE'
  | 'Engineering'
  | 'Automotive'
  | 'Administration'
  | 'Library';

export interface SystemUser {
=======
  | 'audit:view';

export interface StaffUser {
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: UserRole;
<<<<<<< HEAD
  department: DepartmentName;
  section?: string;
  isActive: boolean;
  passwordHash: string;
=======
  department: string;
  isActive: boolean;
  passwordHash: string; // Format: "<salt>$<hash>"
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  createdAt: string;
  lastLoginAt?: string;
}

<<<<<<< HEAD
export type PublicUser = Omit<SystemUser, 'passwordHash'>;
=======
export type PublicUser = Omit<StaffUser, 'passwordHash'>;
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c

export interface AuthSession {
  token: string;
  user: PublicUser;
  issuedAt: string;
  expiresAt: string;
}

<<<<<<< HEAD
/* ==================== 1. VISITOR MANAGEMENT TYPES ==================== */
=======
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
export type VisitStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'CHECKED_IN'
  | 'CHECKED_OUT'
  | 'REJECTED'
  | 'ARCHIVED';

export type CheckInMethod = 'MANUAL' | 'QR_CODE';

export interface VisitorRecord {
  id: string;
  badgeCode: string;
  fullName: string;
  contactNumber: string;
  companyOrAddress?: string;
  purpose: string;
  hostEmployee: string;
<<<<<<< HEAD
  department: DepartmentName;
  arrivalDate: string;
  timeIn: string | null;
  timeOut: string | null;
=======
  department: string;
  arrivalDate: string; // YYYY-MM-DD
  timeIn: string | null; // ISO timestamp
  timeOut: string | null; // ISO timestamp
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  status: VisitStatus;
  checkInMethod: CheckInMethod;
  qrPayload: string;
  registeredByUserId: string;
  registeredByName: string;
  approvedByUserId?: string;
  approvedByName?: string;
  checkedOutByUserId?: string;
  checkedOutByName?: string;
  notes?: string;
  updatedAt: string;
  archivedAt?: string;
}

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LeaveApplication {
  id: string;
  staffUserId: string;
  staffName: string;
<<<<<<< HEAD
  department: DepartmentName;
  leaveType: 'SICK' | 'VACATION' | 'EMERGENCY';
  startDate: string;
  endDate: string;
=======
  department: string;
  leaveType: 'SICK' | 'VACATION' | 'EMERGENCY' | 'OFFICIAL_BUSINESS';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  reason: string;
  status: LeaveStatus;
  reviewedByName?: string;
  reviewedAt?: string;
  createdAt: string;
}

export type AuditAction =
  | 'AUTH_LOGIN_SUCCESS'
  | 'AUTH_LOGIN_FAILED'
  | 'AUTH_LOGOUT'
  | 'VISITOR_REGISTERED'
  | 'VISITOR_CHECKED_IN'
  | 'VISITOR_CHECKED_OUT'
  | 'VISITOR_QR_SCANNED'
  | 'VISITOR_EDITED'
  | 'VISITOR_APPROVED'
  | 'VISITOR_REJECTED'
  | 'VISITOR_ARCHIVED'
  | 'LEAVE_SUBMITTED'
  | 'LEAVE_DECIDED'
  | 'STAFF_CREATED'
  | 'STAFF_UPDATED'
  | 'REPORT_GENERATED'
<<<<<<< HEAD
  | 'RETENTION_EXECUTED'
  | 'BOOK_REVIEW_CREATED'
  | 'BOOK_REVIEW_EDITED'
  | 'TASK_ASSIGNED'
  | 'TASK_UPDATED'
  | 'SCHEDULE_ADDED'
  | 'ATTENDANCE_RECORDED';
=======
  | 'RETENTION_EXECUTED';
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c

export interface ActivityLog {
  id: string;
  timestamp: string;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole | 'SYSTEM';
  action: AuditAction;
<<<<<<< HEAD
  targetType: 'VISITOR' | 'STAFF' | 'LEAVE' | 'REPORT' | 'SESSION' | 'BOOK' | 'CAMPUS' | 'SYSTEM';
  targetId?: string;
  summary: string;
=======
  targetType: 'VISITOR' | 'STAFF' | 'LEAVE' | 'REPORT' | 'SESSION' | 'SYSTEM';
  targetId?: string;
  summary: string;
  metadata?: Record<string, string | number | boolean>;
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
}

export type ReportPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface VisitorReport {
  period: ReportPeriod;
  generatedAt: string;
  generatedBy: string;
  startDate: string;
  endDate: string;
  totalVisitors: number;
  currentlyInside: number;
  checkedOutCount: number;
  pendingApprovalCount: number;
<<<<<<< HEAD
=======
  rejectedCount: number;
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  qrCheckInCount: number;
  manualCheckInCount: number;
  averageDurationMinutes: number;
  byDepartment: Array<{ department: string; count: number }>;
<<<<<<< HEAD
=======
  byPurpose: Array<{ purpose: string; count: number }>;
  records: VisitorRecord[];
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
}

export interface RetentionPolicy {
  retentionDays: number;
<<<<<<< HEAD
  lastRunAt?: string;
  lastArchivedCount?: number;
}

/* ==================== 2. BOOK REVIEWS & SOCIAL READING ==================== */
export type Genre = 'Sci-Fi' | 'Security & Tech' | 'Engineering' | 'Mystery' | 'Productivity';
export type ReadingShelf = 'WANT_TO_READ' | 'READING' | 'COMPLETED';

export interface ReviewerProfile {
  id: string;
  name: string;
  handle: string;
  department: DepartmentName;
  bio: string;
  followersCount: number;
  avatarColor: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  genre: Genre;
  totalPages: number;
  coverColor: string;
  synopsis: string;
}

export interface BookReview {
  id: string;
  bookId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerHandle: string;
  rating: number;
  comment: string;
  likesCount: number;
  likedByIds: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface ReelComment {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  createdAt: string;
}

export interface ShortVideoReel {
  id: string;
  bookId: string;
  bookTitle: string;
  creatorId: string;
  creatorName: string;
  creatorHandle: string;
  durationSec: number;
  hookTitle: string;
  caption: string;
  backdropColor: string;
  rating: number;
  likesCount: number;
  likedByIds: string[];
  comments: ReelComment[];
}

export interface ReadingListEntry {
  userId: string;
  bookId: string;
  shelf: ReadingShelf;
  pagesRead: number;
  updatedAt: string;
}

export interface BookRecommendation {
  book: BookItem;
  avgRating: number;
  reviewCount: number;
  reason: string;
}

/* ==================== 3. STUDENT SCHEDULE, TASKS & ATTENDANCE ==================== */
export type WeekDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface ScheduleItem {
  id: string;
  courseCode: string;
  courseTitle: string;
  sessionType: 'LEC' | 'LAB';
  day: WeekDay;
  startTime: string;
  endTime: string;
  room: string;
  instructor: string;
  section: string;
  department: DepartmentName;
}

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface TaskAssignment {
  id: string;
  title: string;
  description: string;
  assignedToUserId: string;
  assignedToName: string;
  assignedByName: string;
  department: DepartmentName;
  dueDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: TaskStatus;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentUserId: string;
  studentName: string;
  department: DepartmentName;
  date: string;
  courseCode: string;
  courseTitle: string;
  timeIn: string;
  timeOut: string | null;
  status: 'PRESENT' | 'LATE' | 'COMPLETED';
}

export interface ScheduleNotification {
  id: string;
  recipientUserId: string; // 'ALL' or userId
  title: string;
  body: string;
  category: 'SCHEDULE' | 'TASK' | 'ATTENDANCE';
  isReadByIds: string[];
  createdAt: string;
}
=======
  autoArchiveEnabled: boolean;
  lastRunAt?: string;
  lastArchivedCount?: number;
}
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
