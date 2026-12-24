-- A separate endpoint keeps existing clients compatible while allowing an optional deck.
create or replace function public.get_practice_cards_for_deck(target_deck_id uuid default null)
returns table(item_id uuid, lemma text, ipa text, definition text, translation text, due_at timestamptz)
language sql stable security invoker set search_path=public as $$
  select distinct on (word.id) item.id, word.lemma, word.ipa, word.definition,
    (select t.translation from public.vocabulary_translations t where t.vocabulary_id=word.id order by t.translation limit 1),
    null::timestamptz
  from public.flashcard_items item
  join public.vocabulary_decks deck on deck.id=item.deck_id
  join public.vocabulary word on word.id=item.vocabulary_id
  where deck.owner_id=auth.uid() and not deck.is_archived
    and (target_deck_id is null or deck.id=target_deck_id)
  order by word.id, item.id;
$$;
revoke all on function public.get_practice_cards_for_deck(uuid) from public, anon;
grant execute on function public.get_practice_cards_for_deck(uuid) to authenticated;
