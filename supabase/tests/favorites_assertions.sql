-- All test records and changes are discarded after the assertions.
begin;
insert into auth.users(id,email) values
('c0000000-0000-4000-8000-000000000001','favorite-test-a@example.invalid'),
('c0000000-0000-4000-8000-000000000002','favorite-test-b@example.invalid');
insert into public.vocabulary(id,language_id,lemma,definition,origin,status,owner_id)
values('c1000000-0000-4000-8000-000000000001','11111111-1111-1111-1111-111111111111','private test word','Private test content','user','draft','c0000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select public.set_vocabulary_favorite('a0000000-0000-4000-8000-000000000001',true);
do $$ begin
  if not exists(select 1 from public.user_vocabulary_progress where user_id=auth.uid() and vocabulary_id='a0000000-0000-4000-8000-000000000001' and is_favorite and repetitions=0 and interval_days=0) then raise exception 'Saving favorite failed'; end if;
  if (select count(*) from public.vocabulary v join public.user_vocabulary_progress p on p.vocabulary_id=v.id where p.user_id=auth.uid() and p.is_favorite) <> 1 then raise exception 'Favorite filtering failed'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"c0000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
  if exists(select 1 from public.user_vocabulary_progress) then raise exception 'Favorite progress leaked to another user'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select public.set_vocabulary_favorite('a0000000-0000-4000-8000-000000000001',false);
do $$ begin
  if not exists(select 1 from public.user_vocabulary_progress where user_id=auth.uid() and vocabulary_id='a0000000-0000-4000-8000-000000000001' and not is_favorite and repetitions=0 and interval_days=0) then raise exception 'Removing favorite failed'; end if;
  begin
    perform public.set_vocabulary_favorite('c1000000-0000-4000-8000-000000000001',true);
    raise exception 'Private vocabulary access was incorrectly allowed';
  exception when raise_exception then
    if sqlerrm <> 'Vocabulary is unavailable' then raise; end if;
  end;
end $$;
rollback;
