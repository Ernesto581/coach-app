-- Only coaches may own a coach_settings row (a student could create one for herself).
create or replace function private.is_coach()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach')
$$;
revoke all on function private.is_coach() from public;
grant execute on function private.is_coach() to authenticated;

drop policy "coach_settings: coach manages own" on public.coach_settings;
create policy "coach_settings: coach manages own" on public.coach_settings
  for all to authenticated
  using (coach_id = (select auth.uid()) and private.is_coach())
  with check (coach_id = (select auth.uid()) and private.is_coach());
