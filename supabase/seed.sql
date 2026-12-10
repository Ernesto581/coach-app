-- Demo data. Run with the password set first, e.g.:
--   select set_config('app.demo_password', '<password>', false);
-- Accounts: santiago@demo.test (coach), lucia@ / martina@ / camila@demo.test (students).

create extension if not exists pgcrypto with schema extensions;

do $$
declare
  pw text := current_setting('app.demo_password');
  u record;
  v_coach uuid;
  v_plan_online uuid;
  v_plan_self uuid;
  v_student uuid;
  v_routine uuid;
  v_day uuid;
  i int;
begin
  for u in
    select * from (values
      ('santiago@demo.test', 'Santiago', 'coach'),
      ('lucia@demo.test', 'Lucía Fernández', 'student'),
      ('martina@demo.test', 'Martina Gómez', 'student'),
      ('camila@demo.test', 'Camila Ruiz', 'student')
    ) as t(email, full_name, role)
  loop
    if not exists (select 1 from auth.users where email = u.email) then
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change,
        email_change_token_current, phone_change, phone_change_token, reauthentication_token
      ) values (
        '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
        u.email, extensions.crypt(pw, extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.full_name), now(), now(),
        '', '', '', '', '', '', '', ''
      );
      insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      select id::text, id, jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), 'email', now(), now(), now()
      from auth.users where email = u.email;
    end if;
    insert into public.profiles (id, role, full_name)
    select id, u.role, u.full_name from auth.users where email = u.email
    on conflict (id) do nothing;
  end loop;

  select id into v_coach from auth.users where email = 'santiago@demo.test';

  if not exists (select 1 from public.plans where coach_id = v_coach) then
    insert into public.plans (coach_id, name, monthly_price, price_label, features, highlighted, sort_order) values
      (v_coach, 'Gratis', 0, null, array['Registrá tus entrenos y tu peso', 'Historial y progreso desde el día uno', 'Rutinas genéricas listas para usar'], false, 1),
      (v_coach, 'Autogestión', 20000, null, array['Todo lo del plan Gratis', 'Plantillas y rutinas extra', 'Herramientas para entrenar de forma autónoma'], false, 2),
      (v_coach, 'Planificación Online', 40000, null, array['Tu entrenador diseña tu plan', 'Guía y ajustes en cada etapa', 'Seguimiento 1 a 1'], true, 3),
      (v_coach, 'Élite', null, 'Consultar', array['Entrenamiento presencial personalizado', 'Grupos reducidos', 'Running: progresión sin lesiones'], false, 4);
  end if;
  select id into v_plan_online from public.plans where coach_id = v_coach and name = 'Planificación Online';
  select id into v_plan_self from public.plans where coach_id = v_coach and name = 'Autogestión';

  -- Lucía: strength routine, losing weight.
  if not exists (select 1 from public.students s join auth.users a on a.id = s.profile_id where a.email = 'lucia@demo.test') then
    insert into public.students (profile_id, coach_id, plan_id, goal, membership_due_date)
    select id, v_coach, v_plan_online, 'Bajar grasa y ganar fuerza', current_date + 18 from auth.users where email = 'lucia@demo.test'
    returning id into v_student;
    insert into public.routines (student_id, title) values (v_student, 'Fuerza e hipertrofia — 3 días') returning id into v_routine;
    insert into public.routine_days (routine_id, position, label, focus) values (v_routine, 1, 'Día 1', 'Tren inferior') returning id into v_day;
    insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes) values
      (v_day, 1, 'Sentadilla', 4, '8-10', 40, null), (v_day, 2, 'Hip thrust', 4, '10-12', 60, null),
      (v_day, 3, 'Estocadas caminando', 3, '12 por pierna', 8, null), (v_day, 4, 'Plancha', 3, '40 s', null, null);
    insert into public.routine_days (routine_id, position, label, focus) values (v_routine, 2, 'Día 2', 'Tren superior') returning id into v_day;
    insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes) values
      (v_day, 1, 'Press de banca con mancuernas', 4, '10', 10, null), (v_day, 2, 'Remo con barra', 4, '10', 30, null),
      (v_day, 3, 'Press militar', 3, '10', 7, null), (v_day, 4, 'Jalón al pecho', 3, '12', 35, null);
    insert into public.routine_days (routine_id, position, label, focus) values (v_routine, 3, 'Día 3', 'Full body + core') returning id into v_day;
    insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes) values
      (v_day, 1, 'Peso muerto rumano', 4, '10', 35, null), (v_day, 2, 'Sentadilla búlgara', 3, '10 por pierna', 6, null),
      (v_day, 3, 'Flexiones', 3, 'Al fallo', null, null), (v_day, 4, 'Dead bug', 3, '12', null, 'Controlar la zona lumbar');
    for i in 0..9 loop
      insert into public.progress_entries (student_id, recorded_on, weight_kg, waist_cm)
      values (v_student, current_date - (9 - i) * 7, 68 - 0.4 * i + (case when i % 3 = 1 then 0.3 else 0 end), 82 - 0.5 * i);
    end loop;
  end if;

  -- Martina: running, membership due soon.
  if not exists (select 1 from public.students s join auth.users a on a.id = s.profile_id where a.email = 'martina@demo.test') then
    insert into public.students (profile_id, coach_id, plan_id, goal, membership_due_date)
    select id, v_coach, v_plan_self, 'Correr 10 km', current_date + 3 from auth.users where email = 'martina@demo.test'
    returning id into v_student;
    insert into public.routines (student_id, title) values (v_student, 'Running — base aeróbica') returning id into v_routine;
    insert into public.routine_days (routine_id, position, label, focus) values (v_routine, 1, 'Día 1', 'Rodaje suave') returning id into v_day;
    insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes) values
      (v_day, 1, 'Trote continuo', 1, '30 min', null, 'Ritmo conversacional');
    insert into public.routine_days (routine_id, position, label, focus) values (v_routine, 2, 'Día 2', 'Fuerza para corredoras') returning id into v_day;
    insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes) values
      (v_day, 1, 'Sentadilla goblet', 3, '12', 12, null), (v_day, 2, 'Elevación de talones', 3, '15', null, null);
    insert into public.routine_days (routine_id, position, label, focus) values (v_routine, 3, 'Día 3', 'Intervalos') returning id into v_day;
    insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes) values
      (v_day, 1, 'Pasadas de 400 m', 6, '1', null, 'Pausa 90 s');
    for i in 0..7 loop
      insert into public.progress_entries (student_id, recorded_on, weight_kg)
      values (v_student, current_date - (7 - i) * 7, 61 - 0.15 * i + (case when i % 3 = 1 then 0.3 else 0 end));
    end loop;
  end if;

  -- Camila: muscle gain, membership overdue.
  if not exists (select 1 from public.students s join auth.users a on a.id = s.profile_id where a.email = 'camila@demo.test') then
    insert into public.students (profile_id, coach_id, plan_id, goal, membership_due_date)
    select id, v_coach, v_plan_online, 'Ganar masa muscular', current_date - 4 from auth.users where email = 'camila@demo.test'
    returning id into v_student;
    insert into public.routines (student_id, title) values (v_student, 'Hipertrofia — 2 días') returning id into v_routine;
    insert into public.routine_days (routine_id, position, label, focus) values (v_routine, 1, 'Día 1', 'Tren inferior') returning id into v_day;
    insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes) values
      (v_day, 1, 'Sentadilla', 4, '10', 30, null), (v_day, 2, 'Hip thrust', 4, '12', 50, null);
    insert into public.routine_days (routine_id, position, label, focus) values (v_routine, 2, 'Día 2', 'Tren superior') returning id into v_day;
    insert into public.exercises (routine_day_id, position, name, sets, reps, weight_kg, notes) values
      (v_day, 1, 'Remo con mancuerna', 4, '10', 10, null), (v_day, 2, 'Press inclinado', 3, '10', 8, null);
    for i in 0..8 loop
      insert into public.progress_entries (student_id, recorded_on, weight_kg)
      values (v_student, current_date - (8 - i) * 7, 54 + 0.25 * i + (case when i % 3 = 1 then 0.3 else 0 end));
    end loop;
  end if;
end $$;
