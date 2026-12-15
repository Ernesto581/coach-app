-- Platform admin: the product owner sees every trainer and manages subscriptions by hand
-- until online billing exists. Admins read nothing through table policies; they only use
-- the functions below, each of which checks the role first.

alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('coach', 'student', 'admin'));

create or replace function private.is_platform_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
$$;
revoke all on function private.is_platform_admin() from public;
grant execute on function private.is_platform_admin() to authenticated;

create or replace function public.admin_overview()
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
  current_period_end timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select s.coach_id, s.slug, s.display_name, p.full_name, u.email::text, s.created_at,
    (select count(*) from public.students st where st.coach_id = s.coach_id),
    (select count(distinct w.student_id) from public.workout_logs w
       join public.students st on st.id = w.student_id
      where st.coach_id = s.coach_id and w.performed_on >= (now() at time zone 'America/Argentina/Buenos_Aires')::date - 13),
    (select max(w.performed_on) from public.workout_logs w
       join public.students st on st.id = w.student_id where st.coach_id = s.coach_id),
    sub.status, sub.trial_ends_at, sub.current_period_end
  from public.spaces s
  join public.profiles p on p.id = s.coach_id
  join auth.users u on u.id = s.coach_id
  left join public.subscriptions sub on sub.coach_id = s.coach_id
  order by s.created_at desc;
end;
$$;

create or replace function public.admin_extend_trial(p_coach_id uuid, p_days int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_days not between 1 and 90 then
    raise exception 'invalid_days' using errcode = '22023';
  end if;
  update public.subscriptions
     set status = 'trialing',
         trial_ends_at = greatest(trial_ends_at, now()) + make_interval(days => p_days),
         updated_at = now()
   where coach_id = p_coach_id and status in ('trialing', 'canceled', 'past_due');
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- Records a manual payment (transfer, cash) for whole months.
create or replace function public.admin_record_payment(p_coach_id uuid, p_months int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_months not between 1 and 24 then
    raise exception 'invalid_months' using errcode = '22023';
  end if;
  update public.subscriptions
     set status = 'active',
         current_period_end = greatest(coalesce(current_period_end, now()), now()) + make_interval(months => p_months),
         updated_at = now()
   where coach_id = p_coach_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_cancel_subscription(p_coach_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.subscriptions set status = 'canceled', updated_at = now() where coach_id = p_coach_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_extend_trial(uuid, int) from public, anon;
revoke all on function public.admin_record_payment(uuid, int) from public, anon;
revoke all on function public.admin_cancel_subscription(uuid) from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_extend_trial(uuid, int) to authenticated;
grant execute on function public.admin_record_payment(uuid, int) to authenticated;
grant execute on function public.admin_cancel_subscription(uuid) to authenticated;
