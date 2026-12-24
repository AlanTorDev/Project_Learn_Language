# Database design

```text
auth.users ──1:1── profiles ──< user_languages >── languages
                  ├──< user_goals
                  ├──< study_sessions
                  ├──1:1── learning_statistics
                  ├──< content_generation_jobs
                  └──< sync_mutations

Future learning graph:
languages ─< vocabulary ─< translations / examples / flashcard_items
profiles  ─< user_vocabulary_progress ─< flashcard_reviews
grammar_categories ─< grammar_lessons ─< grammar_exercises ─< user_grammar_progress
questions ─< question_options / question_answer_keys; quizzes ─< quiz_questions ─< quiz_attempts ─< quiz_answers
```

The initial migration implements the foundation graph. Phase-specific tables are deliberately migrated with their respective feature so schema and business behavior evolve together. Every user-owned table has a UUID key or composite UUID ownership key, foreign keys, timestamps, and RLS. `sync_mutations.id` is client-generated and unique, providing idempotency.

`question_answer_keys` is planned as server-only: no client select policy; grading will occur in a security-definer RPC or Edge Function. Public seed content will be readable only when `status = 'published'`; user/AI drafts remain owner-scoped.
