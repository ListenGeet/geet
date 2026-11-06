-- Geet migration 002: onboarding, favourites, play history, search history, lyrics.
-- Run once in Supabase Dashboard > SQL Editor, AFTER 001_schema.sql. Safe to re-run.

-- ───────── Onboarding fields on profiles
-- Existing accounts are marked as onboarded once (so they are not forced through the welcome screen);
-- accounts created after this migration start with onboarded = false.
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'onboarded') then
    alter table public.profiles add column onboarded boolean not null default false;
    update public.profiles set onboarded = true;
  end if;
end $$;
alter table public.profiles add column if not exists language text;
alter table public.profiles add column if not exists favorite_artists text[] not null default '{}';

-- ───────── Favourites
create table if not exists public.favorites (
  user_id text not null references profiles(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);
create index if not exists favorites_user_created on public.favorites (user_id, created_at desc);
alter table public.favorites enable row level security;
drop policy if exists fav_read on public.favorites;
drop policy if exists fav_add on public.favorites;
drop policy if exists fav_del on public.favorites;
create policy fav_read on public.favorites for select to authenticated using (user_id = public.uid());
create policy fav_add on public.favorites for insert to authenticated with check (user_id = public.uid());
create policy fav_del on public.favorites for delete to authenticated using (user_id = public.uid());

-- ───────── Play history
create table if not exists public.play_history (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references profiles(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  played_at timestamptz not null default now()
);
create index if not exists play_history_user_time on public.play_history (user_id, played_at desc);
alter table public.play_history enable row level security;
drop policy if exists ph_read on public.play_history;
drop policy if exists ph_add on public.play_history;
drop policy if exists ph_del on public.play_history;
create policy ph_read on public.play_history for select to authenticated using (user_id = public.uid());
create policy ph_add on public.play_history for insert to authenticated with check (user_id = public.uid());
create policy ph_del on public.play_history for delete to authenticated using (user_id = public.uid());

-- ───────── Search history (one row per distinct term; searched_at is refreshed on repeat)
create table if not exists public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references profiles(id) on delete cascade,
  term text not null check (char_length(term) between 1 and 80),
  searched_at timestamptz not null default now(),
  unique (user_id, term)
);
create index if not exists search_history_user_time on public.search_history (user_id, searched_at desc);
alter table public.search_history enable row level security;
drop policy if exists sh_read on public.search_history;
drop policy if exists sh_add on public.search_history;
drop policy if exists sh_upd on public.search_history;
drop policy if exists sh_del on public.search_history;
create policy sh_read on public.search_history for select to authenticated using (user_id = public.uid());
create policy sh_add on public.search_history for insert to authenticated with check (user_id = public.uid());
create policy sh_upd on public.search_history for update to authenticated using (user_id = public.uid()) with check (user_id = public.uid());
create policy sh_del on public.search_history for delete to authenticated using (user_id = public.uid());

-- ───────── Lyrics (server-only: no policies; read through /api/lyrics so guests only get a preview)
create table if not exists public.track_lyrics (
  track_id uuid primary key references tracks(id) on delete cascade,
  body text not null,
  synced boolean not null default false,   -- true when body is LRC ("[01:23.45] line")
  source text not null default 'manual' check (source in ('manual','file','lrclib')),
  updated_at timestamptz not null default now()
);
alter table public.track_lyrics enable row level security;

-- ───────── Only admins upload or edit songs now (uploads go through the server with the service role).
-- The old policy let an uploader edit their own track row straight from the browser (for example its status or play count).
drop policy if exists tracks_edit on tracks;
create policy tracks_edit on tracks for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Realtime is not needed for these tables.
