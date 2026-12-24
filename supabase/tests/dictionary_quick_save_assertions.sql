-- Run inside a transaction; no test accounts or cards are retained.
begin;
insert into auth.users(id,email) values
('c2000000-0000-4000-8000-000000000011','dictionary-test-a@example.invalid'),
('c2000000-0000-4000-8000-000000000012','dictionary-test-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"c2000000-0000-4000-8000-000000000011","role":"authenticated"}',true);
do $$ declare r jsonb; d uuid; w uuid; begin
  r:=public.save_word_to_deck('11111111-1111-1111-1111-111111111111',null,null,'curious','Eager to learn','/test/','adjective','tò mò','A curious learner.','https://en.wiktionary.org/wiki/curious');
  if (r->>'added')::boolean is distinct from true then raise exception 'Card was not added'; end if;
  d:=(r->>'deckId')::uuid;w:=(r->>'wordId')::uuid;
  if not exists(select 1 from public.vocabulary_translations where vocabulary_id=w and translation='tò mò') then raise exception 'Translation missing'; end if;
  if not exists(select 1 from public.vocabulary_examples where vocabulary_id=w and sentence='A curious learner.') then raise exception 'Example missing'; end if;
  if not exists(select 1 from public.vocabulary_sources where vocabulary_id=w and source_url='https://en.wiktionary.org/wiki/curious') then raise exception 'Attribution missing'; end if;
  r:=public.save_word_to_deck('11111111-1111-1111-1111-111111111111',d,null,'curious','Eager to learn','/test/','adjective','tò mò',null,'https://en.wiktionary.org/wiki/curious');
  if (r->>'added')::boolean is distinct from false then raise exception 'Duplicate was added'; end if;
  r:=public.save_word_to_deck('11111111-1111-1111-1111-111111111111',d,'a0000000-0000-4000-8000-000000000001',null,null,null,null,null,null,null);
  if (r->>'added')::boolean is distinct from true then raise exception 'Existing word was not added'; end if;
  perform set_config('request.jwt.claims','{"sub":"c2000000-0000-4000-8000-000000000012","role":"authenticated"}',true);
  begin
    perform public.save_word_to_deck('11111111-1111-1111-1111-111111111111',d,w,null,null,null,null,null,null,null);
    raise exception 'Another user accessed a private word';
  exception when raise_exception then if sqlerrm <> 'Word unavailable' then raise; end if; end;
end $$;
rollback;
