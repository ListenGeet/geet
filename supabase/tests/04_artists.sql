begin;

select t.assert(
  (select relrowsecurity from pg_class where oid = 'public.artists'::regclass)
    and not has_table_privilege('anon', 'public.artists', 'SELECT')
    and not has_table_privilege('authenticated', 'public.artists', 'SELECT')
    and has_table_privilege('service_role', 'public.artists', 'SELECT'),
  'artists are available to service_role only'
);

insert into public.tracks (id, title, artist, status) values
  ('10000000-0000-0000-0000-000000000001', 'Artist IDs', 'Gurmeet Singh, ＡＢＣ', 'ready');

select t.assert(
  (select count(*) = 2 from public.artists
   where key in ('gurmeet singh', 'abc')
     and id ~ '^[a-z0-9]{12}$'),
  'track credits create normalized artists with random-shaped ids'
);

select t.assert(
  (select count(*) = 1 from public.artists where key = 'gurmeet singh'),
  'artist keys remain unique across tracks'
);

rollback;
