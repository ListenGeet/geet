-- Geet migration 003: recommendations (hybrid scoring in Postgres).
-- Run once in Supabase Dashboard > SQL Editor, AFTER 001 and 002. Safe to re-run.
--
-- What this adds
--   1. Skip / completion tracking on play_history (listened_s, outcome, finished).
--   2. tracks.language (+ where it came from) so the onboarding language can be matched.
--   3. playlists.kind / generated_on so the auto-created "Daily Mix" is a normal playlist.
--   4. recommend_for_user()  -> "Made for you", "Daily Mix"
--      similar_tracks()      -> "Because you played X", "Similar songs", auto-queue
--   Both functions are server-only (service role). The API routes check who is asking first.

-- ───────── 1. Skip / completion signals
alter table public.play_history add column if not exists listened_s int not null default 0;
alter table public.play_history add column if not exists outcome text not null default 'played';
alter table public.play_history add column if not exists finished boolean not null default false;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'play_history_outcome_check') then
    alter table public.play_history add constraint play_history_outcome_check check (outcome in ('played', 'completed', 'partial', 'skipped'));
  end if;
end $$;
-- 'played' = the old rows and plays still in progress (counted as a mild positive).
create index if not exists play_history_track on public.play_history (track_id);

-- ───────── 2. Language of each song (detected, see src/lib/language.ts)
alter table public.tracks add column if not exists language text;
alter table public.tracks add column if not exists language_source text;
alter table public.tracks add column if not exists language_checked_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'tracks_language_source_check') then
    alter table public.tracks add constraint tracks_language_source_check check (language_source is null or language_source in ('script', 'lyrics', 'ai', 'manual'));
  end if;
end $$;
create index if not exists tracks_language on public.tracks (language) where status = 'ready';

-- ───────── 3. Daily Mix is an ordinary playlist with kind = 'daily_mix' (one per person, rebuilt once a day)
alter table public.playlists add column if not exists kind text not null default 'user';
alter table public.playlists add column if not exists generated_on date;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'playlists_kind_check') then
    alter table public.playlists add constraint playlists_kind_check check (kind in ('user', 'daily_mix'));
  end if;
end $$;
create unique index if not exists playlists_one_daily_mix on public.playlists (owner) where kind = 'daily_mix';

-- ───────── 4. Helpers
-- Time of day in India (the app already resets daily limits at midnight IST).
create or replace function public.rec_bucket(ts timestamptz) returns text language sql stable as $$
  select case
    when extract(hour from ts at time zone 'Asia/Kolkata') between 5 and 11 then 'morning'
    when extract(hour from ts at time zone 'Asia/Kolkata') between 12 and 16 then 'afternoon'
    when extract(hour from ts at time zone 'Asia/Kolkata') between 17 and 21 then 'evening'
    else 'night' end
$$;

-- Saturating curve: maps any weight to (-1, 1) so one binge cannot drown every other signal.
create or replace function public.rec_squash(x double precision, k double precision) returns double precision
language sql immutable as $$ select x / (abs(x) + k) $$;

-- ───────── 5. "Made for you": score every ready song for one person
--
-- Signals, per song (weights are the multipliers in the "scored" step):
--   artist   1.00  how much you like the artist (plays, favourites, playlist adds, onboarding artists; skips count against it)
--   album    0.35  same, for the album
--   language 0.70  share of your listening in the song's language (the onboarding language counts as a head start)
--   similar  0.80  people who liked your songs also liked this song (item-item co-occurrence, cosine-normalised)
--   friends  0.55  your accepted friends favourited or finished it recently
--   time     0.35  this artist is something you play at this time of day (morning / afternoon / evening / night, IST)
--   popular  0.25  log-scaled plays (this alone ranks a brand-new account)
--   new      0.10  added in the last 14 days
--   self     0.60  (mode 'mix' only) songs you already love
--   penalty        played in the last hours / days, skipped in the last 30 days
-- Plays fade with a 21-day half-life, favourites with 90 days. A day-stable jitter (max 0.08) shuffles near-ties
-- so the lists change from day to day without jumping around within a day.
create or replace function public.recommend_for_user(
  p_user text,
  p_limit int default 30,
  p_mode text default 'discover',          -- 'discover' (Made for you) or 'mix' (Daily Mix: familiar songs allowed)
  p_exclude uuid[] default '{}',
  p_max_per_artist int default 3
) returns table (track_id uuid, score double precision, reason text)
language sql stable security definer set search_path = public as $$
with
cur as (select public.rec_bucket(now()) as bucket),
me as (select language, coalesce(favorite_artists, '{}') as artists from profiles where id = p_user),

