Rexos | Digital Passport
A bilingual digital loyalty platform for Rexos Restaurant & Cafe, designed to reward returning customers through a digital passport, collectible stamps, and mystery rewards.
Overview
Rexos Digital Passport replaces traditional paper loyalty cards with a responsive web application. Customers can create an account, track their visits, collect stamps, and unlock rewards. Cashiers manage eligible transactions and reward redemption, while administrators manage customers, rewards, staff access, and program settings.

Customers can access the platform through a web browser without installing an application.
Features
Customer Portal
- Account registration and sign-in using a phone number and password.
- Digital passport with real-time stamp tracking.
- Unique membership QR code.
- Mystery reward selection after completing the passport.
- Visit and reward redemption history.
- Profile name editing and password-confirmed account deletion.
- Arabic and English interfaces with RTL and LTR support.
Cashier Portal
- Secure staff sign-in.
- Customer lookup by phone number, membership ID, or QR camera scanner.
- Stamp issuance for eligible invoices.
- Duplicate invoice prevention.
- Reward redemption and automatic creation of a new loyalty cycle.
- Customer activity and real-time updates.
Admin Portal
- Dashboard with loyalty program statistics and charts.
- Customer management and account activation/deactivation.
- Reward library management.
- Default and personalized mystery rewards.
- Staff management and loyalty program settings.
- Analytics for visits, eligible invoice revenue, and reward redemption.
Loyalty Program
The initial program configuration requires 10 stamps to unlock a reward. Customers receive one stamp per eligible invoice of 100 ILS or more. The minimum invoice amount is configurable through the admin portal.

After collecting the required stamps, the customer selects one of four mystery reward cards. The cashier confirms redemption, and a new loyalty cycle begins while previous activity remains recorded.
Technology Stack
Layer	Technology
Frontend	Next.js (App Router), React, TypeScript
Styling	Tailwind CSS, custom CSS
Backend	Supabase, PostgreSQL, SQL RPC functions
Authentication	Supabase Auth
Live updates	Supabase Realtime
QR codes	qrcode.react, jsQR
Charts	Recharts
Icons	Lucide React
Deployment target	Vercel


Project Structure
rexos-passport/
├── public/
│   └── branding/
├── src/
│   ├── app/
│   │   ├── admin/
│   │   ├── api/account/delete/
│   │   ├── cashier/
│   │   ├── login/
│   │   ├── passport/
│   │   ├── staff/login/
│   │   ├── unauthorized/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   └── proxy.ts
├── supabase/
│   └── migrations/
├── .env.example
├── package.json
└── README.md
Getting Started
Prerequisites
- Node.js compatible with the project's Next.js version (Node.js 22 recommended).
- npm and Git.
- A configured Supabase project.
Installation
Clone this repository, open its root directory, and install dependencies:
npm install
Create a .env.local file in the project root:
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SECRET_KEY=your_server_only_secret_key
If the account deletion API is configured with the legacy service-role key instead, use SUPABASE_SERVICE_ROLE_KEY as supported by the implementation.

Never commit .env.local, secret keys, or service-role credentials. Secret keys must remain server-side and must not use the NEXT_PUBLIC_ prefix.
Database Setup
For a fresh Supabase project, apply the SQL migrations in supabase/migrations/ in numerical order. Do not rerun previously applied migrations against an existing database.

Configure Supabase Auth for phone-and-password customer accounts and email-based staff accounts. The current demonstration flow does not require SMS delivery. Remove test OTP settings before deployment. Provision staff accounts and their corresponding profile roles securely through authorized administration; do not expose staff registration publicly.
Development
npm run dev
Open http://localhost:3000.
Code Checks and Production Build
npx tsc --noEmit
npx eslint src
npm run build
npm run start
Application Routes
Route	Purpose
/	Landing page and customer registration
/login	Customer sign-in
/passport	Customer digital passport
/staff/login	Staff sign-in
/cashier	Cashier dashboard
/admin	Admin dashboard
/unauthorized	Access-denied page


Security and Data Handling
The application is designed around role-based access control, PostgreSQL Row Level Security (RLS), and restricted database RPC functions. Stamp issuance and reward redemption are validated on the backend. Account deletion requires password confirmation, and server-only credentials must remain protected.

These controls require verification in the deployed environment. Phone-and-password authentication in the current demonstration does not establish ownership of a phone number, and a secure password recovery flow is not yet provided. These limitations must be addressed before commercial operation. Historical transaction records may be retained after personal account information is removed.
Deployment
1. Push the project to a GitHub repository without committing secrets.
2. Import the repository into Vercel as a Next.js project.
3. Add the required environment variables in the Vercel project settings.
4. Deploy and configure the Supabase Auth Site URL and any required redirect URLs.
5. Verify registration, login, role restrictions, stamp issuance, mystery rewards, redemption, account deletion, and realtime updates on the deployed site.
Camera scanning requires HTTPS or a supported secure local context such as localhost.

Use a hosting plan that permits the intended use. Vercel Hobby is intended for personal, non-commercial use; commercial restaurant operation requires an appropriate plan.

Project Status
Developed as a hackathon project for Rexos Restaurant & Cafe. The application is prepared for deployment testing; commercial launch requires security verification, removal of test data, and an appropriate account verification and recovery strategy.
Rexos Digital Passport — More visits. More rewards.