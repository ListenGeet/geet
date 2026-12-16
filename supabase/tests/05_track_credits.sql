begin;

select t.assert(
  (select relrowsecurity from pg_class where oid = 'public.track_credits'::regclass)
    and not has_table_privilege('anon', 'public.track_credits', 'SELECT')
    and not has_table_privilege('authenticated', 'public.track_credits', 'SELECT')
    and has_table_privilege('service_role', 'public.track_credits', 'SELECT'),
  'track credits are available to service_role only'
);

insert into public.tracks (id, title, artist, status) values
  ('10000000-0000-0000-0000-000000000024', 'Credit sync', 'Credit Main, Credit Guest', 'ready');

select t.assert(
  (select count(*) = 2 from public.track_credits c
   join public.artists a on a.id = c.artist_id
   where c.track_id = '10000000-0000-0000-0000-000000000024'
     and c.role = 'main_artist'),
  'all comma-separated track artists receive main_artist credits'
);

update public.tracks
set artist = 'Renamed Credit Main'
where id = '10000000-0000-0000-0000-000000000024';

select t.assert(
  (select count(*) = 1 from public.track_credits c
   join public.artists a on a.id = c.artist_id
   where c.track_id = '10000000-0000-0000-0000-000000000024'
     and c.role = 'main_artist'
     and a.key = 'renamed credit main'),
  'changing track artists replaces the main_artist credit rows'
);

select t.assert(
  (select count(*) = 1 from public.track_credits c
   join public.artists a on a.id = c.artist_id
   where c.track_id = '10000000-0000-0000-0000-000000000024'
     and c.role = 'main_artist' and c.position = 0 and a.key = 'renamed credit main'),
  'main_artist credits retain their source order'
);

rollback;
