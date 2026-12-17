begin;

create temporary table seo_test_tracks (
  label text primary key,
  track_id uuid not null
);

with inserted as (
  insert into public.tracks (title, artist, album, status)
  values
    ('SEO phase song', 'SEO Artist One, Guest One', 'SEO phase album', 'ready'),
    ('SEO phase song (live)', 'SEO Artist One, Guest Two', ' seo phase album ', 'ready'),
    ('SEO phase song', 'SEO Artist Two, Guest One', 'SEO phase album', 'ready')
  returning id, artist
)
insert into seo_test_tracks (label, track_id)
select case
  when artist = 'SEO Artist One, Guest One' then 'first'
  when artist = 'SEO Artist One, Guest Two' then 'second'
  else 'third'
end, id
from inserted;

select t.assert(
  (select count(*) = 3
    and count(distinct tracks.public_id) = 3
    and bool_and(tracks.public_id ~ '^[a-z0-9]{12}$')
   from seo_test_tracks refs
   join public.tracks tracks on tracks.id = refs.track_id),
  'tracks receive unique 12-character public ids'
);

select t.assert(
  (select count(distinct tracks.album_id) = 1
   from seo_test_tracks refs
   join public.tracks tracks on tracks.id = refs.track_id
   where refs.label in ('first', 'second')),
  'album grouping uses normalized title and first credited artist'
);

select t.assert(
  (select first_track.album_id is not null
      and first_track.album_id <> other_track.album_id
   from seo_test_tracks first_ref
   join public.tracks first_track on first_track.id = first_ref.track_id
   join seo_test_tracks other_ref on other_ref.label = 'third'
   join public.tracks other_track on other_track.id = other_ref.track_id
   where first_ref.label = 'first'),
  'same album title by different first credited artists creates separate albums'
);

select t.assert(
  (select albums.id ~ '^[a-z0-9]{12}$'
      and 'seo phase album--seo artist one, guest one' = any(albums.legacy_slugs)
   from seo_test_tracks refs
   join public.tracks tracks on tracks.id = refs.track_id
   join public.albums albums on albums.id = tracks.album_id
   where refs.label = 'first'),
  'albums receive short ids and preserve old album URL slugs'
);

select t.assert(
  (select artists.id = any(artists.legacy_slugs)
   from seo_test_tracks refs
   join public.tracks tracks on tracks.id = refs.track_id
   join public.artists artists
     on artists.key = 'seo artist one'
   where refs.label = 'first'),
  'artist legacy slugs retain the prior artist identifier'
);

rollback;
