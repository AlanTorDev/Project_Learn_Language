begin;
insert into auth.users(id,email) values
('c2000000-0000-4000-8000-000000000031','practice-deck-a@example.invalid'),
('c2000000-0000-4000-8000-000000000032','practice-deck-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"c2000000-0000-4000-8000-000000000031","role":"authenticated"}',true);
do $$ declare first_deck uuid; second_deck uuid; n integer; begin
  insert into public.vocabulary_decks(owner_id,language_id,name) values
    (auth.uid(),'11111111-1111-1111-1111-111111111111','First') returning id into first_deck;
  insert into public.vocabulary_decks(owner_id,language_id,name) values
    (auth.uid(),'11111111-1111-1111-1111-111111111111','Second') returning id into second_deck;
  perform public.save_word_to_deck('11111111-1111-1111-1111-111111111111',first_deck,'a0000000-0000-4000-8000-000000000001',null,null,null,null,null,null,null);
  perform public.save_word_to_deck('11111111-1111-1111-1111-111111111111',second_deck,'a0000000-0000-4000-8000-000000000002',null,null,null,null,null,null,null);
  select count(*) into n from public.get_practice_cards_for_deck(null);
  if n<>2 then raise exception 'All decks should show both cards'; end if;
  select count(*) into n from public.get_practice_cards_for_deck(first_deck) where lemma='learn';
  if n<>1 or exists(select 1 from public.get_practice_cards_for_deck(first_deck) where lemma='improve') then raise exception 'Deck filter failed'; end if;
  if exists(select 1 from public.user_vocabulary_progress where user_id=auth.uid()) then raise exception 'Practice changed progress'; end if;
  update public.vocabulary_decks set is_archived=true where id=first_deck;
  if exists(select 1 from public.get_practice_cards_for_deck(first_deck)) then raise exception 'Archived deck appeared'; end if;
  perform set_config('request.jwt.claims','{"sub":"c2000000-0000-4000-8000-000000000032","role":"authenticated"}',true);
  if exists(select 1 from public.get_practice_cards_for_deck(second_deck)) then raise exception 'Another user saw private cards'; end if;
end $$;
rollback;
