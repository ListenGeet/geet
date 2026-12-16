begin;

select t.assert(
  (select relrowsecurity from pg_class where oid = 'public.artist_images'::regclass)
    and (select relrowsecurity from pg_class where oid = 'public.artist_image_checks'::regclass),
  'artist image tables have row level security enabled'
);
select t.assert(
  not has_table_privilege('anon', 'public.artist_images', 'SELECT')
    and not has_table_privilege('authenticated', 'public.artist_images', 'SELECT')
    and not has_table_privilege('anon', 'public.artist_image_checks', 'SELECT')
    and not has_table_privilege('authenticated', 'public.artist_image_checks', 'SELECT')
    and has_table_privilege('service_role', 'public.artist_images', 'SELECT')
    and has_table_privilege('service_role', 'public.artist_image_checks', 'SELECT'),
  'artist image data is available only to service_role'
);
select t.assert(
  (select count(*) = 5 from information_schema.columns
   where table_schema = 'public' and table_name = 'artist_images'
     and column_name in ('source', 'source_url', 'author', 'license', 'checked_at')),
  'artist image provenance columns exist'
);
rollback;
