# Coach app

Clickable prototype of a web app (installable on phones, no app store) for a personal trainer and their students.

## What it shows

- **Public page** (`/`): trainer branding plus plans and prices, each with a WhatsApp contact button.
- **Login** (`/login`): one account per student and one for the coach.
- **Student view** (`/student`): plan, membership due date, weight progress chart and routine by day.
- **Coach view** (`/coach`): students list with membership status, and each student's detail.

Demo accounts (password `demo123`): `santiago` (coach), `lucia`, `martina`, `camila` (students).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Architecture

```
src/
  domain/          Entities and pure rules (membership status)
  application/     CoachRepository port
  infrastructure/  Mock in-memory adapter (demo data)
  lib/             Repository wiring and demo session
  config/brand.ts  Trainer name, logo initials, WhatsApp number
  components/      UI pieces
  app/             Routes (Next.js App Router)
```

The UI only talks to `CoachRepository`. Replacing the mock with a real backend (e.g. Supabase) means writing a new adapter and changing `src/lib/repository.ts`.

## Prototype limits

- Data is hard-coded and resets on reload; nothing is persisted.
- The session lives in `localStorage` and passwords are plain demo values. This is **not** real authentication; a real backend must replace it before storing real student data.
- The WhatsApp number in `src/config/brand.ts` is a placeholder.