-- everything this person did, as weighted events
ev as (
  select h.track_id,
         (case h.outcome when 'completed' then 1.0 when 'partial' then 0.6 when 'skipped' then -0.8 else 0.7 end)
           * exp(-0.033 * extract(epoch from now() - h.played_at) / 86400.0) as w,
         public.rec_bucket(h.played_at) as bucket, h.played_at as at, h.outcome as kind
  from play_history h
  where h.user_id = p_user and h.played_at > now() - interval '120 days'
  union all
  select f.track_id, 3.0 * exp(-0.0077 * extract(epoch from now() - f.created_at) / 86400.0), null::text, f.created_at, 'fav'
  from favorites f where f.user_id = p_user
  union all
  -- playlist adds count, but never the generated Daily Mix (that would feed on itself)
  select pt.track_id, 1.0, null::text, now(), 'playlist'
  from playlist_tracks pt join playlists pl on pl.id = pt.playlist_id
  where pl.owner = p_user and pl.kind = 'user'
),
evt as (select e.*, t.artist, t.album, t.language from ev e join tracks t on t.id = e.track_id),

my_track as (
  select track_id, sum(w) as w,
         max(at) filter (where kind in ('completed', 'partial', 'played')) as last_play,
         max(at) filter (where kind = 'skipped') as last_skip
  from ev group by track_id
),
my_artist as (
  select a, sum(w) as w,
         sum(w) filter (where w > 0) as w_pos,
         sum(w) filter (where w > 0 and bucket = (select bucket from cur)) as w_now
  from (
    select lower(trim(artist)) as a, w, bucket from evt
    union all
    select lower(trim(x)), 2.5, null::text from me, unnest(me.artists) as x      -- onboarding artists
  ) s group by a
),
my_album as (
  select lower(trim(album)) as al, lower(trim(artist)) as a, sum(w) as w
  from evt where trim(album) <> '' group by 1, 2
),
my_lang as (
  select lang, greatest(sum(w), 0) as w from (
    select lower(language) as lang, w from evt where language is not null
    union all
    select lower(language), 3.0 from me where language is not null and lower(language) <> 'other'   -- onboarding language
  ) s group by lang
),
lang_tot as (select nullif(sum(w), 0) as t from my_lang),

-- what everyone liked (for "people who liked your songs also liked ...")
pos as (
  select user_id, track_id from favorites
  union select user_id, track_id from play_history where outcome <> 'skipped'
  union select pl.owner, pt.track_id from playlist_tracks pt join playlists pl on pl.id = pt.playlist_id where pl.kind = 'user'
),
deg as (select track_id, count(*)::double precision as n from pos group by track_id),
my_seeds as (select track_id, public.rec_squash(w, 2) as wn from my_track where w > 0.5 order by w desc limit 30),
cooc as (
  select b.track_id, sum(ms.wn / sqrt(ds.n * dc.n)) as s
  from my_seeds ms
  join pos a on a.track_id = ms.track_id and a.user_id <> p_user
  join pos b on b.user_id = a.user_id and b.track_id <> a.track_id
  join deg ds on ds.track_id = ms.track_id
  join deg dc on dc.track_id = b.track_id
  group by b.track_id
),

-- what accepted friends have been enjoying lately (used only as a score, never shown by name)
friends as (
  select case when requester = p_user then addressee else requester end as f
  from friendships where status = 'accepted' and p_user in (requester, addressee)
),
fr_raw as (
  select fa.user_id, fa.track_id, 1.0 as wf from favorites fa
  where fa.user_id in (select f from friends) and fa.created_at > now() - interval '60 days'
  union all
  select h.user_id, h.track_id, 0.6 from play_history h
  where h.user_id in (select f from friends) and h.outcome in ('completed', 'partial') and h.played_at > now() - interval '30 days'
),
fr as (select track_id, sum(wf) as s from (select user_id, track_id, max(wf) as wf from fr_raw group by 1, 2) q group by track_id),

maxp as (select greatest(max(plays), 1)::double precision as m from tracks where status = 'ready'),

