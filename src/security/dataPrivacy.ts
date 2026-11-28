import { PublicUser, VisitorRecord } from '../types';
import { hasPermission } from './rbac';

/**
 * Data Privacy & Integrity Utilities
 *
 * Security Control #4 & #8:
 * - Restricts exposure of visitor contact numbers in list/log views unless the user
 *   holds `visitor:view_unmasked_pii` (Administrator).
 * - Formats dates/durations consistently to preserve audit accuracy.
 */
export function maskContactNumber(contactNumber: string): string {
  const clean = contactNumber.trim();
  if (clean.length <= 4) return '••••';
  const start = clean.slice(0, 3);
  const end = clean.slice(-3);
  const hiddenCount = Math.max(3, clean.length - 6);
  return `${start}${'•'.repeat(hiddenCount)}${end}`;
}

export function getDisplayContact(
  record: VisitorRecord,
  viewer: PublicUser | null,
  revealIfAdmin = true
): string {
  if (viewer && revealIfAdmin && hasPermission(viewer.role, 'visitor:view_unmasked_pii')) {
    return record.contactNumber;
  }
  return maskContactNumber(record.contactNumber);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTimeShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTimeShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return `${dt.toLocaleDateString()} ${dt.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export function computeStayDurationMinutes(timeIn: string | null, timeOut: string | null): number {
  if (!timeIn) return 0;
  const start = new Date(timeIn).getTime();
  const end = timeOut ? new Date(timeOut).getTime() : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  return Math.round((end - start) / 60000);
}

export function formatDuration(minutes: number): string {
  if (minutes < 1) return '< 1m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
