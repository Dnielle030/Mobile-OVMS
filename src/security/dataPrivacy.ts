import { PublicUser, VisitorRecord } from '../types';
import { hasPermission } from './rbac';

export function maskContactNumber(contactNumber: string): string {
  const clean = contactNumber.trim();
  if (clean.length <= 4) return '••••';
  return `${clean.slice(0, 3)}${'•'.repeat(Math.max(3, clean.length - 6))}${clean.slice(-3)}`;
}

export function getDisplayContact(record: VisitorRecord, viewer: PublicUser | null): string {
  if (viewer && hasPermission(viewer.role, 'visitor:view_unmasked_pii')) {
    return record.contactNumber;
  }
  return maskContactNumber(record.contactNumber);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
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

export function computeStayMinutes(timeIn: string | null, timeOut: string | null): number {
  if (!timeIn) return 0;
  const s = new Date(timeIn).getTime();
  const e = timeOut ? new Date(timeOut).getTime() : Date.now();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
  return Math.round((e - s) / 60000);
}

export function formatDuration(minutes: number): string {
  if (minutes < 1) return '< 1m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
