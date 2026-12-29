# Coach app

Clickable prototype of a web app (installable on phones, no app store) for a personal trainer and their students.

## What it shows

- **Public page** (`/`): trainer branding plus plans and prices, each with a WhatsApp contact button.
- **Login** (`/login`): one account per student and one for the coach.
- **Student view** (`/student`): plan, membership due date, weight progress chart and routine by day.
- **Coach view** (`/coach`): students list with membership status; create students, edit plan/goal/due date (with a "+1 mes" renewal button), edit routines (`/coach/students/[id]/routine`) and the public plans and prices (`/coach/plans`).
- Students log their weight and waist, and mark each routine session as done with the weights they used.
- Adherence: the coach panel shows who is on track, needs attention (5+ days without training) or is at risk (10+ days), sorted by who needs a message first.
- Optional setting: pause a student's routine while her membership is overdue (enforced in the database).
- Student tiers: trainers pay by active students (10, 25, 50 or unlimited, plus a 10% margin). A database trigger refuses to add or restore students beyond that. Archived students keep their history, do not count, and cannot see their routine or log.
- Health record: the student answers a readiness questionnaire and uploads a medical certificate (private bucket `medical`, opened through 60-second links). Only the student and their coach can read it, not the platform admin.
- Exercise bank in the routine editor: built-in exercises (`src/domain/exerciseBank.ts`) plus the trainer's own.
- Landing prices: set `priceTiers` in `src/config/product.ts`; `null` shows "A consultar".

## Run it

```bash
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm install
npm run dev
npm test        # unit tests (Vitest)
```

Open http://localhost:3000. Without `.env.local` the app runs in offline demo mode with mock data (accounts `santiago@demo.test`, `lucia@demo.test`, `martina@demo.test`, `camila@demo.test`, password `demo123`).

## Backend (Supabase)

- `supabase/migrations/` holds the schema. Every table has Row Level Security: students only read their own data, the coach manages only their own students and plans, and the plans table is publicly readable for the landing page.
- `supabase/functions/create-student` is an Edge Function that creates student accounts; it checks the caller is a coach and uses the service role only inside Supabase.
- `save_routine` (SQL function) saves a whole routine atomically and runs with the caller's permissions.
- `supabase/seed.sql` creates the demo accounts and data. Set the password first with `select set_config('app.demo_password', '<password>', false);`.
- Roles live in `public.profiles` and are assigned by an admin (SQL), never by the client.

## Architecture

```
src/
  domain/          Entities and pure rules (membership status)
  application/     CoachRepository port
  infrastructure/  Supabase adapter and offline mock adapter
  lib/             Repository wiring, session and query hooks
  config/product.ts  Product name, trial length, price tiers, sales WhatsApp
  components/      UI pieces
  app/             Routes (Next.js App Router)
```

The UI only talks to `CoachRepository`; `src/lib/repository.ts` picks the Supabase adapter when the env vars are set.

## Deploy (Vercel)

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the Vercel project's environment variables; without them the deployed app runs in offline demo mode.

## Not done yet

- Public sign-ups should be disabled in the Supabase dashboard (Authentication > Sign In / Providers) so only the coach adds accounts.
- `salesWhatsapp` and the tier prices in `src/config/product.ts` are not set.

## Platform admin

`/admin` lists every trainer with students, recent activity and subscription state, and lets the owner record manual payments, extend trials, change the student tier or cancel. To make an account an admin, create the user in Supabase (Authentication → Users → Add user), then run in the SQL editor:

```sql
insert into public.profiles (id, role, full_name)
select id, 'admin', 'Admin' from auth.users where email = 'YOUR_EMAIL';
```

Admins read nothing through table policies; they only use the `admin_*` functions, which check the role first.
