begin;

insert into public.tracks (id, title, artist, status) values
  ('10000000-0000-0000-0000-000000000025', 'Lyrics flag', 'Lyrics Artist', 'ready');

select t.assert(
  (select has_lyrics = false from public.tracks
   where id = '10000000-0000-0000-0000-000000000025'),
  'tracks without a lyrics row have has_lyrics=false'
);

insert into public.track_lyrics (track_id, plain, synced)
values ('10000000-0000-0000-0000-000000000025', 'Words', null);

select t.assert(
  (select has_lyrics from public.tracks
   where id = '10000000-0000-0000-0000-000000000025'),
  'inserting lyrics sets has_lyrics=true'
);

delete from public.track_lyrics
where track_id = '10000000-0000-0000-0000-000000000025';

select t.assert(
  (select has_lyrics = false from public.tracks
   where id = '10000000-0000-0000-0000-000000000025'),
  'deleting lyrics sets has_lyrics=false'
);

insert into public.track_lyrics (track_id, plain, synced)
values ('10000000-0000-0000-0000-000000000025', 'Words', null);
select public.remove_track('10000000-0000-0000-0000-000000000025', null);

select t.assert(
  (select has_lyrics = false from public.tracks
   where id = '10000000-0000-0000-0000-000000000025')
    and not exists (
      select 1 from public.track_lyrics
      where track_id = '10000000-0000-0000-0000-000000000025'
    ),
  'remove_track purges lyrics and clears has_lyrics'
);

rollback;
