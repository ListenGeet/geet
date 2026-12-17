create table if not exists public.track_credits (
  track_id uuid not null references public.tracks(id) on delete cascade,
  artist_id text not null references public.artists(id) on delete cascade,
  role text not null check (
    role in ('main_artist', 'featured_artist', 'composer', 'lyricist', 'producer', 'music_director')
  ),
  position int not null default 0,
  primary key (track_id, artist_id, role)
);

insert into public.track_credits (track_id, artist_id, role, position)
select t.id, a.id, 'main_artist', (credit.ordinality - 1)::int
from public.tracks t
cross join lateral string_to_table(t.artist, ',') with ordinality as credit(name, ordinality)
join public.artists a
  on a.key = lower(btrim(normalize(credit.name, NFKC)))
where btrim(credit.name) <> ''
on conflict (track_id, artist_id, role) do nothing;

create or replace function public.tracks_sync_main_artist_credits() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.track_credits
  where track_id = new.id and role = 'main_artist';

  insert into public.track_credits (track_id, artist_id, role, position)
  select new.id, a.id, 'main_artist', (credit.ordinality - 1)::int
  from string_to_table(new.artist, ',') with ordinality as credit(name, ordinality)
  join public.artists a
    on a.key = lower(btrim(normalize(credit.name, NFKC)))
  where btrim(credit.name) <> ''
  on conflict (track_id, artist_id, role)
  do update set position = excluded.position;

  return new;
end
$$;

drop trigger if exists tracks_sync_main_artist_credits_trg on public.tracks;
create trigger tracks_sync_main_artist_credits_trg
after insert or update of artist on public.tracks
for each row execute function public.tracks_sync_main_artist_credits();

alter table public.track_credits enable row level security;
revoke all on public.track_credits from public, anon, authenticated;
grant select, insert, update, delete on public.track_credits to service_role;
revoke all on function public.tracks_sync_main_artist_credits() from public, anon, authenticated;
grant execute on function public.tracks_sync_main_artist_credits() to service_role;
