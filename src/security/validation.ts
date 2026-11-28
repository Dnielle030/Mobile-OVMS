import { DepartmentName } from '../types';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

const INJECTION_PATTERN =
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|EXEC)\b\s+.*(\bFROM\b|\bINTO\b|\bTABLE\b|--|;)|<script\b|<\/script>|javascript:|;\s*--)/i;

export function sanitizeText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().replace(/\s+/g, ' ');
}

export function assertSafeText(value: string, label: string): string {
  const clean = sanitizeText(value);
  if (INJECTION_PATTERN.test(clean)) {
    throw new ValidationError(`${label} contains disallowed script or SQL patterns.`);
  }
  return clean;
}

export interface VisitorFormInput {
  fullName: string;
  contactNumber: string;
  companyOrAddress?: string;
  purpose: string;
  hostEmployee: string;
  department: DepartmentName;
  arrivalDate: string;
  notes?: string;
}

export function validateVisitorInput(raw: VisitorFormInput): VisitorFormInput {
  const fullName = assertSafeText(raw.fullName, 'Visitor name');
  const contactNumber = assertSafeText(raw.contactNumber, 'Contact number');
  const companyOrAddress = raw.companyOrAddress
    ? assertSafeText(raw.companyOrAddress, 'Organization')
    : undefined;
  const purpose = assertSafeText(raw.purpose, 'Purpose');
  const hostEmployee = assertSafeText(raw.hostEmployee, 'Employee to visit');
  const arrivalDate = assertSafeText(raw.arrivalDate, 'Arrival date');
  const notes = raw.notes ? assertSafeText(raw.notes, 'Notes') : undefined;

  if (fullName.length < 2 || fullName.length > 80) {
    throw new ValidationError('Visitor full name must be 2 to 80 characters.');
  }
  if (!/^[a-zA-ZÀ-ÿ\s'.-]+$/.test(fullName)) {
    throw new ValidationError('Visitor name contains invalid characters.');
  }
  const digits = contactNumber.replace(/[\s+()-]/g, '');
  if (!/^\d{7,15}$/.test(digits)) {
    throw new ValidationError('Contact number must contain 7 to 15 digits.');
  }
  if (purpose.length < 3 || purpose.length > 160) {
    throw new ValidationError('Purpose of visit must be 3 to 160 characters.');
  }
  if (hostEmployee.length < 2 || hostEmployee.length > 80) {
    throw new ValidationError('Employee to visit must be 2 to 80 characters.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(arrivalDate)) {
    throw new ValidationError('Arrival date must follow YYYY-MM-DD format.');
  }

  return {
    fullName,
    contactNumber,
    companyOrAddress,
    purpose,
    hostEmployee,
    department: raw.department,
    arrivalDate,
    notes,
  };
}

export function validateLoginInput(username: string, password: string): {
  username: string;
  password: string;
} {
  const cleanUser = assertSafeText(username, 'Username').toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(cleanUser)) {
    throw new ValidationError('Username must be 3-40 alphanumeric/._- characters.');
  }
  if (password.length < 6 || password.length > 128) {
    throw new ValidationError('Password must be at least 6 characters.');
  }
  return { username: cleanUser, password };
}

export function validateStaffInput(input: {
  username: string;
  fullName: string;
  email: string;
  password: string;
}): void {
  const username = assertSafeText(input.username, 'Username').toLowerCase();
  const fullName = assertSafeText(input.fullName, 'Full name');
  const email = assertSafeText(input.email, 'Email').toLowerCase();

  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw new ValidationError('Username must be 3-40 alphanumeric/._- characters.');
  }
  if (fullName.length < 2 || fullName.length > 80) {
    throw new ValidationError('Full name must be 2 to 80 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError('Enter a valid email address.');
  }
  if (input.password.length < 8 || !/[A-Z]/.test(input.password) || !/[0-9]/.test(input.password)) {
    throw new ValidationError('Password needs 8+ chars, an uppercase letter, and a number.');
  }
}
