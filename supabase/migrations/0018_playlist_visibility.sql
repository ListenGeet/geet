-- User playlists are private unless their owner explicitly shares them.
alter table public.playlists
  add column if not exists visibility text not null default 'private'
  check (visibility in ('private', 'unlisted', 'public'));

create index if not exists playlists_public_visibility_idx
  on public.playlists (updated_at desc) where visibility = 'public' and kind = 'user';
