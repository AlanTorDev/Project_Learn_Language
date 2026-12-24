insert into public.grammar_exercises(id,lesson_id,question_type,prompt,options,explanation,position) values
 ('c1111111-1111-1111-1111-111111111111','b1111111-1111-1111-1111-111111111111','multiple_choice','Choose the correct sentence.','["She are a doctor.","She is a doctor.","She am a doctor."]','Use is with she, he, it, and singular nouns.',1)
on conflict do nothing;
insert into public.grammar_exercise_answer_keys(exercise_id,answer) values ('c1111111-1111-1111-1111-111111111111','{"optionIndex":1}') on conflict do nothing;

create or replace function public.grade_grammar_exercise(target_exercise_id uuid, submitted_answer jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare target_lesson_id uuid; correct_answer jsonb; is_correct boolean;
begin
  select exercise.lesson_id,key.answer into target_lesson_id,correct_answer from public.grammar_exercises exercise
  join public.grammar_exercise_answer_keys key on key.exercise_id=exercise.id
  join public.grammar_lessons lesson on lesson.id=exercise.lesson_id
  where exercise.id=target_exercise_id and (lesson.status='published' or lesson.owner_id=auth.uid());
  if target_lesson_id is null then raise exception 'Exercise is unavailable'; end if;
  is_correct := submitted_answer = correct_answer;
  insert into public.user_grammar_progress(user_id,lesson_id,completed_at,best_score)
  values(auth.uid(),target_lesson_id,case when is_correct then now() else null end,case when is_correct then 100 else 0 end)
  on conflict(user_id,lesson_id) do update set best_score=greatest(public.user_grammar_progress.best_score,excluded.best_score),completed_at=coalesce(public.user_grammar_progress.completed_at,excluded.completed_at);
  return jsonb_build_object('correct',is_correct,'score',case when is_correct then 100 else 0 end);
end; $$;
revoke all on function public.grade_grammar_exercise(uuid,jsonb) from public;
grant execute on function public.grade_grammar_exercise(uuid,jsonb) to authenticated;
