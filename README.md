# Gepard Racing Portal

Official team management, member onboarding, dues tracking, and administration portal for **Gepard Racing**.

**Live Portal:** [https://gepard-racing.web.app](https://gepard-racing.web.app)

---

## Core Features

### 1. Restricted Google Authentication & Access Control
- **Domain-Restricted Sign-In:** Only verified team Google accounts matching `gr.skcet.<member>@gmail.com` are permitted (`GR_EMAIL_REGEX` in `src/context/AuthContext.jsx`). Unauthorized accounts are automatically signed out.
- **Role-Based Authorization:** Admin privileges are checked dynamically against `public.admin_emails`, gating `/admin` and `/admin/emergency-print` behind `AdminRoute` in `src/App.jsx` and scoping `/dues` behavior by role.
- **Error Boundary & Route Transitions:** Client-side navigation includes an interactive `ErrorBoundary`, smooth page transitions, and a top progress sweep bar.

### 2. Member Onboarding (`/`)
- **5-Section Registration Flow (`src/pages/OnboardingPage.jsx`):**
  1. **Team Verification:** Authenticated team email and team access passcode verification.
  2. **Personal & Academic Details:** Name, roll number, department, academic year, personal mobile number, and **Residence Type** (`Hosteller` / `Day Scholar`).
  3. **Family & Emergency Details:** Parent/guardian details and emergency contact information.
  4. **Team Role, Medical & Licenses:** Team role assignment, blood group, medical notes, jersey size, and driving license details.
  5. **Passport Photo Upload (`src/components/PassportPhotoCropper.jsx`):** Interactive cropper enforcing a `3.5:4.5` (`420×540`) JPEG passport photo stored in Supabase Storage.
- **Post-Registration Confirmation:** Registered users automatically transition to a locked confirmation summary displaying their live verification status.

### 3. Team Dues Portal (`/dues`)
- **3-Installment Schedule (`src/pages/DuesPage.jsx`):** Tracks the `₹10,000` season fee split across three installments (`₹4,000` + `₹3,000` + `₹3,000`) with UPI/QR payment proof upload.
- **Role-Based View:**
  - **Admins (`isAdmin === true`):** Access **Member Lookup** (`Roll Number` + `Team Access Passcode`) and **Switch Member** controls powered by Supabase RPCs (`get_member_dues_status`, `submit_due_payment`).
  - **Team Members (`isAdmin === false`):** Automatically load their own record from `team_members` and `due_payments` without member lookup access, or see a direct prompt to complete onboarding first if not yet registered.

### 4. Admin Dashboard (`/admin`) & Emergency Print (`/admin/emergency-print`)
- **Roster KPIs & Filtering (`StatsBar.jsx`, `MemberTable.jsx`):** Live summary cards paired with search and multi-criteria filters.
- **Member Inspector (`MemberInspectorModal.jsx`):** Inspect and edit member profiles, verify or update onboarding status, review payment proofs or mark cash verifications, and remove records.
- **Exports & Printable Medical Sheet (`src/utils/exportUtils.js`, `EmergencyPrintPage.jsx`):**
  - Export team roster workbooks as `.xlsx` via SheetJS (`xlsx`).
  - Download all member passport photos bundled in a `.zip` archive (`jszip` + `file-saver`).
  - Print ink-friendly emergency medical and contact sheets from `/admin/emergency-print`.

### 5. Navigation & Persistent Light / Dark Theme
- **Consolidated Navbar (`Navbar.jsx`):** Single top-right account dropdown menu (`Team Portal / Home`, `Member Onboarding`, `Pay Dues`, `Admin Dashboard` for admins, and `Sign Out` guarded by `SignOutModal.jsx`).
- **Light / Dark Switcher (`ThemeContext.jsx`, `ThemeToggle.jsx`):** Circular icon-only theme button persisting `gepard-theme` in `localStorage` and applying `.dark` cleanly before first paint.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, React Router DOM 7 |
| **Build Tool** | Vite 7 (`@vitejs/plugin-react`) |
| **Styling & Icons** | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React (`lucide-react`) |
| **Backend & Auth** | Supabase (`@supabase/supabase-js` — Google OAuth, PostgreSQL, Storage, RPC, RLS) |
| **Exports** | SheetJS (`xlsx`), JSZip (`jszip`), FileSaver (`file-saver`) |
| **Hosting** | Firebase Hosting (`gepard-racing`) |

---

## Project Structure

```text
├── public/
│   ├── favicon.svg
│   └── gepard-logo.jpg
├── src/
│   ├── components/
│   │   ├── AbstractUiMockup.jsx
│   │   ├── LoginPage.jsx
│   │   ├── MemberInspectorModal.jsx
│   │   ├── MemberTable.jsx
│   │   ├── Navbar.jsx
│   │   ├── PassportPhotoCropper.jsx
│   │   ├── SignOutModal.jsx
│   │   ├── StatsBar.jsx
│   │   ├── StatusBadge.jsx
│   │   └── ThemeToggle.jsx
│   ├── constants/
│   │   └── teamOptions.js
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── ThemeContext.jsx
│   ├── lib/
│   │   └── supabaseClient.js
│   ├── pages/
│   │   ├── AdminPage.jsx
│   │   ├── DuesPage.jsx
│   │   ├── EmergencyPrintPage.jsx
│   │   └── OnboardingPage.jsx
│   ├── utils/
│   │   └── exportUtils.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .firebaserc
├── firebase.json
├── index.html
└── package.json
```

---

## Database & Security Architecture (Supabase)

- **PostgreSQL Tables (`public` schema):**
  - `team_members`: Stores verified member onboarding, academic, residence, emergency contact, role, jersey, medical, and verification status fields.
  - `due_payments`: Tracks installment numbers, amounts, payment proof URLs, and admin verification states linked to members.
  - `admin_emails`: Allowlist of authorized administrator email addresses checked on sign-in.
- **Storage Buckets (`src/lib/supabaseClient.js`):**
  - `member-photos`: Cropped member passport JPEG uploads.
  - `payment-proofs`: Uploaded UPI/payment confirmation screenshots for dues installments.
- **RPC Functions & RLS:**
  - `get_member_dues_status` and `submit_due_payment` handle dues lookup and installment submissions alongside Row-Level Security (RLS) policies and domain checks restricting access to `gr.skcet.<member>@gmail.com` accounts.

---

## Local Development & Deployment

### Prerequisites
- **Node.js 18+** and **npm**
- A configured **Supabase** project (with Google OAuth, schema/RPCs, and storage buckets)
- **Firebase CLI** (for deploying to Firebase Hosting)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and populate your Supabase project credentials:
```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

> **Security Note:** `.env`, `.env.local`, and `.env.*.local` are ignored by `.gitignore` and must never be committed.

### 3. Run Locally
```bash
npm run dev
```

### 4. Build & Deploy to Firebase Hosting
```bash
npm run build
npx firebase-tools deploy --only hosting --project gepard-racing
```
