create or replace function public.get_quiz_attempt_questions(target_attempt_id uuid)
returns table(question_id uuid,prompt text,question_type public.quiz_question_type,explanation text,options jsonb,"position" smallint)
language sql stable security invoker set search_path=public as $$
  select question.id,question.prompt,question.question_type,question.explanation,
    coalesce((select jsonb_agg(jsonb_build_object('id',option.id,'content',option.content,'position',option.position) order by option.position) from public.question_options option where option.question_id=question.id),'[]'::jsonb),link.position
  from public.quiz_attempts attempt join public.quizzes quiz on quiz.id=attempt.quiz_id join public.quiz_questions link on link.quiz_id=quiz.id join public.questions question on question.id=link.question_id
  where attempt.id=target_attempt_id and attempt.user_id=auth.uid() order by link.position;
$$;
revoke all on function public.get_quiz_attempt_questions(uuid) from public; grant execute on function public.get_quiz_attempt_questions(uuid) to authenticated;

create or replace function public.submit_quiz_answer(target_attempt_id uuid,target_question_id uuid,submitted_answer jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare key_answer jsonb; correct boolean; target_quiz_id uuid; expected integer; answered integer; final_score numeric;
begin
  select attempt.quiz_id,key.answer into target_quiz_id,key_answer from public.quiz_attempts attempt join public.quiz_questions link on link.quiz_id=attempt.quiz_id join public.question_answer_keys key on key.question_id=link.question_id where attempt.id=target_attempt_id and attempt.user_id=auth.uid() and link.question_id=target_question_id and attempt.submitted_at is null;
  if target_quiz_id is null then raise exception 'Attempt or question unavailable'; end if;
  correct := submitted_answer=key_answer;
  insert into public.quiz_answers(attempt_id,question_id,submitted_answer,is_correct) values(target_attempt_id,target_question_id,submitted_answer,correct) on conflict(attempt_id,question_id) do update set submitted_answer=excluded.submitted_answer,is_correct=excluded.is_correct,answered_at=now();
  select count(*) into expected from public.quiz_questions where quiz_id=target_quiz_id; select count(*) into answered from public.quiz_answers where attempt_id=target_attempt_id;
  if answered=expected then select round(100.0*count(*) filter(where is_correct)/expected,2) into final_score from public.quiz_answers where attempt_id=target_attempt_id; update public.quiz_attempts set submitted_at=now(),score=final_score where id=target_attempt_id; end if;
  return jsonb_build_object('correct',correct,'complete',answered=expected,'score',final_score);
end; $$;
revoke all on function public.submit_quiz_answer(uuid,uuid,jsonb) from public; grant execute on function public.submit_quiz_answer(uuid,uuid,jsonb) to authenticated;
