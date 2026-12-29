-- Trainers pay by active students. Archived students keep their data, do not count
-- towards the limit and cannot use the app until they are restored.

-- null = unlimited. Keep in sync with STUDENT_LIMITS in src/domain/studentLimit.ts.
alter table public.subscriptions
  add column student_limit int default 25 check (student_limit in (10, 25, 50));
-- The first customer predates the tiers: no limit.
update public.subscriptions s set student_limit = null
  from public.spaces sp where sp.coach_id = s.coach_id and sp.slug = 'santix';

alter table public.students add column archived_at timestamptz;
create index students_active_by_coach on public.students (coach_id) where archived_at is null;

-- Students are only created by the create-student function (service role), and coaches
-- edit only these columns.
drop policy "students: coach inserts own" on public.students;
revoke insert, update on public.students from anon, authenticated;
grant update (goal, plan_id, membership_due_date, archived_at) on public.students to authenticated;

-- Applies to every writer, service role included. Existing students are never touched:
-- only adding or restoring one is refused. 10% margin, as in maxStudents().
create or replace function private.enforce_student_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_limit int;
  v_active int;
begin
  if new.archived_at is not null then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.archived_at is null and old.coach_id = new.coach_id then
    return new;
  end if;
  -- Locking the row serializes simultaneous additions by the same coach.
  select s.student_limit into v_limit from public.subscriptions s where s.coach_id = new.coach_id for update;
  if v_limit is null then
    return new;
  end if;
  select count(*) into v_active from public.students st where st.coach_id = new.coach_id and st.archived_at is null;
  if v_active >= ceil(v_limit * 1.1) then
    raise exception 'student_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_student_limit() from public;
create trigger students_enforce_limit
  before insert or update of archived_at, coach_id on public.students
  for each row execute function private.enforce_student_limit();

create or replace function private.is_archived(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.students s where s.id = p_student_id and s.archived_at is not null)
$$;
revoke all on function private.is_archived(uuid) from public;
grant execute on function private.is_archived(uuid) to authenticated;

create or replace function private.can_read_routine(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_coach_of_student(p_student_id)
      or (p_student_id = private.my_student_id()
          and not coalesce(private.routine_locked(p_student_id), false)
          and not private.is_archived(p_student_id))
$$;

create policy "progress_entries: not archived (insert)" on public.progress_entries as restrictive
  for insert to authenticated with check (not private.is_archived(student_id));
create policy "progress_entries: not archived (update)" on public.progress_entries as restrictive
  for update to authenticated using (not private.is_archived(student_id)) with check (not private.is_archived(student_id));
create policy "workout_logs: not archived (insert)" on public.workout_logs as restrictive
  for insert to authenticated with check (not private.is_archived(student_id));
create policy "workout_logs: not archived (update)" on public.workout_logs as restrictive
  for update to authenticated using (not private.is_archived(student_id)) with check (not private.is_archived(student_id));

-- Admin: the overview counts active students and shows the limit; the admin sets it.
drop function public.admin_overview();
create function public.admin_overview()
returns table (
  coach_id uuid,
  slug text,
  display_name text,
  coach_name text,
  email text,
  created_at timestamptz,
  students bigint,
  students_active_14d bigint,
  last_workout date,
  status text,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  student_limit int
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select s.coach_id, s.slug, s.display_name, p.full_name, u.email::text, s.created_at,
    (select count(*) from public.students st where st.coach_id = s.coach_id and st.archived_at is null),
    (select count(distinct w.student_id) from public.workout_logs w
       join public.students st on st.id = w.student_id
      where st.coach_id = s.coach_id and st.archived_at is null and w.performed_on >= private.business_today() - 13),
    (select max(w.performed_on) from public.workout_logs w
       join public.students st on st.id = w.student_id where st.coach_id = s.coach_id),
    sub.status, sub.trial_ends_at, sub.current_period_end, sub.student_limit
  from public.spaces s
  join public.profiles p on p.id = s.coach_id
  join auth.users u on u.id = s.coach_id
  left join public.subscriptions sub on sub.coach_id = s.coach_id
  order by s.created_at desc;
end;
$$;

create function public.admin_set_student_limit(p_coach_id uuid, p_limit int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.subscriptions set student_limit = p_limit, updated_at = now() where coach_id = p_coach_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_set_student_limit(uuid, int) from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_set_student_limit(uuid, int) to authenticated;
