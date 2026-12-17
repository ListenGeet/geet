create extension if not exists pgcrypto with schema extensions;

create or replace function public.new_artist_id() returns text
language plpgsql volatile set search_path = public, extensions
as $$
declare
  alphabet constant text := 'abcdefghijklmnopqrstuvwxyz0123456789';
  bytes bytea := extensions.gen_random_bytes(12);
  result text := '';
  i int;
begin
  for i in 0..11 loop
    result := result || substr(alphabet, get_byte(bytes, i) % length(alphabet) + 1, 1);
  end loop;
  return result;
end
$$;

create table if not exists public.artists (
  id text primary key default public.new_artist_id(),
  key text unique not null,
  name text not null,
  created_at timestamptz not null default now(),
  constraint artists_id_format check (id ~ '^[a-z0-9]{12}$')
);

insert into public.artists (key, name)
select normalized.key, min(btrim(credit.name))
from public.tracks t
cross join lateral unnest(string_to_array(t.artist, ',')) as credit(name)
cross join lateral (
  select lower(btrim(normalize(credit.name, NFKC))) as key
) normalized
where normalized.key <> ''
group by normalized.key
on conflict (key) do nothing;

create or replace function public.tracks_sync_artists() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.artists (key, name)
  select lower(btrim(normalize(credit.name, NFKC))), btrim(credit.name)
  from unnest(string_to_array(new.artist, ',')) as credit(name)
  where btrim(credit.name) <> ''
  on conflict (key) do nothing;
  return new;
end
$$;

drop trigger if exists tracks_sync_artists_trg on public.tracks;
create trigger tracks_sync_artists_trg
after insert or update of artist on public.tracks
for each row execute function public.tracks_sync_artists();

alter table public.artists enable row level security;
revoke all on public.artists from public, anon, authenticated;
grant select, insert, update, delete on public.artists to service_role;
revoke all on function public.new_artist_id() from public, anon, authenticated;
grant execute on function public.new_artist_id() to service_role;
