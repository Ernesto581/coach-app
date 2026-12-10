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
