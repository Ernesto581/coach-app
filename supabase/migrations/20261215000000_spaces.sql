-- Multi-trainer SaaS: each coach owns a branded space and a subscription.

create table public.spaces (
  coach_id uuid primary key references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  display_name text not null check (length(display_name) between 2 and 60),
  trainer_name text not null default '' check (length(trainer_name) <= 80),
  tagline text not null default '' check (length(tagline) <= 160),
  whatsapp text not null default '' check (whatsapp ~ '^[0-9]{0,15}$'),
  accent_color text not null default '#f8dd1b' check (accent_color ~ '^#[0-9a-f]{6}$'),
  logo_url text check (logo_url is null or length(logo_url) <= 500),
  created_at timestamptz not null default now()
);

-- Billing state is kept apart so coaches can read it but never change it.
create table public.subscriptions (
  coach_id uuid primary key references public.profiles (id) on delete cascade,
  status text not null default 'trialing' check (status in ('trialing', 'active', 'past_due', 'canceled')),
  trial_ends_at timestamptz not null default now() + interval '14 days',
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.spaces enable row level security;
alter table public.subscriptions enable row level security;

create or replace function private.is_coach()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach')
$$;

-- Spaces are public (they back the public pages); only the owning coach edits theirs.
create policy "spaces: public read" on public.spaces
  for select to anon, authenticated using (true);
create policy "spaces: coach updates own" on public.spaces
  for update to authenticated
  using (coach_id = (select auth.uid()) and private.is_coach())
  with check (coach_id = (select auth.uid()) and private.is_coach());

create policy "subscriptions: coach reads own" on public.subscriptions
  for select to authenticated using (coach_id = (select auth.uid()));

-- Plans: only coaches may own plans (students could create rows under their own id).
drop policy "plans: coach manages own" on public.plans;
create policy "plans: coach manages own" on public.plans
  for all to authenticated
  using (coach_id = (select auth.uid()) and private.is_coach())
  with check (coach_id = (select auth.uid()) and private.is_coach());

-- First customer.
insert into public.spaces (coach_id, slug, display_name, trainer_name, tagline, accent_color, logo_url)
select p.id, 'santix', 'Santix', 'Lawrie Santiago', 'Entrenamiento personalizado, presencial y online', '#f8dd1b', '/brand/santix-logo.png'
from public.profiles p join auth.users u on u.id = p.id
where p.role = 'coach' and u.email = 'santiago@demo.test'
on conflict do nothing;

insert into public.subscriptions (coach_id, status, trial_ends_at)
select coach_id, 'active', now() from public.spaces where slug = 'santix'
on conflict do nothing;
