-- OPTIONAL baseline only. Run this manually once if all current migration files are already live.
-- It records existing migrations as applied; it does not execute migration SQL.
insert into supabase_migrations.schema_migrations(version, name, statements)
select version, name, '{}'::text[]
from (values
  ('0001','identity_and_people'),
  ('0002','email'),
  ('0003','catalogue'),
  ('0004','library'),
  ('0005','social'),
  ('0006','functions'),
  ('0007','rls'),
  ('0008','realtime'),
  ('0009','top_artists'),
  ('0010','upload_metadata'),
  ('0011','service_role_grants'),
  ('0012','catalogue_play_count'),
  ('0013','lyrics_source'),
  ('0014','phase4_library'),
  ('0015','phase5_social'),
  ('0016','join_jam_for_profile'),
  ('0017','phase6_ai'),
  ('0018','artist_credits_and_images'),
  ('0019','jam_conflict_code'),
  ('0020','random_tracks'),
  ('0021','account_storage_cleanup'),
  ('0022','wikimedia_artist_images'),
  ('0023','random_artist_ids'),
  ('0024','track_credits'),
  ('0025','track_has_lyrics'),
  ('0026','site_wide_seo_catalogue')
) as baseline(version, name)
on conflict (version) do nothing;
