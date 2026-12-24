-- Keep scheduling fields protected while allowing an atomic favorite toggle.
create or replace function public.set_vocabulary_favorite(target_vocabulary_id uuid, favorite boolean)
returns boolean language plpgsql security invoker set search_path=public as $$
begin
  if auth.uid() is null or favorite is null then raise exception 'Authentication and favorite state are required'; end if;
  if not exists(select 1 from public.vocabulary where id=target_vocabulary_id) then
    raise exception 'Vocabulary is unavailable';
  end if;
  insert into public.user_vocabulary_progress(user_id,vocabulary_id,is_favorite)
  values(auth.uid(),target_vocabulary_id,favorite)
  on conflict(user_id,vocabulary_id) do update set is_favorite=excluded.is_favorite;
  return favorite;
end; $$;
revoke all on function public.set_vocabulary_favorite(uuid,boolean) from public, anon;
grant execute on function public.set_vocabulary_favorite(uuid,boolean) to authenticated;
