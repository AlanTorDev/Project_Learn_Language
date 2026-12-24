insert into public.languages (id,code,name,native_name) values
 ('11111111-1111-1111-1111-111111111111','en','English','English'),
 ('22222222-2222-2222-2222-222222222222','vi','Vietnamese','Tiếng Việt'),
 ('33333333-3333-3333-3333-333333333333','ja','Japanese','日本語'),
 ('44444444-4444-4444-4444-444444444444','ko','Korean','한국어'),
 ('55555555-5555-5555-5555-555555555555','zh','Chinese','中文'),
 ('66666666-6666-6666-6666-666666666666','fr','French','Français')
on conflict (code) do update set name=excluded.name,native_name=excluded.native_name;
