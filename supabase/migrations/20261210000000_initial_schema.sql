-- Initial schema for the coach app.
-- Every table has RLS enabled; access is granted only through the policies below.

create schema if not exists private;

-- Profiles: one per auth user. Roles are assigned by an admin (SQL), never by the client.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('coach', 'student')),
  full_name text not null,
  created_at timestamptz not null default now()
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  monthly_price numeric(12, 2),
  price_label text,
  features text[] not null default '{}',
  highlighted boolean not null default false,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  coach_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid references public.plans (id) on delete set null,
  goal text not null default '',
  membership_due_date date,
  created_at timestamptz not null default now()
);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.students (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create table public.routine_days (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines (id) on delete cascade,
  position int not null,
  label text not null,
  focus text not null default '',
  unique (routine_id, position)
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  routine_day_id uuid not null references public.routine_days (id) on delete cascade,
  position int not null,
  name text not null,
  sets int not null check (sets > 0),
  reps text not null,
  weight_kg numeric(6, 2),
  notes text,
  unique (routine_day_id, position)
);

create table public.progress_entries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  recorded_on date not null default current_date,
  weight_kg numeric(5, 2) not null check (weight_kg > 0),
  waist_cm numeric(5, 2) check (waist_cm > 0),
  created_at timestamptz not null default now(),
  unique (student_id, recorded_on)
);

create index on public.plans (coach_id);
create index on public.students (coach_id);
create index on public.students (plan_id);
create index on public.routine_days (routine_id);
create index on public.exercises (routine_day_id);
create index on public.progress_entries (student_id, recorded_on);

-- Helpers live in a non-exposed schema. SECURITY DEFINER avoids RLS recursion.
create or replace function private.my_student_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select s.id from public.students s where s.profile_id = (select auth.uid())
$$;

create or replace function private.is_coach_of_student(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id and s.coach_id = (select auth.uid())
  )
$$;

create or replace function private.can_read_student(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_student_id = private.my_student_id() or private.is_coach_of_student(p_student_id)
$$;

revoke all on function private.my_student_id() from public;
revoke all on function private.is_coach_of_student(uuid) from public;
revoke all on function private.can_read_student(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.my_student_id() to authenticated;
grant execute on function private.is_coach_of_student(uuid) to authenticated;
grant execute on function private.can_read_student(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.students enable row level security;
alter table public.routines enable row level security;
alter table public.routine_days enable row level security;
alter table public.exercises enable row level security;
alter table public.progress_entries enable row level security;

-- profiles: read own, coach reads their students' profiles. No client writes.
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: coach reads students" on public.profiles
  for select to authenticated using (
    exists (select 1 from public.students s where s.profile_id = profiles.id and s.coach_id = (select auth.uid()))
  );

-- plans: public price list; the owning coach manages them.
create policy "plans: public read active" on public.plans
  for select to anon, authenticated using (active);
create policy "plans: coach manages own" on public.plans
  for all to authenticated
  using (coach_id = (select auth.uid()))
  with check (coach_id = (select auth.uid()));

-- students
create policy "students: read own" on public.students
  for select to authenticated using (profile_id = (select auth.uid()));
create policy "students: coach manages own" on public.students
  for all to authenticated
  using (coach_id = (select auth.uid()))
  with check (coach_id = (select auth.uid()));

-- routines and children: student reads, coach manages.
create policy "routines: read" on public.routines
  for select to authenticated using (private.can_read_student(student_id));
create policy "routines: coach manages" on public.routines
  for all to authenticated
  using (private.is_coach_of_student(student_id))
  with check (private.is_coach_of_student(student_id));

create policy "routine_days: read" on public.routine_days
  for select to authenticated using (
    exists (select 1 from public.routines r where r.id = routine_id and private.can_read_student(r.student_id))
  );
create policy "routine_days: coach manages" on public.routine_days
  for all to authenticated
  using (exists (select 1 from public.routines r where r.id = routine_id and private.is_coach_of_student(r.student_id)))
  with check (exists (select 1 from public.routines r where r.id = routine_id and private.is_coach_of_student(r.student_id)));

create policy "exercises: read" on public.exercises
  for select to authenticated using (
    exists (
      select 1 from public.routine_days d join public.routines r on r.id = d.routine_id
      where d.id = routine_day_id and private.can_read_student(r.student_id)
    )
  );
create policy "exercises: coach manages" on public.exercises
  for all to authenticated
  using (exists (
    select 1 from public.routine_days d join public.routines r on r.id = d.routine_id
    where d.id = routine_day_id and private.is_coach_of_student(r.student_id)
  ))
  with check (exists (
    select 1 from public.routine_days d join public.routines r on r.id = d.routine_id
    where d.id = routine_day_id and private.is_coach_of_student(r.student_id)
  ));

-- progress: students read and log their own entries; coach manages.
create policy "progress: read" on public.progress_entries
  for select to authenticated using (private.can_read_student(student_id));
create policy "progress: student logs own" on public.progress_entries
  for insert to authenticated with check (student_id = private.my_student_id());
create policy "progress: coach manages" on public.progress_entries
  for all to authenticated
  using (private.is_coach_of_student(student_id))
  with check (private.is_coach_of_student(student_id));
