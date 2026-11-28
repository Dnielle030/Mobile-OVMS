<<<<<<< HEAD
import { DepartmentName } from '../types';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

const INJECTION_PATTERN =
=======
/**
 * Input Validation & Sanitization Layer
 *
 * Security Control #5 & #6:
 * - Client-side validation mirrors backend rules before any record is saved.
 * - Rejects malformed inputs, excessive lengths, and common SQL/script injection payloads.
 */

export class ValidationError extends Error {
  public readonly field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

const SUSPICIOUS_INJECTION_REGEX =
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|EXEC)\b\s+.*(\bFROM\b|\bINTO\b|\bTABLE\b|--|;)|<script\b|<\/script>|javascript:|;\s*--)/i;

export function sanitizeText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().replace(/\s+/g, ' ');
}

<<<<<<< HEAD
export function assertSafeText(value: string, label: string): string {
  const clean = sanitizeText(value);
  if (INJECTION_PATTERN.test(clean)) {
    throw new ValidationError(`${label} contains disallowed script or SQL patterns.`);
  }
  return clean;
=======
export function assertNoInjectionPayload(value: string, fieldLabel: string): void {
  if (SUSPICIOUS_INJECTION_REGEX.test(value)) {
    throw new ValidationError(
      `${fieldLabel} contains disallowed characters or SQL/script patterns.`
    );
  }
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
}

export interface VisitorFormInput {
  fullName: string;
  contactNumber: string;
  companyOrAddress?: string;
  purpose: string;
  hostEmployee: string;
<<<<<<< HEAD
  department: DepartmentName;
  arrivalDate: string;
=======
  department: string;
  arrivalDate: string; // YYYY-MM-DD
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  notes?: string;
}

export function validateVisitorInput(raw: VisitorFormInput): VisitorFormInput {
<<<<<<< HEAD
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

=======
  const fullName = sanitizeText(raw.fullName);
  const contactNumber = sanitizeText(raw.contactNumber);
  const companyOrAddress = raw.companyOrAddress ? sanitizeText(raw.companyOrAddress) : undefined;
  const purpose = sanitizeText(raw.purpose);
  const hostEmployee = sanitizeText(raw.hostEmployee);
  const department = sanitizeText(raw.department);
  const arrivalDate = sanitizeText(raw.arrivalDate);
  const notes = raw.notes ? sanitizeText(raw.notes) : undefined;

  if (fullName.length < 2 || fullName.length > 80) {
    throw new ValidationError('Visitor full name must be between 2 and 80 characters.', 'fullName');
  }
  if (!/^[a-zA-ZÀ-ÿ\s'.-]+$/.test(fullName)) {
    throw new ValidationError('Visitor name contains invalid characters.', 'fullName');
  }

  // Accepts standard local/international phone digits (7 to 15 digits)
  const digitsOnly = contactNumber.replace(/[\s+()-]/g, '');
  if (!/^\d{7,15}$/.test(digitsOnly)) {
    throw new ValidationError(
      'Contact number must contain 7 to 15 digits (e.g., 09171234567).',
      'contactNumber'
    );
  }

  if (purpose.length < 3 || purpose.length > 160) {
    throw new ValidationError('Purpose of visit must be between 3 and 160 characters.', 'purpose');
  }

  if (hostEmployee.length < 2 || hostEmployee.length > 80) {
    throw new ValidationError(
      'Employee to visit must be between 2 and 80 characters.',
      'hostEmployee'
    );
  }

  if (department.length < 2 || department.length > 60) {
    throw new ValidationError('Department must be between 2 and 60 characters.', 'department');
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(arrivalDate)) {
    throw new ValidationError('Arrival date must follow YYYY-MM-DD format.', 'arrivalDate');
  }

  if (companyOrAddress && companyOrAddress.length > 100) {
    throw new ValidationError('Organization/Address cannot exceed 100 characters.', 'companyOrAddress');
  }

  if (notes && notes.length > 240) {
    throw new ValidationError('Notes cannot exceed 240 characters.', 'notes');
  }

  assertNoInjectionPayload(fullName, 'Visitor name');
  assertNoInjectionPayload(purpose, 'Purpose of visit');
  assertNoInjectionPayload(hostEmployee, 'Employee name');
  assertNoInjectionPayload(department, 'Department');
  if (companyOrAddress) assertNoInjectionPayload(companyOrAddress, 'Organization');
  if (notes) assertNoInjectionPayload(notes, 'Notes');

>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  return {
    fullName,
    contactNumber,
    companyOrAddress,
    purpose,
    hostEmployee,
<<<<<<< HEAD
    department: raw.department,
=======
    department,
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    arrivalDate,
    notes,
  };
}

export function validateLoginInput(username: string, password: string): {
  username: string;
  password: string;
} {
<<<<<<< HEAD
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
=======
  const cleanUsername = sanitizeText(username).toLowerCase();
  if (cleanUsername.length < 3 || cleanUsername.length > 40) {
    throw new ValidationError('Username must be 3 to 40 characters.', 'username');
  }
  if (!/^[a-z0-9._-]+$/.test(cleanUsername)) {
    throw new ValidationError(
      'Username may only contain letters, numbers, dots, underscores, or hyphens.',
      'username'
    );
  }
  if (password.length < 6 || password.length > 128) {
    throw new ValidationError('Password must be at least 6 characters.', 'password');
  }
  assertNoInjectionPayload(cleanUsername, 'Username');
  return { username: cleanUsername, password };
}

export function validateStaffAccountInput(input: {
  username: string;
  fullName: string;
  email: string;
  department: string;
  password?: string;
  isNew: boolean;
}): void {
  const username = sanitizeText(input.username).toLowerCase();
  const fullName = sanitizeText(input.fullName);
  const email = sanitizeText(input.email).toLowerCase();
  const department = sanitizeText(input.department);
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c

  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw new ValidationError('Username must be 3-40 alphanumeric/._- characters.');
  }
  if (fullName.length < 2 || fullName.length > 80) {
    throw new ValidationError('Full name must be 2 to 80 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError('Enter a valid email address.');
  }
<<<<<<< HEAD
  if (input.password.length < 8 || !/[A-Z]/.test(input.password) || !/[0-9]/.test(input.password)) {
    throw new ValidationError('Password needs 8+ chars, an uppercase letter, and a number.');
  }
=======
  if (department.length < 2 || department.length > 60) {
    throw new ValidationError('Department must be 2 to 60 characters.');
  }
  if (input.isNew || (input.password && input.password.length > 0)) {
    const pw = input.password ?? '';
    if (pw.length < 8 || !/[A-Z]/.test(pw) || !/[0-9]/.test(pw)) {
      throw new ValidationError(
        'Password must be at least 8 characters and include an uppercase letter and a number.'
      );
    }
  }
  assertNoInjectionPayload(fullName, 'Full name');
  assertNoInjectionPayload(department, 'Department');
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
}
