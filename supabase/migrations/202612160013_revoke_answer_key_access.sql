-- Answer keys are accessed exclusively by SECURITY DEFINER grading functions.
revoke all on table public.question_answer_keys from public, anon, authenticated;
revoke all on table public.grammar_exercise_answer_keys from public, anon, authenticated;
