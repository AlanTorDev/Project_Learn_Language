-- Scheduling state is only written by this transaction, never trusted from a renderer.
drop policy if exists "own reviews" on public.flashcard_reviews;
create policy "read own reviews" on public.flashcard_reviews for select using (user_id = auth.uid());

create or replace function public.submit_flashcard_review(target_item_id uuid, input_rating public.review_rating, input_elapsed_ms integer default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  target_vocabulary_id uuid; old_repetitions integer := 0; old_ease numeric := 2.50; old_interval integer := 0;
  quality integer; next_repetitions integer; next_ease numeric(3,2); next_interval integer; next_due timestamptz;
begin
  select item.vocabulary_id into target_vocabulary_id from public.flashcard_items item
  join public.vocabulary_decks deck on deck.id=item.deck_id
  where item.id=target_item_id and deck.owner_id=auth.uid();
  if target_vocabulary_id is null then raise exception 'Flashcard is unavailable'; end if;
  if input_elapsed_ms is not null and input_elapsed_ms < 0 then raise exception 'Elapsed time cannot be negative'; end if;
  select repetitions,ease_factor,interval_days into old_repetitions,old_ease,old_interval from public.user_vocabulary_progress
  where user_id=auth.uid() and vocabulary_id=target_vocabulary_id for update;
  quality := case input_rating when 'again' then 0 when 'hard' then 3 when 'good' then 4 else 5 end;
  next_ease := greatest(1.30, old_ease + (0.10 - (5-quality)*(0.08+(5-quality)*0.02)));
  if quality < 3 then next_repetitions := 0; next_interval := 1;
  else next_repetitions := old_repetitions + 1;
    next_interval := case when next_repetitions=1 then 1 when next_repetitions=2 then 6 else greatest(1,round(old_interval*next_ease))::integer end;
  end if;
  next_due := now() + make_interval(days=>next_interval);
  insert into public.user_vocabulary_progress(user_id,vocabulary_id,repetitions,ease_factor,interval_days,due_at,last_reviewed_at)
  values(auth.uid(),target_vocabulary_id,next_repetitions,next_ease,next_interval,next_due,now())
  on conflict(user_id,vocabulary_id) do update set repetitions=excluded.repetitions,ease_factor=excluded.ease_factor,interval_days=excluded.interval_days,due_at=excluded.due_at,last_reviewed_at=excluded.last_reviewed_at;
  insert into public.flashcard_reviews(user_id,flashcard_item_id,rating,elapsed_ms,resulting_repetitions,resulting_ease_factor,resulting_interval_days)
  values(auth.uid(),target_item_id,input_rating,input_elapsed_ms,next_repetitions,next_ease,next_interval);
  return jsonb_build_object('repetitions',next_repetitions,'easeFactor',next_ease,'intervalDays',next_interval,'dueAt',next_due);
end; $$;
revoke all on function public.submit_flashcard_review(uuid,public.review_rating,integer) from public;
grant execute on function public.submit_flashcard_review(uuid,public.review_rating,integer) to authenticated;

create or replace function public.get_due_flashcards()
returns table(item_id uuid, lemma text, ipa text, definition text, translation text, due_at timestamptz)
language sql stable security invoker set search_path = public as $$
  select item.id, word.lemma, word.ipa, word.definition,
    (select t.translation from public.vocabulary_translations t where t.vocabulary_id=word.id order by t.translation limit 1),
    coalesce(progress.due_at,now())
  from public.flashcard_items item join public.vocabulary_decks deck on deck.id=item.deck_id
  join public.vocabulary word on word.id=item.vocabulary_id
  left join public.user_vocabulary_progress progress on progress.vocabulary_id=word.id and progress.user_id=auth.uid()
  where deck.owner_id=auth.uid() and (progress.due_at is null or progress.due_at<=now())
  order by coalesce(progress.due_at,now()),item.position;
$$;
revoke all on function public.get_due_flashcards() from public;
grant execute on function public.get_due_flashcards() to authenticated;
