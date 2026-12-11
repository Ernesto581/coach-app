# Coach app — initial prototype

Objective: clickable prototype of a personal-trainer app to show the client. Branch: `feat/initial-prototype`. Delivery: single local branch. Test runner: none yet (prototype on mock data; lint + build as checks).

## Specs

- S1. Each student has a profile: "cada alumno tenga su usuario, su contraseña, que pueda ingresar".
- S2. Students see their routine: "que puedan ver la rutina".
- S3. Progress chart: "una especie de gráfico que muestre si va avanzando o no va avanzando".
- S4. Web access without installing anything: "que la persona ingrese al sitio web sin descargar ninguna aplicación ni nada al celular".
- S5. Trainer branding: "si se puede poner mi logo y demás".
- S6. Membership due date visible: "te dice cuándo se le vence la cuota".
- S7. Public tab with services and prices: "una pestaña donde las personas puedan ver mis servicios y valores".
- S8. Architecture ready to swap mock data for a real backend (Supabase) and, later, multiple gyms (SaaS). Assumption: prototype only, no real auth or persistence.

## Tasks

- T1 (S8) Domain types, repository port, mock adapter — inline — done
- T2 (S5, S7, S4) Public landing with plans and WhatsApp CTA — inline — done
- T3 (S1) Demo login with student and coach roles — inline — done
- T4 (S2, S3, S6) Student dashboard: routine, progress chart, membership — inline — done
- T5 (S6, S2, S3) Coach dashboard: students list, membership status, student detail — inline — done

## Log

- L1 (2026-12-09) User request: "vamos a crearla crea un repo nuevo para esto y hagamos una idea inicial".
- L2 Decision: Next.js + TypeScript + Tailwind, mock in-memory data behind a repository port so Supabase can replace it later.
- L3 (2026-12-09) User request: "crea un repo nuevo para el, y crea su proyecto en supabase y todo". Created private GitHub repo Ernesto581/coach-app; paused Supabase project "mogote" (user chose "Pausar mogote") to free a slot; created Supabase project coach-app (sa-east-1).
- L4 Schema + RLS migration applied, demo data seeded, app wired to Supabase auth and data (mock adapter kept as offline fallback). RLS probes (rolled back): anon reads 0 students/progress and 4 plans; a student reads only her own rows, cannot insert another student's progress (42501), cannot update her membership or self-promote to coach (0 rows); coach reads all 3 students. Browser: coach login loads students from Supabase. Security advisor: only "leaked password protection disabled" (dashboard setting).
- L5 (2026-12-09) User: "Sí, sigamos" (coach manages students, routines, plans). Added `save_routine` RPC + student progress update policy (migration 20261210010000), `create-student` Edge Function, coach screens (new student, settings with +1 month renewal, routine editor, plans editor) and student weight logging. User: "haz el repo publico porque sino vercel no lo actualiza" — history scanned for secrets (none), repo made public. User: "haz los pull request y aceptalos tmb". Vercel log flagged CVE-2025-66478: upgraded next 15.5.7, react 19.1.2.
- L6 Checks over HTTP: create-student 401 without token, 403 for a student, 400 weak password, 201 for coach, 409 duplicate; new student logs in and reads only her row; student calling save_routine on another student gets 42501. Test account deleted afterwards. Lint, typecheck and build pass. Browser walkthrough of the new screens not completed (pane closed).
- L7 (2026-12-11) Reviewed fitlog read-only for ideas (user signed in themselves). User chose "Sí, las 3": workout logging, adherence, pause routine when membership overdue. Migrations 20261211000000 (workout_logs, coach_settings, routine lock in RLS, my_routine_locked RPC) and 20261211010000 (coach_settings restricted to coaches: probe found a student could create her own row). Vitest added with adherence and membership tests (10 passing). RLS probes: overdue student with lock on sees 0 routines/exercises but keeps progress, cannot log workouts; non-overdue student logs own, not others'; coach sees locked student's routine. Browser walkthrough not possible (pane hidden); app queries checked over HTTP.