comp as (
  select t.id, lower(trim(t.artist)) as a,
         case when lower(trim(t.artist)) in ('', 'unknown artist') then 0 else coalesce(public.rec_squash(ma.w, 3), 0) end as c_art,
         case when trim(t.album) <> '' and lower(trim(t.artist)) not in ('', 'unknown artist') then coalesce(public.rec_squash(mb.w, 4), 0) else 0 end as c_alb,
         coalesce(ml.w / lt.t, 0) as c_lang,
         coalesce(public.rec_squash(co.s, 0.5), 0) as c_cooc,
         coalesce(public.rec_squash(fr.s, 1.5), 0) as c_fr,
         case when coalesce(ma.w_pos, 0) > 0
              then greatest(coalesce(ma.w_now, 0) / ma.w_pos * least(1, ma.w_pos / 3) - 0.25, 0) * 4.0 / 3.0 else 0 end as c_tod,
         ln(1 + t.plays) / ln(1 + mp.m) as c_pop,
         case when t.created_at > now() - interval '14 days' then 1.0 else 0 end as c_new,
         coalesce(public.rec_squash(mt.w, 1.5), 0) as c_self,
         mt.last_play, mt.last_skip
  from tracks t
  cross join maxp mp
  cross join lang_tot lt
  left join my_artist ma on ma.a = lower(trim(t.artist))
  left join my_album mb on mb.al = lower(trim(t.album)) and mb.a = lower(trim(t.artist))
  left join my_lang ml on ml.lang = lower(t.language)
  left join cooc co on co.track_id = t.id
  left join fr on fr.track_id = t.id
  left join my_track mt on mt.track_id = t.id
  where t.status = 'ready' and not (t.id = any(p_exclude))
),
scored as (
  select id, a,
    1.00 * c_art as s_art, 0.35 * c_alb as s_alb, 0.70 * c_lang as s_lang, 0.80 * c_cooc as s_cooc,
    0.55 * c_fr as s_fr, 0.35 * c_tod as s_tod, 0.25 * c_pop as s_pop,
    (0.10 * c_new
      + case when p_mode = 'mix' then 0.60 * greatest(c_self, 0) else 0 end
      + least(c_self, 0)
      - (case when last_play > now() - interval '3 hours' then 1.2
              when last_play > now() - interval '2 days' then (case when p_mode = 'mix' then 0.2 else 0.9 end)
              when last_play > now() - interval '14 days' then (case when p_mode = 'mix' then 0 else 0.35 end)
              else 0 end)
      - (case when last_skip > now() - interval '30 days' then 0.5 else 0 end)
      + (hashtextextended(id::text || p_user || to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD'), 0) & 1023) / 1023.0 * 0.08
    ) as s_rest
  from comp
),
final as (
  select id, a,
    s_art + s_alb + s_lang + s_cooc + s_fr + s_tod + s_pop + s_rest as total,
    -- The label names the most specific signal that really contributed. Language is broad (it matches most of the
    -- catalogue), so it is only used when nothing more specific explains the pick, then popularity.
    case
      when s_art  > 0.20 and s_art  >= greatest(s_alb, s_cooc, s_fr, s_tod) then 'artist'
      when s_cooc > 0.15 and s_cooc >= greatest(s_alb, s_fr, s_tod)         then 'similar'
      when s_fr   > 0.15 and s_fr   >= greatest(s_alb, s_tod)               then 'friends'
      when s_alb  > 0.10 and s_alb  >= s_tod                                then 'album'
      when s_tod  > 0.10                                                    then 'time'
      when s_lang > 0.20                                                    then 'language'
      else 'popular' end as reason
  from scored
),
ranked as (
  select f.*, row_number() over (
    partition by case when f.a in ('', 'unknown artist') then f.id::text else f.a end order by f.total desc) as rn
  from final f
)
select r.id as track_id, r.total::double precision as score, r.reason
from ranked r
where r.rn <= greatest(p_max_per_artist, 1)
order by r.total desc
limit least(greatest(p_limit, 1), 100)
$$;

-- ───────── 6. "Similar songs": what to play after this one
--   same artist 1.0, same album 0.7, same language 0.5, people-who-liked-this-also-liked 1.0,
--   played right after it by other listeners 0.9, artists you already like 0.3, popularity 0.15.
--   For a signed-in person: songs they skipped in the last 30 days and songs they just heard are pushed down.
create or replace function public.similar_tracks(
  p_track uuid,
  p_user text default null,
  p_limit int default 12,
  p_exclude uuid[] default '{}',
  p_max_per_artist int default 4
) returns table (track_id uuid, score double precision, reason text)
language sql stable security definer set search_path = public as $$
with
seed as (select id, lower(trim(artist)) as a, lower(trim(album)) as al, lower(language) as lang from tracks where id = p_track and status = 'ready'),
pos as (
  select user_id, track_id from favorites
  union select user_id, track_id from play_history where outcome <> 'skipped'
  union select pl.owner, pt.track_id from playlist_tracks pt join playlists pl on pl.id = pt.playlist_id where pl.kind = 'user'
),
deg as (select track_id, count(*)::double precision as n from pos group by track_id),
cooc as (
  select b.track_id, sum(1.0 / sqrt(ds.n * dc.n)) as s
  from pos a
  join pos b on b.user_id = a.user_id and b.track_id <> a.track_id
  join deg ds on ds.track_id = a.track_id
  join deg dc on dc.track_id = b.track_id
  where a.track_id = p_track
  group by b.track_id
),
seq_raw as (
  select h.track_id as from_t, lead(h.track_id) over w as to_t, lead(h.played_at) over w - h.played_at as gap, h.outcome
  from play_history h
  where h.user_id in (select user_id from play_history where track_id = p_track)
    and h.played_at > now() - interval '180 days'
  window w as (partition by h.user_id order by h.played_at)
),
seq as (
  select to_t as track_id, count(*)::double precision as n
  from seq_raw
  where from_t = p_track and to_t is not null and to_t <> p_track and gap < interval '15 minutes' and outcome <> 'skipped'
  group by to_t
),
liked_art as (
  select distinct lower(trim(t.artist)) as a
  from tracks t
  join (
    select track_id from favorites where user_id = p_user
    union select track_id from play_history where user_id = p_user and outcome = 'completed' and played_at > now() - interval '60 days'
  ) l on l.track_id = t.id
),
mine as (
  select track_id,
         max(played_at) filter (where outcome = 'skipped') as last_skip,
         max(played_at) filter (where outcome <> 'skipped') as last_play
  from play_history where user_id = p_user and played_at > now() - interval '30 days' group by track_id
),
maxp as (select greatest(max(plays), 1)::double precision as m from tracks where status = 'ready'),
comp as (
  select t.id, lower(trim(t.artist)) as a,
    case when lower(trim(t.artist)) = s.a and s.a not in ('', 'unknown artist') then 1.0 else 0 end as c_art,
    case when trim(t.album) <> '' and lower(trim(t.album)) = s.al and lower(trim(t.artist)) = s.a then 1.0 else 0 end as c_alb,
    case when t.language is not null and lower(t.language) = s.lang then 1.0 else 0 end as c_lang,
    coalesce(public.rec_squash(co.s, 0.5), 0) as c_cooc,
    coalesce(public.rec_squash(sq.n, 1), 0) as c_seq,
    case when la.a is not null then 1.0 else 0 end as c_liked,
    ln(1 + t.plays) / ln(1 + mp.m) as c_pop,
    m.last_skip, m.last_play
  from tracks t
  cross join seed s cross join maxp mp
  left join cooc co on co.track_id = t.id
  left join seq sq on sq.track_id = t.id
  left join liked_art la on la.a = lower(trim(t.artist))
  left join mine m on m.track_id = t.id
  where t.status = 'ready' and t.id <> p_track and not (t.id = any(p_exclude))
),
scored as (
  select id, a,
    1.00 * c_art as s_art, 0.70 * c_alb as s_alb, 0.50 * c_lang as s_lang, 1.00 * c_cooc as s_cooc, 0.90 * c_seq as s_seq,
    (0.30 * c_liked + 0.15 * c_pop
      - (case when last_skip > now() - interval '30 days' then 1.0 else 0 end)
      - (case when last_play > now() - interval '6 hours' then 0.7 else 0 end)
      + (hashtextextended(id::text || coalesce(p_user, '') || to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD'), 0) & 1023) / 1023.0 * 0.06
    ) as s_rest
  from comp
),
final as (
  select id, a, s_art + s_alb + s_lang + s_cooc + s_seq + s_rest as total,
    case
      when s_seq  > 0.2 and s_seq >= greatest(s_art, s_alb, s_cooc) then 'sequence'
      when s_cooc > 0.2 and s_cooc >= greatest(s_art, s_alb) then 'similar'
      when s_art > 0 and s_alb > 0 then 'album'
      when s_art > 0 then 'artist'
      when s_lang > 0 then 'language'
      else 'popular' end as reason
  from scored
),
ranked as (
  select f.*, row_number() over (
    partition by case when f.a in ('', 'unknown artist') then f.id::text else f.a end order by f.total desc) as rn
  from final f
)
select r.id as track_id, r.total::double precision as score, r.reason
from ranked r
where r.rn <= greatest(p_max_per_artist, 1)
order by r.total desc
limit least(greatest(p_limit, 1), 50)
$$;

revoke all on function public.recommend_for_user(text, int, text, uuid[], int) from public, anon, authenticated;
revoke all on function public.similar_tracks(uuid, text, int, uuid[], int) from public, anon, authenticated;
grant execute on function public.recommend_for_user(text, int, text, uuid[], int) to service_role;
grant execute on function public.similar_tracks(uuid, text, int, uuid[], int) to service_role;
