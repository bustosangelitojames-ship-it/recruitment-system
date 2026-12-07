# Philippine Navy Reserve Recruitment System

> **Serve • Support • Strengthen**  
> Official online application portal and recruitment tracking system for the 122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE (Naval Reserve Command).

---

## ⚓ Overview

The **Navy Reserve Recruitment System** provides a modern, production-ready web platform supporting the complete military reserve intake lifecycle:

1. **Public Application Portal (`/apply`)**: Mobile-first, 3-step wizard where applicants submit personal details, civilian skills, experience, and optional credentials without requiring a login. Data is safeguarded under Republic Act No. 10173 (Philippine Data Privacy Act of 2012).
2. **Applicant Tracking (`/track`)**: Public, privacy-conscious status tracker where candidates enter their Reference Number (`NRR-YYYY-XXXX`) and Email to view their high-level recruitment milestone (internal deliberations and scores remain strictly confidential).
3. **Private Recruitment Tracker (Staff Portal)**: Comprehensive, role-based command center for recruitment officers, screening evaluators, panel members, and board presidents to manage candidates from initial screening to final endorsement.

---

## 🛠 Technology Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router, Server Components & Server Actions, TypeScript)
- **Database & Storage**: [Supabase](https://supabase.com/) (PostgreSQL, Row Level Security, Supabase Storage, Supabase Auth)
- **Styling**: [TailwindCSS](https://tailwindcss.com/) with Navy Blue (`#0B2A5B`) and Gold (`#C9A227`) naval aesthetic
- **Icons**: [Lucide React](https://lucide.dev/)
- **Validation**: [Zod](https://zod.dev/) (Strict client & server validation)
- **QR Code**: Server-side and client-side high-resolution PNG generation
- **Optional Email**: [Resend](https://resend.com/) (system functions seamlessly without it)

---

## 📋 Official Recruitment Pathway (Flowchart)

```
[1. Announcement] ➔ [2. Online Application (/apply)]
                          ↓
              [3. Initial Screening]
                          ↓
              [4. Initial Interview]
                          ↓
     Decision: Qualified for Final Screening?
         ├── NO  ➔ [On Hold / Not Proceeding (Reason Required)] ➔ END
         └── YES ➔ [5. Final Screening]
                      • Final Interview
                      • Psychological Test
                      • Physical Fitness Test (PFT)
                      • Basic Health Screening
                      • Background Investigation (BI)
                          ↓
               Decision: Results Favorable?
                   ├── NO  ➔ [Not Recommended / Not Proceeding] ➔ END
                   └── YES ➔ [6. Endorsement / Process Completed] ➔ COMMISSIONING
```

---

## 📂 Project Structure

```
├── app/
│   ├── (public)/
│   │   ├── apply/            # 3-step mobile-first application form & confirmation
│   │   └── track/            # High-level applicant status tracker
│   ├── (dashboard)/
│   │   ├── dashboard/        # Stat cards, pipeline chart, province stats, needs-attention
│   │   ├── applicants/       # Master table + Kanban view + details page with tabs
│   │   ├── screening/        # Screening queue, eligibility checklist, recommendations
│   │   ├── interviews/       # Boards tracker + 5 Final Screening components (List/Calendar)
│   │   ├── communication/    # Omnichannel contact log (Call, SMS, Email, Messenger)
│   │   ├── applications/     # Read-only immutable raw snapshots + legacy CSV import
│   │   └── settings/         # Recruitment Open/Close switch, QR code downloader, lookups
│   ├── login/                # Staff authentication & demo role switcher
│   ├── globals.css           # Navy/Gold styling variables
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Public home & recruitment announcement landing
├── components/
│   ├── applicants/           # Status change modal with mandatory reason prompt
│   └── dashboard/            # Collapsible sidebar, header, role switcher
├── lib/
│   ├── db/                   # Database operations & local memory store fallback
│   ├── supabase/             # Server, client, and admin Supabase instances + middleware
│   ├── validators/           # Zod application schema & PH mobile regex validation
│   ├── security.ts           # IP hashing, in-memory rate limiting, text sanitization
│   ├── storage.ts            # Private bucket signed URL resolution
│   ├── qrcode.ts             # Official QR code PNG generator
│   └── utils.ts              # Status badges, date formatting, and styling helpers
├── supabase/
│   ├── migrations/           # PostgreSQL migration script (tables, RLS, functions)
│   └── seed.sql              # Lookup tables, PH provinces, criteria, demo staff
└── types/                    # TypeScript interfaces for all entities
```

---

## 🚀 Quickstart & Local Setup

### 1. Prerequisites
- Node.js 18+ or 20+ installed
- Git

### 2. Clone and Install Dependencies
```bash
git clone <your-repo-url>
cd RecruitmentSystem
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Fill in your configuration:
```ini
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-keep-secret

# Application URL (used for QR code and link sharing)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional: Resend API Key for automatic confirmation emails
RESEND_API_KEY=
RESEND_FROM_EMAIL=recruitment@navyreserve.mil.ph

# Optional: Anti-spam captcha toggle
ENABLE_CAPTCHA=false
```

> **Note on Demo / Local Preview Mode**:  
> If Supabase credentials are not yet configured, the system automatically runs with a built-in interactive in-memory store containing pre-populated Filipino reserve applicants, lookups, and demo staff roles (`Admin`, `Recruiter`, `Panel Member`, `Viewer`).

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🗄 Supabase Database & Storage Setup

When setting up your live Supabase project:

1. **Link and migrate** from the repository root:
   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push --include-seed
   ```
   Review `supabase/seed.sql` before applying it; its personnel entries are sample data and should be replaced with approved staff records before launch. The migration creates the schema, indexes, triggers, applicant-number function, private storage bucket, and RLS policies.

2. **Create the first staff account**:
   - In Supabase Dashboard, create the staff user under **Authentication → Users** and copy that user's UUID.
   - In the **SQL Editor**, add the initial administrator profile (replace the values):
     ```sql
     INSERT INTO public.profiles (id, full_name, role)
     VALUES ('<auth-user-uuid>', '<staff-full-name>', 'admin');
     ```
   - Other staff accounts must also have a row in `public.profiles`. New or unauthorized accounts are denied access until an administrator assigns their role.

3. **Configure application secrets** in `.env.local` or your hosting provider:
   - Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the project API settings.
   - Set `SUPABASE_SERVICE_ROLE_KEY` only in server-side environment variables. Never expose or commit it.

4. **Storage Bucket & Security**:
   - The storage bucket `applicant-documents` is created as **private**.
   - Public anonymous access is disabled by RLS.
   - Files are uploaded by server actions using the service role key and served to authenticated staff members via short-lived signed URLs.

---

## 🔐 Auth & Role-Based Permissions (RLS)

| Role | Permissions |
|---|---|
| **Admin** | Full system access: manage recruitment open/closed settings, edit lookup tables, manage user roles, view audit log, and full pipeline operations. |
| **Recruiter / Screener** | Manage applicant registry, perform initial screenings, schedule interview boards, record communication logs, update candidate statuses. |
| **Panel Member** | View assigned applicants, record board interview results and Final Screening evaluations. |
| **Viewer** | Read-only access to dashboard statistics, applicant master list, and submitted records. |

Applicants never have accounts or login credentials. All public form submissions go through Next.js Server Actions with strict Zod validation, honeypot spam protection, and rate limiting.

---

## 📱 Sharing the Public Application QR Code

1. Log into the Staff Portal as an **Admin**.
2. Navigate to **Lists & Settings** in the left sidebar.
3. Under **Public Access QR Code & Portal Link**, preview the high-resolution QR code generated specifically for your deployment URL.
4. Click **Download QR Code (PNG)** to save the high-resolution graphic for printing on posters, tarpaulins, and official recruitment advisories.

---

## 🚢 Vercel Deployment

1. Push your repository to **GitHub**:
   ```bash
   git init
   git add .
   git commit -m "feat: initial release of Navy Reserve Recruitment System"
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git branch -M main
   git push -u origin main
   ```
2. Go to [Vercel](https://vercel.com/) and click **New Project**.
3. Import your GitHub repository.
4. Add the Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (e.g. `https://navyreserve-recruitment.vercel.app`)
5. Click **Deploy**. Vercel will build and deploy the Next.js App Router application automatically.

---

## ⚖ Data Privacy Act (RA 10173) Compliance

In accordance with Philippine Republic Act No. 10173 (Data Privacy Act of 2012):
- Personal data is collected solely for military recruitment, eligibility assessment, and official reserve roster administration.
- Explicit consent is recorded on submission with versioning (`RA-10173-v1`).
- IP addresses are cryptographically hashed using HMAC-SHA256 with server-side secret salts.
- Raw submissions are preserved as immutable, read-only snapshots that cannot be modified or deleted.
