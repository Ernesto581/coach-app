-- Workout logging, coach settings and routine lock when the membership is overdue.

-- Coach-level settings. One row per coach, created on first save.
create table public.coach_settings (
  coach_id uuid primary key references public.profiles (id) on delete cascade,
  block_routine_when_overdue boolean not null default false,
  updated_at timestamptz not null default now()
);

-- One row per session a student completes. Exercises are a snapshot because
-- routines are rewritten as a whole when the coach edits them.
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  performed_on date not null,
  day_label text not null,
  exercises jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  unique (student_id, performed_on, day_label)
);
create index on public.workout_logs (student_id, performed_on desc);

alter table public.coach_settings enable row level security;
alter table public.workout_logs enable row level security;

-- Local date of the business. The client is in Argentina.
create or replace function private.business_today()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Argentina/Buenos_Aires')::date
$$;

create or replace function private.routine_locked(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(cs.block_routine_when_overdue, false)
     and s.membership_due_date is not null
     and s.membership_due_date < private.business_today()
  from public.students s
  left join public.coach_settings cs on cs.coach_id = s.coach_id
  where s.id = p_student_id
$$;

create or replace function private.can_read_routine(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_coach_of_student(p_student_id)
      or (p_student_id = private.my_student_id() and not coalesce(private.routine_locked(p_student_id), false))
$$;

revoke all on function private.business_today() from public;
revoke all on function private.routine_locked(uuid) from public;
revoke all on function private.can_read_routine(uuid) from public;
grant execute on function private.business_today() to authenticated;
grant execute on function private.routine_locked(uuid) to authenticated;
grant execute on function private.can_read_routine(uuid) to authenticated;

-- Lets the student UI explain why the routine is hidden.
create or replace function public.my_routine_locked()
returns boolean language sql stable security invoker set search_path = '' as $$
  select coalesce(private.routine_locked(private.my_student_id()), false)
$$;
revoke execute on function public.my_routine_locked() from public, anon;
grant execute on function public.my_routine_locked() to authenticated;

-- Routine reads now respect the lock for students (coach always reads).
drop policy "routines: read" on public.routines;
create policy "routines: read" on public.routines
  for select to authenticated using (private.can_read_routine(student_id));

drop policy "routine_days: read" on public.routine_days;
create policy "routine_days: read" on public.routine_days
  for select to authenticated using (
    exists (select 1 from public.routines r where r.id = routine_id and private.can_read_routine(r.student_id))
  );

drop policy "exercises: read" on public.exercises;
create policy "exercises: read" on public.exercises
  for select to authenticated using (
    exists (
      select 1 from public.routine_days d join public.routines r on r.id = d.routine_id
      where d.id = routine_day_id and private.can_read_routine(r.student_id)
    )
  );

-- coach_settings: the coach manages their row.
create policy "coach_settings: coach manages own" on public.coach_settings
  for all to authenticated
  using (coach_id = (select auth.uid()))
  with check (coach_id = (select auth.uid()));

-- workout_logs: students log and correct their own sessions while the routine
-- is unlocked; the coach reads (and can fix) their students' logs.
create policy "workout_logs: read" on public.workout_logs
  for select to authenticated using (private.can_read_student(student_id));
create policy "workout_logs: student inserts own" on public.workout_logs
  for insert to authenticated
  with check (student_id = private.my_student_id() and not private.routine_locked(student_id));
create policy "workout_logs: student updates own" on public.workout_logs
  for update to authenticated
  using (student_id = private.my_student_id())
  with check (student_id = private.my_student_id() and not private.routine_locked(student_id));
create policy "workout_logs: student deletes own" on public.workout_logs
  for delete to authenticated using (student_id = private.my_student_id());
create policy "workout_logs: coach manages" on public.workout_logs
  for all to authenticated
  using (private.is_coach_of_student(student_id))
  with check (private.is_coach_of_student(student_id));
