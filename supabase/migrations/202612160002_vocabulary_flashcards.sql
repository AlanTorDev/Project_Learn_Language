create type public.difficulty_level as enum ('easy','medium','hard');
create type public.review_rating as enum ('again','hard','good','easy');

create table public.vocabulary (
  id uuid primary key default gen_random_uuid(), language_id uuid not null references public.languages(id) on delete restrict,
  lemma text not null, ipa text, part_of_speech text, definition text not null, cefr_level text check (cefr_level in ('A1','A2','B1','B2','C1','C2')),
  ielts_relevance smallint check (ielts_relevance between 0 and 5), difficulty public.difficulty_level not null default 'medium',
  origin public.content_origin not null default 'seed', status public.content_status not null default 'draft', owner_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(language_id, lemma, owner_id)
);
create index vocabulary_discovery on public.vocabulary(language_id,status,cefr_level,lemma);
create table public.vocabulary_translations (id uuid primary key default gen_random_uuid(), vocabulary_id uuid not null references public.vocabulary(id) on delete cascade, language_id uuid not null references public.languages(id) on delete restrict, translation text not null, unique(vocabulary_id,language_id,translation));
create table public.vocabulary_examples (id uuid primary key default gen_random_uuid(), vocabulary_id uuid not null references public.vocabulary(id) on delete cascade, sentence text not null, translation text, created_at timestamptz not null default now());
create table public.vocabulary_decks (id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade, language_id uuid not null references public.languages(id) on delete restrict, name text not null check(length(name) between 1 and 120), description text, is_archived boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(owner_id,language_id,name));
create table public.flashcard_items (id uuid primary key default gen_random_uuid(), deck_id uuid not null references public.vocabulary_decks(id) on delete cascade, vocabulary_id uuid not null references public.vocabulary(id) on delete restrict, position integer not null default 0, image_url text, explanation text, created_at timestamptz not null default now(), unique(deck_id,vocabulary_id), unique(deck_id,position));
create table public.user_vocabulary_progress (user_id uuid not null references public.profiles(id) on delete cascade, vocabulary_id uuid not null references public.vocabulary(id) on delete cascade, is_favorite boolean not null default false, notes text, repetitions integer not null default 0 check(repetitions >= 0), ease_factor numeric(3,2) not null default 2.50 check(ease_factor >= 1.30), interval_days integer not null default 0 check(interval_days >= 0), due_at timestamptz not null default now(), last_reviewed_at timestamptz, updated_at timestamptz not null default now(), primary key(user_id,vocabulary_id));
create index vocabulary_due_cards on public.user_vocabulary_progress(user_id,due_at);
create table public.flashcard_reviews (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, flashcard_item_id uuid not null references public.flashcard_items(id) on delete cascade, rating public.review_rating not null, reviewed_at timestamptz not null default now(), elapsed_ms integer check(elapsed_ms >= 0), resulting_repetitions integer not null, resulting_ease_factor numeric(3,2) not null, resulting_interval_days integer not null);
create index review_history on public.flashcard_reviews(user_id,reviewed_at desc);

alter table public.vocabulary enable row level security; alter table public.vocabulary_translations enable row level security; alter table public.vocabulary_examples enable row level security; alter table public.vocabulary_decks enable row level security; alter table public.flashcard_items enable row level security; alter table public.user_vocabulary_progress enable row level security; alter table public.flashcard_reviews enable row level security;
create policy "published or owned vocabulary" on public.vocabulary for select using (status='published' or owner_id=auth.uid());
create policy "create private vocabulary" on public.vocabulary for insert with check (owner_id=auth.uid() and origin='user');
create policy "manage own vocabulary" on public.vocabulary for update using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create policy "read available translations" on public.vocabulary_translations for select using (exists(select 1 from public.vocabulary v where v.id=vocabulary_id and (v.status='published' or v.owner_id=auth.uid())));
create policy "read available examples" on public.vocabulary_examples for select using (exists(select 1 from public.vocabulary v where v.id=vocabulary_id and (v.status='published' or v.owner_id=auth.uid())));
create policy "own decks" on public.vocabulary_decks for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy "own deck items" on public.flashcard_items for all using(exists(select 1 from public.vocabulary_decks d where d.id=deck_id and d.owner_id=auth.uid())) with check(exists(select 1 from public.vocabulary_decks d where d.id=deck_id and d.owner_id=auth.uid()));
create policy "own vocabulary progress" on public.user_vocabulary_progress for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "own reviews" on public.flashcard_reviews for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create trigger vocabulary_updated_at before update on public.vocabulary for each row execute procedure public.set_updated_at();
create trigger deck_updated_at before update on public.vocabulary_decks for each row execute procedure public.set_updated_at();
create trigger vocabulary_progress_updated_at before update on public.user_vocabulary_progress for each row execute procedure public.set_updated_at();
