-- Derive supported metrics from the learner's recorded activity.
create or replace function public.get_dashboard_snapshot(target_user_id uuid)
returns jsonb language sql stable security invoker set search_path=public as $$
select jsonb_build_object(
  'vocabularyLearned',(select count(*) from public.user_vocabulary_progress p where p.user_id=target_user_id and p.repetitions>0),
  'grammarCompleted',(select count(*) from public.user_grammar_progress p where p.user_id=target_user_id and p.completed_at is not null),
  'dailyStudyMinutes',coalesce((select sum(s.duration_seconds)/60 from public.study_sessions s where s.user_id=target_user_id and s.started_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC' and s.started_at<now()),0),
  'currentStreak',coalesce((select current_streak from public.learning_statistics s where s.user_id=target_user_id),0),
  'retentionRate',null,
  'quizAverage',(select round(avg(a.score),2) from public.quiz_attempts a where a.user_id=target_user_id and a.submitted_at is not null),
  'cefrLevel',(select u.cefr_level from public.user_languages u where u.user_id=target_user_id and u.is_primary limit 1),
  'ieltsTargetBand',(select g.ielts_target_band from public.user_goals g where g.user_id=target_user_id order by g.created_at desc limit 1),
  'dailyGoalMinutes',coalesce((select g.daily_minutes from public.user_goals g where g.user_id=target_user_id order by g.created_at desc limit 1),20)
) where target_user_id=auth.uid();
$$;
