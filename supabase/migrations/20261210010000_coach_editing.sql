-- Coach editing: atomic routine save, and students updating their own progress entries.

create or replace function public.save_routine(p_student_id uuid, p_title text, p_days jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_routine uuid;
  v_day uuid;
  d jsonb;
  e jsonb;
  di int := 0;
  ei int;
begin
  if not private.is_coach_of_student(p_student_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if coalesce(trim(p_title), '') = '' then
    raise exception 'routine title is required' using errcode = '22023';
  end if;

  insert into public.routines (student_id, title)
  values (p_student_id, trim(p_title))
  on conflict (student_id) do update set title = excluded.title
  returning id into v_routine;

  delete from public.routine_days where routine_id = v_routine;

  for d in select * from jsonb_array_elements(coalesce(p_days, '[]'::jsonb)) loop
    di := di + 1;
    insert into public.routine_days (routine_id, position, label, focus)
    values (v_routine, di, coalesce(nullif(trim(d->>'label'), ''), 'Día ' || di), coalesce(trim(d->>'focus'), ''))
    returning id into v_day;

    ei := 0;
    for e in select * from jsonb_array_elements(coalesce(d->'exercises', '[]'::jsonb)) loop
      continue when coalesce(trim(e->>'name'), '') = '';
      ei := ei + 1;
      insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes)
      values (
        v_day, ei, trim(e->>'name'),
        greatest(coalesce((e->>'sets')::int, 1), 1),
        coalesce(nullif(trim(e->>'reps'), ''), '-'),
        nullif(e->>'weightKg', '')::numeric,
        nullif(trim(e->>'notes'), '')
      );
    end loop;
  end loop;

  return v_routine;
end;
$$;

revoke execute on function public.save_routine(uuid, text, jsonb) from public, anon;
grant execute on function public.save_routine(uuid, text, jsonb) to authenticated;

create policy "progress: student updates own" on public.progress_entries
  for update to authenticated
  using (student_id = private.my_student_id())
  with check (student_id = private.my_student_id());
