-- Self-service signup for trainers: a new auth user flagged as a coach signup
-- gets a coach profile, a space and a trial subscription in the same transaction.

-- Keep in sync with RESERVED_SLUGS in src/domain/space.ts.
alter table public.spaces add constraint spaces_slug_not_reserved check (
  slug <> all (array['admin', 'api', 'app', 'coach', 'help', 'login', 'logout', 'pricing', 'signup', 'student', 'support', 'www'])
);

create or replace function public.slug_available(p_slug text)
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.spaces s where s.slug = lower(trim(p_slug)))
$$;
revoke all on function public.slug_available(text) from public;
grant execute on function public.slug_available(text) to anon, authenticated;

create or replace function private.handle_coach_signup()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_full_name text := trim(coalesce(meta ->> 'full_name', ''));
  v_display_name text := trim(coalesce(meta ->> 'display_name', ''));
  v_slug text := lower(trim(coalesce(meta ->> 'slug', '')));
begin
  -- Only explicit trainer signups. Students are created by their coach (create-student).
  if meta ->> 'signup' is distinct from 'coach' then
    return new;
  end if;
  if length(v_full_name) < 2 or length(v_full_name) > 80 then
    raise exception 'invalid_full_name' using errcode = '22023';
  end if;

  insert into public.profiles (id, role, full_name) values (new.id, 'coach', v_full_name);
  insert into public.spaces (coach_id, slug, display_name, trainer_name)
    values (new.id, v_slug, v_display_name, v_full_name);
  insert into public.subscriptions (coach_id) values (new.id);
  return new;
end;
$$;
revoke all on function private.handle_coach_signup() from public;

create trigger on_auth_user_created_coach_signup
  after insert on auth.users
  for each row execute function private.handle_coach_signup();
