create or replace function public.get_quiz_results(target_attempt_id uuid)
returns table(question_id uuid, prompt text, explanation text, submitted_answer jsonb, is_correct boolean, options jsonb, "position" smallint)
language sql stable security definer set search_path=public as $$
  select q.id,q.prompt,q.explanation,a.submitted_answer,a.is_correct,
    coalesce((select jsonb_agg(jsonb_build_object('content',o.content,'position',o.position) order by o.position) from public.question_options o where o.question_id=q.id),'[]'::jsonb),link.position
  from public.quiz_attempts attempt
  join public.quiz_questions link on link.quiz_id=attempt.quiz_id
  join public.questions q on q.id=link.question_id
  join public.quiz_answers a on a.attempt_id=attempt.id and a.question_id=q.id
  where attempt.id=target_attempt_id and attempt.user_id=auth.uid() and attempt.submitted_at is not null
  order by link.position;
$$;
revoke all on function public.get_quiz_results(uuid) from public;
grant execute on function public.get_quiz_results(uuid) to authenticated;
