alter table public.tracks
  add column if not exists public_id text;

update public.tracks
set public_id = public.new_artist_id()
where public_id is null;

alter table public.tracks
  alter column public_id set default public.new_artist_id(),
  alter column public_id set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'tracks_public_id_format'
      and conrelid = 'public.tracks'::regclass
  ) then
    alter table public.tracks
      add constraint tracks_public_id_format check (public_id ~ '^[a-z0-9]{12}$');
  end if;
end
$$;

create unique index if not exists tracks_public_id_uidx on public.tracks (public_id);

alter table public.artists
  add column if not exists legacy_slugs text[] not null default '{}';

update public.artists a
set legacy_slugs = (
  select array_agg(distinct alias order by alias)
  from unnest(
    coalesce(a.legacy_slugs, '{}'::text[]) ||
    array[a.id, a.key, lower(btrim(normalize(a.name, NFKC)))]
  ) as aliases(alias)
  where alias <> ''
);

create index if not exists artists_legacy_slugs_gin
  on public.artists using gin (legacy_slugs);

create table if not exists public.albums (
  id text primary key default public.new_artist_id(),
  title text not null,
  title_key text not null,
  artist_id text not null references public.artists (id) on delete restrict,
  legacy_slugs text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint albums_id_format check (id ~ '^[a-z0-9]{12}$'),
  constraint albums_artist_title_key unique (artist_id, title_key)
);

alter table public.albums enable row level security;
revoke all on public.albums from public, anon, authenticated;
grant select, insert, update, delete on public.albums to service_role;

alter table public.tracks
  add column if not exists album_id text references public.albums (id) on delete set null;

with first_credits as (
  select distinct on (track_id) track_id, artist_id
  from public.track_credits
  where role = 'main_artist'
  order by track_id, position, artist_id
),
album_rows as (
  select
    btrim(t.album) as title,
    lower(btrim(normalize(btrim(t.album), NFKC))) as title_key,
    first_credits.artist_id,
    lower(btrim(normalize(btrim(t.album), NFKC))) || '--' ||
      lower(btrim(normalize(t.artist, NFKC))) as legacy_slug
  from public.tracks t
  join first_credits on first_credits.track_id = t.id
  where t.album is not null and btrim(t.album) <> ''
),
grouped_albums as (
  select
    min(title) as title,
    title_key,
    artist_id,
    array_agg(distinct legacy_slug order by legacy_slug) as legacy_slugs
  from album_rows
  group by title_key, artist_id
)
insert into public.albums (title, title_key, artist_id, legacy_slugs)
select title, title_key, artist_id, legacy_slugs
from grouped_albums
on conflict (artist_id, title_key) do update
set legacy_slugs = (
  select array_agg(distinct alias order by alias)
  from unnest(public.albums.legacy_slugs || excluded.legacy_slugs) as aliases(alias)
);

create index if not exists albums_legacy_slugs_gin
  on public.albums using gin (legacy_slugs);

create index if not exists tracks_album_id_idx on public.tracks (album_id);

with first_credits as (
  select distinct on (track_id) track_id, artist_id
  from public.track_credits
  where role = 'main_artist'
  order by track_id, position, artist_id
)
update public.tracks t
set album_id = a.id
from first_credits, public.albums a
where first_credits.track_id = t.id
  and a.artist_id = first_credits.artist_id
  and a.title_key = lower(btrim(normalize(btrim(t.album), NFKC)))
  and t.album is not null
  and btrim(t.album) <> '';

create or replace function public.artists_sync_legacy_slugs() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  update public.artists a
  set legacy_slugs = (
    select array_agg(distinct alias order by alias)
    from unnest(
      coalesce(a.legacy_slugs, '{}'::text[]) ||
      array[new.id, new.key, lower(btrim(normalize(new.name, NFKC)))]
    ) as aliases(alias)
    where alias <> ''
  )
  where a.id = new.id;
  return new;
end
$$;

drop trigger if exists artists_sync_legacy_slugs_trg on public.artists;
create trigger artists_sync_legacy_slugs_trg
after insert or update of id, key, name on public.artists
for each row execute function public.artists_sync_legacy_slugs();

revoke all on function public.artists_sync_legacy_slugs() from public, anon, authenticated;
grant execute on function public.artists_sync_legacy_slugs() to service_role;

create or replace function public.tracks_sync_album() returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_artist_name text;
  v_artist_key text;
  v_artist_id text;
  v_title text;
  v_title_key text;
  v_legacy_slug text;
  v_album_id text;
begin
  if new.album is null or btrim(new.album) = '' then
    update public.tracks set album_id = null where id = new.id;
    return new;
  end if;

  v_artist_name := btrim(split_part(new.artist, ',', 1));
  if v_artist_name = '' then
    update public.tracks set album_id = null where id = new.id;
    return new;
  end if;

  v_artist_key := lower(btrim(normalize(v_artist_name, NFKC)));
  insert into public.artists (key, name)
  values (v_artist_key, v_artist_name)
  on conflict (key) do nothing;

  select id into v_artist_id
  from public.artists
  where key = v_artist_key;

  v_title := btrim(new.album);
  v_title_key := lower(btrim(normalize(v_title, NFKC)));
  v_legacy_slug := v_title_key || '--' || lower(btrim(normalize(new.artist, NFKC)));

  insert into public.albums (title, title_key, artist_id, legacy_slugs)
  values (v_title, v_title_key, v_artist_id, array[v_legacy_slug])
  on conflict (artist_id, title_key) do update
  set legacy_slugs = (
    select array_agg(distinct alias order by alias)
    from unnest(public.albums.legacy_slugs || excluded.legacy_slugs) as aliases(alias)
  )
  returning id into v_album_id;

  update public.tracks set album_id = v_album_id where id = new.id;
  return new;
end
$$;

drop trigger if exists tracks_sync_album_trg on public.tracks;
create trigger tracks_sync_album_trg
after insert or update of album, artist on public.tracks
for each row execute function public.tracks_sync_album();

revoke all on function public.tracks_sync_album() from public, anon, authenticated;
grant execute on function public.tracks_sync_album() to service_role;
