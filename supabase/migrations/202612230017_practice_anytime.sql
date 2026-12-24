-- Practice reads saved cards without changing spaced-repetition progress.
create or replace function public.get_practice_flashcards()
returns table(item_id uuid, lemma text, ipa text, definition text, translation text, due_at timestamptz)
language sql stable security invoker set search_path=public as $$
  select distinct on (word.id) item.id, word.lemma, word.ipa, word.definition,
    (select t.translation from public.vocabulary_translations t where t.vocabulary_id=word.id order by t.translation limit 1),
    null::timestamptz
  from public.flashcard_items item
  join public.vocabulary_decks deck on deck.id=item.deck_id
  join public.vocabulary word on word.id=item.vocabulary_id
  where deck.owner_id=auth.uid() and not deck.is_archived
  order by word.id, item.id;
$$;
revoke all on function public.get_practice_flashcards() from public, anon;
grant execute on function public.get_practice_flashcards() to authenticated;
