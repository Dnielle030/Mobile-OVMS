# Office Visitor Management System (OVMS)

A React Native (TypeScript + Expo) mobile application and reference secure Node.js + SQLite REST backend designed to replace manual paper visitor logbooks with digital records, QR check-in/check-out, visit approvals, reporting, and Information Assurance security controls.

## Demo Accounts
- **Receptionist / Office Staff**: `receptionist` / `Staff@2026`
- **Administrator**: `admin` / `Admin@2026`

## Folder Structure
```
office-visitor-management/
├── App.tsx
├── src/
│   ├── types/index.ts                    # Domain models (Users, Visitors, Leaves, Audit Logs, Reports)
│   ├── theme/tokens.ts                   # Color, spacing, and border radius tokens
│   ├── security/
│   │   ├── rbac.ts                       # Permission matrix & requirePermission() guards
│   │   ├── validation.ts                 # Client/shared input validation & injection pattern checks
│   │   ├── crypto.ts                     # Salted password hashing, session tokens, QR pass signing/verification
│   │   └── dataPrivacy.ts                # PII contact masking & duration formatting
│   ├── services/
│   │   ├── storage.ts                    # SecureStore session persistence & AsyncStorage DB
│   │   ├── apiClient.ts                  # Bearer-authenticated REST API client contract
│   │   └── visitorService.ts             # Offline-ready service layer enforcing RBAC, validation & auditing
│   ├── context/AuthContext.tsx           # Auth session lifecycle & 8-hour token expiry checks
│   ├── components/                       # Header, StatCard, StatusBadge, VisitorCard, QRPassModal, EditVisitorModal
│   ├── navigation/AppNavigator.tsx       # Role-based tab navigation (Receptionist vs Admin)
│   └── screens/                          # Login, Receptionist Dashboard, Registration/QR, Current, Logs, Admin Dashboard/Reports, Approvals, Activity Logs, Staff & Retention
└── backend/                              # Reference Node.js + node:sqlite API with prepared statements
```

## Security & Information Assurance Controls
1. **Authentication**: Only active office staff accounts can authenticate; brute-force throttling locks repeated failed logins.
2. **Role-Based Access Control (RBAC)**: Enforced in `src/security/rbac.ts`, `src/services/visitorService.ts`, and `backend/server.js`.
3. **Password Hashing**: Iterated salted SHA-256 on local mobile storage (`src/security/crypto.ts`) and `crypto.scryptSync` + `timingSafeEqual` on the backend (`backend/security.js`).
4. **Data Privacy**: Visitor contact numbers are masked for Receptionists (`0917••••501`) and unmasked only for authorized Administrators.
5. **SQL Injection Prevention**: `backend/db.js` and `backend/server.js` use 100% parameterized `node:sqlite` prepared statements (`db.prepare(...).get/all/run`).
6. **Input Validation**: `src/security/validation.ts` validates names, phone digits, dates, password complexity, and rejects suspicious script/SQL patterns.
7. **Activity Logs**: Every login, logout, registration, QR scan, check-out, authorized edit, approval, staff change, report, and archive run writes an immutable audit log entry.
8. **Data Integrity**: Signed QR passes (`OVMS1|id|badge|sig`), duplicate checkout prevention, read-only archived records, and mandatory edit audit reasons.
9. **Session Security**: Auth tokens stored via `expo-secure-store` with automatic expiration checks.

## Running the Project
### Mobile App (Expo)
```bash
npm install
npx expo start
```

### Reference Secure Backend (Node 22+/26+)
```bash
cd backend
npm start
```
