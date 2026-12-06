import {
  ActivityLog,
  LeaveApplication,
  RetentionPolicy,
  StudentVisitPref,
  SystemUser,
  VisitorRecord,
} from '../types';
import { hashPassword, signQrPayload } from '../security/crypto';
import { getTodayIsoDate } from '../security/dataPrivacy';

export interface UnifiedDatabase {
  users: SystemUser[];
  visitors: VisitorRecord[];
  leaves: LeaveApplication[];
  logs: ActivityLog[];
  retention: RetentionPolicy;
  studentVisitPrefs: Record<string, StudentVisitPref>;
}

function daysAgoIsoDate(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function isoAtDaysAgo(daysAgo: number, hour: number, minute: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  dt.setHours(hour, minute, 0, 0);
  return dt.toISOString();
}

export async function buildInitialDatabase(): Promise<UnifiedDatabase> {
  const today = getTodayIsoDate();
  const adminHash = await hashPassword('Admin@2026');
  const staffHash = await hashPassword('Staff@2026');
  const studentHash = await hashPassword('Student@2026');

  // Exact sample people: Jonathan Coja, Danielle Peradilla, Harvie Marcelo, Lance Munar,
  // Roben Bergado, Johhny Science, Ivan Lopez, Cavite Subion, Ian Rabanzo, Tenz, Neon, Hush
  const users: SystemUser[] = [
    {
      id: 'usr_admin_01',
      username: 'admin',
      fullName: 'Jonathan Coja',
      email: 'jonathan.coja@campus.edu',
      role: 'ADMIN',
      department: 'CEIT',
      isActive: true,
      passwordHash: adminHash,
      createdAt: isoAtDaysAgo(60, 8, 0),
    },
    {
      id: 'usr_recep_01',
      username: 'receptionist',
      fullName: 'Danielle Peradilla',
      email: 'danielle.peradilla@campus.edu',
      role: 'RECEPTIONIST',
      department: 'DIT',
      isActive: true,
      passwordHash: staffHash,
      createdAt: isoAtDaysAgo(45, 8, 0),
    },
    {
      id: 'usr_stu_01',
      username: 'student',
      fullName: 'Harvie Marcelo',
      email: 'harvie.marcelo@campus.edu',
      role: 'STUDENT',
      department: 'DIT',
      section: 'BSIT 3-6',
      isActive: true,
      passwordHash: studentHash,
      createdAt: isoAtDaysAgo(30, 8, 0),
    },
    {
      id: 'usr_stu_02',
      username: 'lance.munar',
      fullName: 'Lance Munar',
      email: 'lance.munar@campus.edu',
      role: 'STUDENT',
      department: 'DIT',
      section: 'BSIT 3-6',
      isActive: true,
      passwordHash: studentHash,
      createdAt: isoAtDaysAgo(30, 8, 0),
    },
    {
      id: 'usr_stu_03',
      username: 'roben.bergado',
      fullName: 'Roben Bergado',
      email: 'roben.bergado@campus.edu',
      role: 'STUDENT',
      department: 'DIET',
      section: 'BSIT 3-6',
      isActive: true,
      passwordHash: studentHash,
      createdAt: isoAtDaysAgo(25, 8, 0),
    },
  ];

  const visitorsRaw: Array<Omit<VisitorRecord, 'qrPayload'>> = [
    {
      id: 'vis_1001',
      badgeCode: 'V-2026-1001',
      fullName: 'Johhny Science',
      contactNumber: '09171234501',
      companyOrAddress: 'DIT Research Partner',
      purpose: 'Information Assurance Lab Consultation',
      hostEmployee: 'Jonathan Coja',
      department: 'DIT',
      arrivalDate: today,
      timeIn: isoAtDaysAgo(0, 8, 15),
      timeOut: null,
      status: 'CHECKED_IN',
      checkInMethod: 'QR_CODE',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Danielle Peradilla',
      approvedByUserId: 'usr_admin_01',
      approvedByName: 'Jonathan Coja',
      notes: 'Carrying security audit tablet',
      updatedAt: isoAtDaysAgo(0, 8, 15),
    },
    {
      id: 'vis_1002',
      badgeCode: 'V-2026-1002',
      fullName: 'Ivan Lopez',
      contactNumber: '09182345612',
      companyOrAddress: 'Automotive Industry Guild',
      purpose: 'Automotive Lab Equipment Calibration',
      hostEmployee: 'Engr. Ortiz',
      department: 'Automotive',
      arrivalDate: today,
      timeIn: isoAtDaysAgo(0, 9, 30),
      timeOut: null,
      status: 'CHECKED_IN',
      checkInMethod: 'MANUAL',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Danielle Peradilla',
      updatedAt: isoAtDaysAgo(0, 9, 30),
    },
    {
      id: 'vis_1003',
      badgeCode: 'V-2026-1003',
      fullName: 'Cavite Subion',
      contactNumber: '09209876543',
      companyOrAddress: 'Regional Engineering Council',
      purpose: 'IE & Engineering Accreditation Review',
      hostEmployee: 'Prof. Sanchez',
      department: 'IE',
      arrivalDate: today,
      timeIn: null,
      timeOut: null,
      status: 'PENDING_APPROVAL',
      checkInMethod: 'QR_CODE',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Danielle Peradilla',
      notes: 'Needs CEIT Dean / Admin approval for server room tour',
      updatedAt: isoAtDaysAgo(0, 8, 0),
    },
    {
      id: 'vis_1004',
      badgeCode: 'V-2026-1004',
      fullName: 'Ian Rabanzo',
      contactNumber: '09175559012',
      companyOrAddress: 'Campus Alumni Network',
      purpose: 'CEIT Capstone Guest Panelist',
      hostEmployee: 'Prof. Benedicto',
      department: 'CEIT',
      arrivalDate: today,
      timeIn: isoAtDaysAgo(0, 7, 45),
      timeOut: isoAtDaysAgo(0, 9, 20),
      status: 'CHECKED_OUT',
      checkInMethod: 'MANUAL',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Danielle Peradilla',
      checkedOutByUserId: 'usr_recep_01',
      checkedOutByName: 'Danielle Peradilla',
      updatedAt: isoAtDaysAgo(0, 9, 20),
    },
    {
      id: 'vis_1005',
      badgeCode: 'V-2026-1005',
      fullName: 'Tenz',
      contactNumber: '09193334455',
      companyOrAddress: 'Esports & Tech Org',
      purpose: 'DIET Electronics Lab Demo',
      hostEmployee: 'Engr. Bawar',
      department: 'DIET',
      arrivalDate: daysAgoIsoDate(3),
      timeIn: isoAtDaysAgo(3, 13, 0),
      timeOut: isoAtDaysAgo(3, 15, 10),
      status: 'CHECKED_OUT',
      checkInMethod: 'QR_CODE',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Danielle Peradilla',
      checkedOutByUserId: 'usr_recep_01',
      checkedOutByName: 'Danielle Peradilla',
      updatedAt: isoAtDaysAgo(3, 15, 10),
    },
    {
      id: 'vis_1006',
      badgeCode: 'V-2026-1006',
      fullName: 'Neon',
      contactNumber: '09164448899',
      companyOrAddress: 'Robotics & Automation Co.',
      purpose: 'Engineering Robotics Seminar',
      hostEmployee: 'Prof. Polines',
      department: 'Engineering',
      arrivalDate: daysAgoIsoDate(100),
      timeIn: isoAtDaysAgo(100, 10, 0),
      timeOut: isoAtDaysAgo(100, 12, 30),
      status: 'CHECKED_OUT',
      checkInMethod: 'MANUAL',
      registeredByUserId: 'usr_recep_01',
      registeredByName: 'Danielle Peradilla',
      checkedOutByUserId: 'usr_recep_01',
      checkedOutByName: 'Danielle Peradilla',
      updatedAt: isoAtDaysAgo(100, 12, 30),
    },
  ];

  const visitors: VisitorRecord[] = await Promise.all(
    visitorsRaw.map(async (v) => ({
      ...v,
      qrPayload: await signQrPayload(v.id, v.badgeCode),
    }))
  );

  const leaves: LeaveApplication[] = [
    {
      id: 'lv_01',
      staffUserId: 'usr_recep_01',
      staffName: 'Danielle Peradilla',
      department: 'DIT',
      leaveType: 'VACATION',
      startDate: daysAgoIsoDate(-4),
      endDate: daysAgoIsoDate(-5),
      reason: 'Attending family milestone event',
      status: 'PENDING',
      createdAt: isoAtDaysAgo(1, 14, 0),
    },
  ];

  const logs: ActivityLog[] = [
    {
      id: 'log_01',
      timestamp: isoAtDaysAgo(0, 9, 30),
      actorUserId: 'usr_recep_01',
      actorName: 'Danielle Peradilla',
      actorRole: 'RECEPTIONIST',
      action: 'VISITOR_REGISTERED',
      targetType: 'VISITOR',
      targetId: 'vis_1002',
      summary: 'Registered and checked in Ivan Lopez (Automotive).',
    },
    {
      id: 'log_02',
      timestamp: isoAtDaysAgo(0, 9, 20),
      actorUserId: 'usr_recep_01',
      actorName: 'Danielle Peradilla',
      actorRole: 'RECEPTIONIST',
      action: 'VISITOR_CHECKED_OUT',
      targetType: 'VISITOR',
      targetId: 'vis_1004',
      summary: 'Checked out Ian Rabanzo (Badge V-2026-1004, CEIT).',
    },
    {
      id: 'log_03',
      timestamp: isoAtDaysAgo(0, 8, 15),
      actorUserId: 'usr_recep_01',
      actorName: 'Danielle Peradilla',
      actorRole: 'RECEPTIONIST',
      action: 'VISITOR_QR_SCANNED',
      targetType: 'VISITOR',
      targetId: 'vis_1001',
      summary: 'QR check-in completed for Johhny Science (DIT).',
    },
  ];

  return {
    users,
    visitors,
    leaves,
    logs,
    retention: { retentionDays: 90 },
    studentVisitPrefs: {
      usr_stu_01: {
        purpose: 'DIT Office Consultation',
        hostEmployee: 'Jonathan Coja',
        department: 'DIT',
      },
    },
  };
}
