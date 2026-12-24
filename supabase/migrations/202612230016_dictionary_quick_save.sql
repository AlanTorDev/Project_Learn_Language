-- Keep dictionary attribution with the saved word, including when it is reviewed later.
create table public.vocabulary_sources (
  vocabulary_id uuid primary key references public.vocabulary(id) on delete cascade,
  source_url text not null,
  license text not null default 'CC BY-SA 4.0'
);
alter table public.vocabulary_sources enable row level security;
create policy "read sources for available words" on public.vocabulary_sources for select
  using (exists(select 1 from public.vocabulary v where v.id=vocabulary_id));
grant select on public.vocabulary_sources to anon, authenticated;

create or replace function public.save_word_to_deck(
  target_language_id uuid, target_deck_id uuid, target_vocabulary_id uuid,
  word text, definition text, pronunciation text, word_type text,
  vietnamese text, example_sentence text, source_url text
) returns jsonb language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); saved_word_id uuid; saved_deck_id uuid; deck_name text; next_position integer; added boolean:=false;
begin
  if uid is null then raise exception 'Authentication required'; end if;
  if not exists(select 1 from public.languages where id=target_language_id and is_active) then raise exception 'Language unavailable'; end if;
  if target_vocabulary_id is not null then
    select id into saved_word_id from public.vocabulary v where v.id=target_vocabulary_id and v.language_id=target_language_id
      and ((v.origin='seed' and v.status='published' and v.owner_id is null) or v.owner_id=uid);
    if saved_word_id is null then raise exception 'Word unavailable'; end if;
  else
    if length(trim(coalesce(word,''))) not between 1 and 160 or length(trim(coalesce(definition,''))) not between 1 and 1000
       or length(coalesce(pronunciation,''))>120 or length(coalesce(word_type,''))>80
       or length(coalesce(vietnamese,''))>1000 or length(coalesce(example_sentence,''))>2000
       or length(coalesce(source_url,''))>600 or coalesce(source_url,'') !~ '^https://en\.wiktionary\.org/wiki/[^[:space:]]+$' then
      raise exception 'Invalid dictionary entry';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(uid::text || ':' || target_language_id::text || ':' || lower(trim(word)),0));
    select id into saved_word_id from public.vocabulary v where v.owner_id=uid and v.language_id=target_language_id and lower(v.lemma)=lower(trim(word)) order by v.created_at limit 1;
    if saved_word_id is null then
      insert into public.vocabulary(language_id,owner_id,origin,lemma,definition,ipa,part_of_speech)
      values(target_language_id,uid,'user',trim(word),trim(definition),nullif(trim(pronunciation),''),nullif(trim(word_type),'')) returning id into saved_word_id;
      insert into public.vocabulary_sources(vocabulary_id,source_url) values(saved_word_id,source_url);
      if nullif(trim(vietnamese),'') is not null then
        insert into public.vocabulary_translations(vocabulary_id,language_id,translation)
        select saved_word_id,id,trim(vietnamese) from public.languages where code='vi' limit 1;
      end if;
      if nullif(trim(example_sentence),'') is not null then
        insert into public.vocabulary_examples(vocabulary_id,sentence) values(saved_word_id,trim(example_sentence));
      end if;
    end if;
  end if;
  if target_deck_id is null then
    insert into public.vocabulary_decks(owner_id,language_id,name) values(uid,target_language_id,'My words')
      on conflict(owner_id,language_id,name) do nothing;
    select id,name into saved_deck_id,deck_name from public.vocabulary_decks where owner_id=uid and language_id=target_language_id and name='My words' and not is_archived;
  else
    select id,name into saved_deck_id,deck_name from public.vocabulary_decks where id=target_deck_id and owner_id=uid and language_id=target_language_id and not is_archived;
  end if;
  if saved_deck_id is null then raise exception 'Deck unavailable'; end if;
  perform 1 from public.vocabulary_decks where id=saved_deck_id for update;
  if not exists(select 1 from public.flashcard_items where deck_id=saved_deck_id and vocabulary_id=saved_word_id) then
    select coalesce(max(position),-1)+1 into next_position from public.flashcard_items where deck_id=saved_deck_id;
    insert into public.flashcard_items(deck_id,vocabulary_id,position) values(saved_deck_id,saved_word_id,next_position);
    added:=true;
  end if;
  return jsonb_build_object('added',added,'deckName',deck_name,'deckId',saved_deck_id,'wordId',saved_word_id);
end; $$;
revoke all on function public.save_word_to_deck(uuid,uuid,uuid,text,text,text,text,text,text,text) from public;
grant execute on function public.save_word_to_deck(uuid,uuid,uuid,text,text,text,text,text,text,text) to authenticated;
