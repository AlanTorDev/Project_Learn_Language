begin;
insert into auth.users(id,email) values
('c2000000-0000-4000-8000-000000000021','practice-test-a@example.invalid'),
('c2000000-0000-4000-8000-000000000022','practice-test-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"c2000000-0000-4000-8000-000000000021","role":"authenticated"}',true);
do $$ declare r jsonb; d uuid; n integer; begin
  r:=public.save_word_to_deck('11111111-1111-1111-1111-111111111111',null,'a0000000-0000-4000-8000-000000000001',null,null,null,null,null,null,null);
  d:=(r->>'deckId')::uuid;
  select count(*) into n from public.get_practice_flashcards() where lemma='learn';
  if n<>1 then raise exception 'Practice should include saved cards'; end if;
  if exists(select 1 from public.user_vocabulary_progress where user_id=auth.uid()) then raise exception 'Practice changed progress'; end if;
  update public.vocabulary_decks set is_archived=true where id=d;
  if exists(select 1 from public.get_practice_flashcards()) then raise exception 'Archived deck appeared'; end if;
  update public.vocabulary_decks set is_archived=false where id=d;
  perform set_config('request.jwt.claims','{"sub":"c2000000-0000-4000-8000-000000000022","role":"authenticated"}',true);
  if exists(select 1 from public.get_practice_flashcards()) then raise exception 'Another user saw private decks'; end if;
end $$;
rollback;
