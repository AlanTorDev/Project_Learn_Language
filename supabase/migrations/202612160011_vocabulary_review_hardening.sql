-- User-created and AI-created content remains private even if a client attempts publication.
drop policy if exists "published or owned vocabulary" on public.vocabulary;
drop policy if exists "create private vocabulary" on public.vocabulary;
drop policy if exists "manage own vocabulary" on public.vocabulary;
create policy "read public seed or owned vocabulary" on public.vocabulary for select using ((origin='seed' and status='published' and owner_id is null) or owner_id=auth.uid());
create policy "create private vocabulary" on public.vocabulary for insert with check (owner_id=auth.uid() and origin='user' and status='draft');
create policy "manage private vocabulary" on public.vocabulary for update using (owner_id=auth.uid() and origin='user') with check (owner_id=auth.uid() and origin='user' and status='draft');
drop policy if exists "read available translations" on public.vocabulary_translations;
drop policy if exists "read available examples" on public.vocabulary_examples;
create policy "read available translations" on public.vocabulary_translations for select using (exists(select 1 from public.vocabulary v where v.id=vocabulary_id));
create policy "read available examples" on public.vocabulary_examples for select using (exists(select 1 from public.vocabulary v where v.id=vocabulary_id));

-- Clients can change preferences, but only the review function can modify scheduling.
revoke insert, update on public.user_vocabulary_progress from anon, authenticated;
grant insert (user_id,vocabulary_id,is_favorite,notes) on public.user_vocabulary_progress to authenticated;
grant update (is_favorite,notes) on public.user_vocabulary_progress to authenticated;

create or replace function public.submit_flashcard_review(target_item_id uuid, input_rating public.review_rating, input_elapsed_ms integer default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare target_vocabulary_id uuid; old_repetitions integer; old_ease numeric; old_interval integer;
  quality integer; next_repetitions integer; next_ease numeric(3,2); next_interval integer; next_due timestamptz;
begin
  select item.vocabulary_id into target_vocabulary_id from public.flashcard_items item
  join public.vocabulary_decks deck on deck.id=item.deck_id join public.vocabulary word on word.id=item.vocabulary_id
  where item.id=target_item_id and deck.owner_id=auth.uid()
    and ((word.origin='seed' and word.status='published' and word.owner_id is null) or word.owner_id=auth.uid());
  if target_vocabulary_id is null or input_rating is null then raise exception 'Flashcard or rating is unavailable'; end if;
  if input_elapsed_ms is not null and input_elapsed_ms < 0 then raise exception 'Elapsed time cannot be negative'; end if;
  insert into public.user_vocabulary_progress(user_id,vocabulary_id) values(auth.uid(),target_vocabulary_id) on conflict do nothing;
  select repetitions,ease_factor,interval_days into old_repetitions,old_ease,old_interval from public.user_vocabulary_progress
    where user_id=auth.uid() and vocabulary_id=target_vocabulary_id for update;
  quality := case input_rating when 'again' then 0 when 'hard' then 3 when 'good' then 4 else 5 end;
  next_ease := greatest(1.30, old_ease + (0.10 - (5-quality)*(0.08+(5-quality)*0.02)));
  if quality < 3 then next_repetitions := 0; next_interval := 1;
  else next_repetitions := old_repetitions+1;
    next_interval := case when next_repetitions=1 then 1 when next_repetitions=2 then 6 else greatest(1,round(old_interval*next_ease))::integer end;
  end if;
  next_due := now()+make_interval(days=>next_interval);
  update public.user_vocabulary_progress set repetitions=next_repetitions,ease_factor=next_ease,interval_days=next_interval,due_at=next_due,last_reviewed_at=now() where user_id=auth.uid() and vocabulary_id=target_vocabulary_id;
  insert into public.flashcard_reviews(user_id,flashcard_item_id,rating,elapsed_ms,resulting_repetitions,resulting_ease_factor,resulting_interval_days) values(auth.uid(),target_item_id,input_rating,input_elapsed_ms,next_repetitions,next_ease,next_interval);
  return jsonb_build_object('repetitions',next_repetitions,'easeFactor',next_ease,'intervalDays',next_interval,'dueAt',next_due);
end; $$;
