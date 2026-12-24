-- This test creates temporary rows and rolls all changes back.
begin;
insert into auth.users(id,email) values
('c2000000-0000-4000-8000-000000000001','personal-word-test-a@example.invalid'),
('c2000000-0000-4000-8000-000000000002','personal-word-test-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"c2000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
insert into public.vocabulary(id,language_id,owner_id,origin,lemma,definition,ipa,cefr_level)
values('c3000000-0000-4000-8000-000000000001','11111111-1111-1111-1111-111111111111',auth.uid(),'user','test word','Original definition','/test/','A1');
update public.vocabulary set lemma='updated word',definition='Updated definition',ipa='/updated/',cefr_level='B1'
where id='c3000000-0000-4000-8000-000000000001' and owner_id=auth.uid() and origin='user';
do $$ begin
  if not exists(select 1 from public.vocabulary where id='c3000000-0000-4000-8000-000000000001' and lemma='updated word' and ipa='/updated/' and cefr_level='B1') then raise exception 'Owner edit failed'; end if;
  begin
    update public.vocabulary set status='published' where id='c3000000-0000-4000-8000-000000000001';
    raise exception 'Private word was incorrectly published';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"c2000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ declare changed integer; begin
  update public.vocabulary set definition='unauthorized change' where id='c3000000-0000-4000-8000-000000000001';
  get diagnostics changed=row_count;
  if changed<>0 then raise exception 'Another user changed private vocabulary'; end if;
  update public.vocabulary set definition='unauthorized change' where id='a0000000-0000-4000-8000-000000000001';
  get diagnostics changed=row_count;
  if changed<>0 then raise exception 'A user changed public seed vocabulary'; end if;
end $$;
rollback;
