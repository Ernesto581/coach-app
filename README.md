# Coach app

Clickable prototype of a web app (installable on phones, no app store) for a personal trainer and their students.

## What it shows

- **Public page** (`/`): trainer branding plus plans and prices, each with a WhatsApp contact button.
- **Login** (`/login`): one account per student and one for the coach.
- **Student view** (`/student`): plan, membership due date, weight progress chart and routine by day.
- **Coach view** (`/coach`): students list with membership status, and each student's detail.

## Run it

```bash
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm install
npm run dev
```

Open http://localhost:3000. Without `.env.local` the app runs in offline demo mode with mock data (accounts `santiago@demo.test`, `lucia@demo.test`, `martina@demo.test`, `camila@demo.test`, password `demo123`).

## Backend (Supabase)

- `supabase/migrations/` holds the schema. Every table has Row Level Security: students only read their own data, the coach manages only their own students and plans, and the plans table is publicly readable for the landing page.
- `supabase/seed.sql` creates the demo accounts and data. Set the password first with `select set_config('app.demo_password', '<password>', false);`.
- Roles live in `public.profiles` and are assigned by an admin (SQL), never by the client.

## Architecture

```
src/
  domain/          Entities and pure rules (membership status)
  application/     CoachRepository port
  infrastructure/  Supabase adapter and offline mock adapter
  lib/             Repository wiring, session and query hooks
  config/brand.ts  Trainer name, logo initials, WhatsApp number
  components/      UI pieces
  app/             Routes (Next.js App Router)
```

The UI only talks to `CoachRepository`; `src/lib/repository.ts` picks the Supabase adapter when the env vars are set.

## Not done yet

- The coach cannot yet create students, routines or plans from the app (data is loaded with SQL).
- Students cannot yet log their weight from the app (the database already allows it).
- Public sign-ups should be disabled in the Supabase dashboard (Authentication > Sign In / Providers) so only the coach adds accounts.
- The WhatsApp number in `src/config/brand.ts` is a placeholder.
