-- Already applied to the live project on 2026-12-27; copied here to keep the repo in sync.
-- Same access rules as before, split per command so each table has one permissive policy per action.
drop policy "exercises: coach manages" on public.exercises;
create policy "exercises: coach inserts" on public.exercises
  for insert to authenticated
  with check (exists (select 1 from public.routine_days d join public.routines r on r.id = d.routine_id
                      where d.id = exercises.routine_day_id and private.is_coach_of_student(r.student_id)));
create policy "exercises: coach updates" on public.exercises
  for update to authenticated
  using (exists (select 1 from public.routine_days d join public.routines r on r.id = d.routine_id
                 where d.id = exercises.routine_day_id and private.is_coach_of_student(r.student_id)))
  with check (exists (select 1 from public.routine_days d join public.routines r on r.id = d.routine_id
                      where d.id = exercises.routine_day_id and private.is_coach_of_student(r.student_id)));
create policy "exercises: coach deletes" on public.exercises
  for delete to authenticated
  using (exists (select 1 from public.routine_days d join public.routines r on r.id = d.routine_id
                 where d.id = exercises.routine_day_id and private.is_coach_of_student(r.student_id)));

drop policy "routine_days: coach manages" on public.routine_days;
create policy "routine_days: coach inserts" on public.routine_days
  for insert to authenticated
  with check (exists (select 1 from public.routines r
                      where r.id = routine_days.routine_id and private.is_coach_of_student(r.student_id)));
create policy "routine_days: coach updates" on public.routine_days
  for update to authenticated
  using (exists (select 1 from public.routines r
                 where r.id = routine_days.routine_id and private.is_coach_of_student(r.student_id)))
  with check (exists (select 1 from public.routines r
                      where r.id = routine_days.routine_id and private.is_coach_of_student(r.student_id)));
create policy "routine_days: coach deletes" on public.routine_days
  for delete to authenticated
  using (exists (select 1 from public.routines r
                 where r.id = routine_days.routine_id and private.is_coach_of_student(r.student_id)));

drop policy "routines: coach manages" on public.routines;
create policy "routines: coach inserts" on public.routines
  for insert to authenticated with check (private.is_coach_of_student(student_id));
create policy "routines: coach updates" on public.routines
  for update to authenticated
  using (private.is_coach_of_student(student_id)) with check (private.is_coach_of_student(student_id));
create policy "routines: coach deletes" on public.routines
  for delete to authenticated using (private.is_coach_of_student(student_id));

drop policy "progress: coach manages" on public.progress_entries;
drop policy "progress: student logs own" on public.progress_entries;
drop policy "progress: student updates own" on public.progress_entries;
create policy "progress: insert" on public.progress_entries
  for insert to authenticated
  with check (private.is_coach_of_student(student_id) or student_id = private.my_student_id());
create policy "progress: update" on public.progress_entries
  for update to authenticated
  using (private.is_coach_of_student(student_id) or student_id = private.my_student_id())
  with check (private.is_coach_of_student(student_id) or student_id = private.my_student_id());
create policy "progress: coach deletes" on public.progress_entries
  for delete to authenticated using (private.is_coach_of_student(student_id));

drop policy "workout_logs: coach manages" on public.workout_logs;
drop policy "workout_logs: student inserts own" on public.workout_logs;
drop policy "workout_logs: student updates own" on public.workout_logs;
drop policy "workout_logs: student deletes own" on public.workout_logs;
create policy "workout_logs: insert" on public.workout_logs
  for insert to authenticated
  with check (private.is_coach_of_student(student_id)
              or (student_id = private.my_student_id() and not private.routine_locked(student_id)));
create policy "workout_logs: update" on public.workout_logs
  for update to authenticated
  using (private.is_coach_of_student(student_id) or student_id = private.my_student_id())
  with check (private.is_coach_of_student(student_id)
              or (student_id = private.my_student_id() and not private.routine_locked(student_id)));
create policy "workout_logs: delete" on public.workout_logs
  for delete to authenticated
  using (private.is_coach_of_student(student_id) or student_id = private.my_student_id());

drop policy "students: coach manages own" on public.students;
drop policy "students: read own" on public.students;
create policy "students: read" on public.students
  for select to authenticated
  using (coach_id = (select auth.uid()) or profile_id = (select auth.uid()));
create policy "students: coach inserts own" on public.students
  for insert to authenticated with check (coach_id = (select auth.uid()));
create policy "students: coach updates own" on public.students
  for update to authenticated
  using (coach_id = (select auth.uid())) with check (coach_id = (select auth.uid()));
create policy "students: coach deletes own" on public.students
  for delete to authenticated using (coach_id = (select auth.uid()));

drop policy "profiles: read own" on public.profiles;
drop policy "profiles: coach reads students" on public.profiles;
create policy "profiles: read" on public.profiles
  for select to authenticated
  using (id = (select auth.uid())
         or exists (select 1 from public.students s
                    where s.profile_id = profiles.id and s.coach_id = (select auth.uid())));

drop policy "plans: coach manages own" on public.plans;
drop policy "plans: public read active" on public.plans;
create policy "plans: anon reads active" on public.plans
  for select to anon using (active);
create policy "plans: read" on public.plans
  for select to authenticated
  using (active or (coach_id = (select auth.uid()) and private.is_coach()));
create policy "plans: coach inserts own" on public.plans
  for insert to authenticated
  with check (coach_id = (select auth.uid()) and private.is_coach());
create policy "plans: coach updates own" on public.plans
  for update to authenticated
  using (coach_id = (select auth.uid()) and private.is_coach())
  with check (coach_id = (select auth.uid()) and private.is_coach());
create policy "plans: coach deletes own" on public.plans
  for delete to authenticated
  using (coach_id = (select auth.uid()) and private.is_coach());
