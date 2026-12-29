-- Health record: the student answers a readiness questionnaire (PAR-Q style) and uploads
-- a medical certificate. Sensitive data: only the student and their coach can read it.
-- The platform admin cannot.

create table public.health_records (
  student_id uuid primary key references public.students (id) on delete cascade,
  -- Keys match PARQ_QUESTIONS in src/domain/health.ts; value true = "yes".
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and length(answers::text) <= 1000),
  conditions text not null default '' check (length(conditions) <= 1000),
  medication text not null default '' check (length(medication) <= 1000),
  emergency_name text not null default '' check (length(emergency_name) <= 80),
  emergency_phone text not null default '' check (length(emergency_phone) <= 30),
  -- The student agrees that their trainer sees this data.
  consented_at timestamptz not null,
  updated_at timestamptz not null default now()
);

-- Separate from the questionnaire so replacing the file never touches the answers.
create table public.medical_certificates (
  student_id uuid primary key references public.students (id) on delete cascade,
  file_path text not null,
  issued_on date not null,
  uploaded_at timestamptz not null default now(),
  -- The coach opens this path with their own rights, so it must stay in the student's folder.
  check (file_path like student_id::text || '/%' and length(file_path) <= 200)
);

alter table public.health_records enable row level security;
alter table public.medical_certificates enable row level security;
revoke all on public.health_records, public.medical_certificates from anon, authenticated;
grant select, insert, update on public.health_records, public.medical_certificates to authenticated;

create policy "health_records: read" on public.health_records
  for select to authenticated using (private.can_read_student(student_id));
create policy "health_records: student inserts own" on public.health_records
  for insert to authenticated with check (student_id = private.my_student_id());
create policy "health_records: student updates own" on public.health_records
  for update to authenticated
  using (student_id = private.my_student_id()) with check (student_id = private.my_student_id());

create policy "medical_certificates: read" on public.medical_certificates
  for select to authenticated using (private.can_read_student(student_id));
create policy "medical_certificates: student inserts own" on public.medical_certificates
  for insert to authenticated with check (student_id = private.my_student_id());
create policy "medical_certificates: student updates own" on public.medical_certificates
  for update to authenticated
  using (student_id = private.my_student_id()) with check (student_id = private.my_student_id());

-- Private bucket: files are only served through short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('medical', 'medical', false, 5242880, array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "medical: student inserts own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'medical' and (storage.foldername(name))[1] = private.my_student_id()::text);
create policy "medical: student and coach read" on storage.objects
  for select to authenticated
  using (bucket_id = 'medical' and exists (
    select 1 from public.students s
    where s.id::text = (storage.foldername(name))[1]
      and (s.profile_id = (select auth.uid()) or s.coach_id = (select auth.uid()))
  ));
-- Lets the student's app remove the previous file after replacing it.
create policy "medical: student deletes own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'medical' and (storage.foldername(name))[1] = private.my_student_id()::text);
