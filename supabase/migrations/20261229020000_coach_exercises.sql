-- Exercises a trainer adds to their own bank. The built-in ones live in src/domain/exerciseBank.ts.
create table public.coach_exercises (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (length(name) between 2 and 80 and name = btrim(name)),
  -- Keep in sync with MUSCLE_GROUPS in src/domain/exerciseBank.ts.
  muscle_group text not null check (muscle_group in ('legs', 'glutes', 'chest', 'back', 'shoulders', 'arms', 'core', 'cardio', 'mobility')),
  created_at timestamptz not null default now()
);
create unique index coach_exercises_unique_name on public.coach_exercises (coach_id, lower(name));

alter table public.coach_exercises enable row level security;
revoke all on public.coach_exercises from anon, authenticated;
grant select, insert, delete on public.coach_exercises to authenticated;

create policy "coach_exercises: coach reads own" on public.coach_exercises
  for select to authenticated using (coach_id = (select auth.uid()));
create policy "coach_exercises: coach inserts own" on public.coach_exercises
  for insert to authenticated
  with check (coach_id = (select auth.uid()) and private.is_coach() and private.coach_subscription_ok());
create policy "coach_exercises: coach deletes own" on public.coach_exercises
  for delete to authenticated
  using (coach_id = (select auth.uid()) and private.coach_subscription_ok());
