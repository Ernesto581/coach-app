# SaaS for independent trainers

Objective: turn the Santix app into a product any independent personal trainer can sign up for, brand and pay for. Santix becomes the first customer.
Branch: one `feat/*` branch per unit, each merged through its own PR (user rule). Strategy: ask-on-risk. Test runner: Vitest (`npm test`) plus SQL RLS probes.

## Specs

- S1 Sell it as a product, not only for Santiago. User's words: "vamos a pensar en una variante a esto, pero q se pueda vender, no q sea solo de santiago, queremos q sea algo q se peuda distribuir y usar por cualquiera q quiera comprarlo, venderlo como un producto"
- S2 Model: one shared app (SaaS) for independent personal trainers, not gyms with several coaches. User picked "como la primera" for both choices.
- S3 Each trainer has their own space: slug, name, trainer name, tagline, WhatsApp, accent color and logo. Their public page lists only their own plans.
- S4 Trainers sign up themselves and get a free trial. Assumption: 14 days.
- S5 Subscription billing. Assumption: Mercado Pago. Blocked until the user provides an account and credentials.
- S6 Security: one trainer, or a student, can never read or change another trainer's data, plans or subscription state.
- S7 Price by active students (10, 25, 50, more than 50) with a 10% margin; everything included in every tier. Reaching the cap only blocks adding students. Prices on the landing page, tier set from `/admin`, usage shown to the trainer, students can be archived.
- S8 Health record: PAR-Q style questionnaire and medical certificate, visible only to the student and their coach.
- S9 Exercise bank: built-in list plus the trainer's own exercises.

## Tasks

- T1 [S3,S6] spaces + subscriptions tables, plans restricted to coaches, Santix seeded as first space. Route: inline. Status: done (RLS probes: anon reads spaces not subscriptions; student cannot insert plans or spaces, update spaces, or read subscriptions; coach updates own space and inserts own plans but cannot change own subscription).
- T2 [S3] product landing at `/`, coach page at `/[slug]`, brand loaded per space (logo, color). Route: inline. Status: done (browser: /, /santix, /login?space=santix render; unknown slug 404; 16 unit tests).
- T3 [S4] coach self-signup with trial. Route: inline. Status: done in code; live signup needs dashboard steps (enable signups, custom SMTP). Risk: item 2 (auth: new users become coaches via a trigger).
- T4 [S3] coach edits brand and uploads logo (Supabase Storage). Route: inline. Status: done. Risk: item 2 (storage write policy).
- T5 [S4,S5] trial expiry gating and Mercado Pago subscription. Status: blocked (credentials).
- T6 platform admin view. Route: inline. Status: done. Risk: item 2 (new admin role and privileged functions).
- T7 [S7] tiers, cap, archiving, landing prices. Route: inline. Status: done (PR 14). Risk: item 2 (grants and policies on students). Prices still unset.
- T8 [S8] health record. Route: inline. Status: done (PR 15). Risk: item 2 (sensitive data). Real file upload not exercised.
- T9 [S9] exercise bank. Route: inline. Status: done (PR 16).

## Log

- L1 (2026-12-15) User: "vamos a pensar en una variante a esto, pero q se pueda vender, no q sea solo de santiago, queremos q sea algo q se peuda distribuir y usar por cualquiera q quiera comprarlo, venderlo como un producto". Then: "como la primera vamos alla".
- L2 Exploration: schema is already per-coach (plans.coach_id, students.coach_id). Gap found: the "plans: coach manages own" policy lets any authenticated user, students included, insert plans under their own id, and the landing page lists all active plans. Fixed in T1.
- L3 (2026-12-15) T2: product name is a placeholder ("Entreno", in `src/config/product.ts`) until the user picks the final name. Old Santix landing moved to `/[slug]`. Coach pages now read only their own plans (`listMyPlans`); public page reads one trainer's active plans (`listPublicPlans`).
- L4 (2026-12-15) T3: signup uses Supabase `auth.signUp` with `signup: "coach"` metadata. The trigger `private.handle_coach_signup` creates the profile, space and trial subscription in the same transaction; users without the flag (students created by create-student) are skipped. Probes, rolled back: valid signup → coach + space + 14-day trial; plain user → no profile; duplicate, reserved and invalid slugs and short names rejected; anon `slug_available` works; new coach sees 0 students/logs and cannot edit another space. Browser: slug auto-fills, shows available or taken. Not submitted (would create a real account). Pending user: enable signups and email confirmation, and configure custom SMTP (built-in mail only reaches project team addresses).
- L5 (2026-12-16) T4: `/coach/brand` edits name, trainer name, tagline, WhatsApp (digits only) and accent color with a live preview; logo upload to public bucket `logos` (PNG/JPG/WebP, 2 MB, no SVG). Storage probes (rolled back): coach writes only in own folder, students cannot upload. Browser (mock mode, port 3001): remove logo, violet accent, WhatsApp normalization, header refresh. Not exercised: a real file upload through the browser (tools cannot pick a file); storage RLS covered by SQL probes. Known gap: `spaces.logo_url` accepts any URL a coach sets through the API.
- L6 (2026-12-16) T6: `profiles.role` gains `admin`. `/admin` uses SECURITY DEFINER RPCs (`admin_overview`, `admin_extend_trial`, `admin_record_payment`, `admin_cancel_subscription`) that check `private.is_platform_admin()`. Probes (rolled back): admin lists trainers with student and activity counts; payment → active +31 days; cancel then +7 trial → trialing 7 days; invalid days and unknown coach rejected; coach, student and anon get 42501; admin reads no table rows directly. Browser (mock): admin login → /admin, stats, record payment. Subscription state rules unit-tested (27 tests). User step: create their admin account (README).
- L7 (2026-12-17) User: "Sí, el bloqueo". Lockout for lapsed subscriptions (part of S4/T5 that needs no payment provider). Decision (default, easy to change): the coach panel becomes read-only; students keep their routine and keep logging; the public page stays up. Restrictive RLS policies on every coach-written table and the logos bucket require `private.coach_subscription_ok()`; `create-student` (service role) checks the same rule and returns 402 `read_only`. Adapter maps 42501 and zero-row updates to `read_only` so the UI never shows a false "saved". Probes (rolled back): live coach writes; lapsed coach reads everything but every write is refused (updates 0 rows, inserts and save_routine 42501); students of a lapsed coach still read and log. Browser (mock): admin cancels → coach sees red notice → saving brand shows the read-only message. Not exercised: create-student with a lapsed coach token (only the unauthenticated 401 path was smoke-tested). `product.salesWhatsapp` empty until the user sets it.
- L8 (2026-12-29) User sent fitlog.cl pricing screenshots ("mira tenemos estos ejemplos, estas fotos q me pasaron para ver mas menos el funcionamiento"). Proposal: four tiers by active students, then health record and exercise bank; classes, ranking, teams and venues left out. User: "haz todo eso agregale todo".
- L9 (2026-12-29) Found migration `unificar_politicas_rls` applied to the live project on 2026-12-27 but missing from the repo; reviewed (same rules, one policy per action) and added. Rolled-back SQL probes for T7-T9 all passed: cap at 11 for the 10 tier, restore refused when full, coach cannot raise their own limit or insert students, archived student sees no routine and cannot log, health data hidden from other students, other coaches, admin and anon, exercises isolated per coach and read-only when lapsed. No independent verifier was run.
