-- Only select published multiple-choice questions with a key and usable options.
create or replace function public.create_quiz_attempt(target_language_id uuid, requested_count smallint default 10, requested_cefr text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare new_quiz_id uuid; new_attempt_id uuid; selected_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if requested_count is null or requested_count not between 1 and 100 then raise exception 'Invalid question count'; end if;
  if requested_cefr is not null and requested_cefr not in ('A1','A2','B1','B2','C1','C2') then raise exception 'Invalid CEFR level'; end if;
  insert into public.quizzes(user_id,language_id,name,question_count) values(auth.uid(),target_language_id,'Practice quiz',requested_count) returning id into new_quiz_id;
  insert into public.quiz_questions(quiz_id,question_id,position)
  select new_quiz_id,selected.id,(row_number() over (order by selected.shuffle)-1)::smallint
  from (select q.id,random() as shuffle from public.questions q
    where q.language_id=target_language_id and q.status='published' and q.question_type='multiple_choice'
      and (requested_cefr is null or q.cefr_level=requested_cefr)
      and exists(select 1 from public.question_answer_keys k where k.question_id=q.id and jsonb_typeof(k.answer->'optionIndex')='number'
        and exists(select 1 from public.question_options o where o.question_id=q.id and to_jsonb(o.position)=k.answer->'optionIndex'))
      and (select count(*) from public.question_options o where o.question_id=q.id)>=2
    order by shuffle limit requested_count) selected;
  get diagnostics selected_count = row_count;
  if selected_count <> requested_count then raise exception 'Not enough published questions for this selection'; end if;
  insert into public.quiz_attempts(quiz_id,user_id) values(new_quiz_id,auth.uid()) returning id into new_attempt_id;
  return new_attempt_id;
end; $$;
