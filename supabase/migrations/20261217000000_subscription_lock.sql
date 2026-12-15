-- When a trainer's trial or paid period lapses, their panel becomes read-only.
-- Restrictive policies are ANDed with the existing ones, so this only removes rights:
-- coach writes need a live subscription; students and reads are untouched.

-- Same rule as subscriptionState() in src/domain/subscription.ts.
create or replace function private.coach_subscription_ok()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions s
    where s.coach_id = (select auth.uid())
      and (
        (s.status = 'trialing' and s.trial_ends_at > now())
        or (s.status = 'active' and (s.current_period_end is null or s.current_period_end > now()))
      )
  )
$$;
revoke all on function private.coach_subscription_ok() from public;
grant execute on function private.coach_subscription_ok() to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'plans', 'students', 'routines', 'routine_days', 'exercises',
    'progress_entries', 'workout_logs', 'coach_settings', 'spaces'
  ] loop
    execute format(
      'create policy "%1$s: coach needs live subscription (insert)" on public.%1$I as restrictive for insert to authenticated
         with check (not private.is_coach() or private.coach_subscription_ok())', t);
    execute format(
      'create policy "%1$s: coach needs live subscription (update)" on public.%1$I as restrictive for update to authenticated
         using (not private.is_coach() or private.coach_subscription_ok())
         with check (not private.is_coach() or private.coach_subscription_ok())', t);
    execute format(
      'create policy "%1$s: coach needs live subscription (delete)" on public.%1$I as restrictive for delete to authenticated
         using (not private.is_coach() or private.coach_subscription_ok())', t);
  end loop;
end $$;

create policy "logos: coach needs live subscription" on storage.objects as restrictive
  for insert to authenticated
  with check (bucket_id <> 'logos' or private.coach_subscription_ok());
