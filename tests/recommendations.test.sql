-- Assertions for recommend_for_user / similar_tracks on synthetic data. Fails loudly (raise exception).
create or replace function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(c, false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok - %', msg; end $$;

insert into profiles (id, username, display_name, language, favorite_artists) values
 ('new','new','New', null, '{}'), ('cold','cold','Cold','punjabi','{Diljit}'),
 ('ret','ret','Ret', null, '{}'), ('o1','o1','O1',null,'{}'), ('o2','o2','O2',null,'{}'), ('fr','fr','Fr',null,'{}');

-- 12 ready tracks: 4 Diljit (album Roar), 3 Arijit, 3 Sidhu, 2 Unknown; plus one removed
insert into tracks (id, uploader, title, artist, album, status, plays, language, duration_s)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'o1', 't' || n,
  case when n <= 4 then 'Diljit' when n <= 7 then 'Arijit' when n <= 10 then 'Sidhu' else 'Unknown artist' end,
  case when n <= 4 then 'Roar' else '' end, 'ready', (13 - n) * 10,
  case when n <= 4 or n between 8 and 10 then 'punjabi' else 'hindi' end, 200
from generate_series(1, 12) n;
insert into tracks (id, uploader, title, artist, status) values ('00000000-0000-0000-0000-000000000099','o1','gone','Diljit','removed');

-- ───── cold start: brand-new user, no profile data
create temp table r_new as select * from recommend_for_user('new', 10);
select pg_temp.ok((select count(*) from r_new) > 0, 'cold start returns rows');
select pg_temp.ok(not exists (select 1 from r_new where track_id = '00000000-0000-0000-0000-000000000099'), 'removed tracks never recommended');
select pg_temp.ok((select reason from r_new order by score desc limit 1) = 'popular', 'cold start top pick labelled popular');
select pg_temp.ok((select max(c) from (select count(*) c from r_new join tracks t on t.id = track_id group by lower(t.artist)) q) <= 3, 'max 3 per artist (default)');
select pg_temp.ok((select count(*) from recommend_for_user('new', 100, 'discover', '{}', 1) r join tracks t on t.id=r.track_id where t.artist<>'Unknown artist') = 3, 'max_per_artist=1 gives one per artist (3 known artists)');
select pg_temp.ok(not exists (select 1 from recommend_for_user('new', 10, 'discover', array['00000000-0000-0000-0000-000000000001'::uuid]) where track_id='00000000-0000-0000-0000-000000000001'), 'p_exclude respected');

-- ───── cold start with onboarding language + artist
create temp table r_cold as select * from recommend_for_user('cold', 12, 'discover', '{}', 5);
select pg_temp.ok((select reason from r_cold where track_id='00000000-0000-0000-0000-000000000001') = 'artist', 'onboarding artist labelled artist');
select pg_temp.ok((select count(distinct reason) from r_cold) > 1, 'cold-start labels are not all the same');
select pg_temp.ok((select reason from r_cold where track_id='00000000-0000-0000-0000-000000000009') = 'language', 'language-only match labelled language');
select pg_temp.ok((select score from r_cold where track_id='00000000-0000-0000-0000-000000000008') > (select score from r_cold where track_id='00000000-0000-0000-0000-000000000005'), 'onboarding language boosts matching track');

-- ───── returning user: completes Arijit t5, t6 earlier; skips Sidhu t8 yesterday; just played t7
insert into play_history (user_id, track_id, played_at, outcome, listened_s, finished) values
 ('ret','00000000-0000-0000-0000-000000000005', now() - interval '10 days','completed',200,true),
 ('ret','00000000-0000-0000-0000-000000000006', now() - interval '9 days','completed',200,true),
 ('ret','00000000-0000-0000-0000-000000000006', now() - interval '8 days','completed',200,true),
 ('ret','00000000-0000-0000-0000-000000000008', now() - interval '1 day','skipped',5,true),
 ('ret','00000000-0000-0000-0000-000000000007', now() - interval '1 hour','completed',200,true);
create temp table r_ret as select * from recommend_for_user('ret', 12, 'discover', '{}', 5);
select pg_temp.ok((select reason from r_ret order by score desc limit 1) = 'artist', 'returning user: top reason is artist');
select pg_temp.ok((select score from r_ret where track_id='00000000-0000-0000-0000-000000000007') < (select score from r_ret where track_id='00000000-0000-0000-0000-000000000006'), 'just-played track pushed down');
select pg_temp.ok((select score from r_ret where track_id='00000000-0000-0000-0000-000000000008') < (select score from r_ret where track_id='00000000-0000-0000-0000-000000000009'), 'skipped track ranks below same-artist unskipped');
select pg_temp.ok((select track_id from recommend_for_user('ret', 1) ) in (select id from tracks where artist='Arijit'), 'liked artist leads');
select pg_temp.ok((select score from recommend_for_user('ret',12,'mix','{}',5) where track_id='00000000-0000-0000-0000-000000000006') > (select score from r_ret where track_id='00000000-0000-0000-0000-000000000006'), 'mix mode lifts familiar tracks');

-- ───── co-listening: o2 likes t5 + t11 → ret should get t11 labelled similar
insert into favorites (user_id, track_id) values ('o2','00000000-0000-0000-0000-000000000005'),('o2','00000000-0000-0000-0000-000000000011');
select pg_temp.ok((select reason from recommend_for_user('ret',12,'discover','{}',5) where track_id='00000000-0000-0000-0000-000000000011') in ('similar','popular'), 'co-listened track present');
select pg_temp.ok((select s from (select 1 s from recommend_for_user('ret',12,'discover','{}',5) where track_id='00000000-0000-0000-0000-000000000011') q) = 1, 'co-listened track returned');

-- ───── friends: fr is friend of new, favourites t12
insert into friendships (requester, addressee, status) values ('fr','new','accepted');
insert into favorites (user_id, track_id) values ('fr','00000000-0000-0000-0000-000000000012');
select pg_temp.ok((select reason from recommend_for_user('new',12,'discover','{}',5) where track_id='00000000-0000-0000-0000-000000000012') = 'friends', 'friend favourite labelled friends');

-- ───── similar_tracks
create temp table s_guest as select * from similar_tracks('00000000-0000-0000-0000-000000000001', null, 10, '{}', 10);
select pg_temp.ok((select count(*) from s_guest) > 0 and not exists (select 1 from s_guest where track_id='00000000-0000-0000-0000-000000000001'), 'similar (guest): rows, seed excluded');
select pg_temp.ok((select reason from s_guest order by score desc limit 1) = 'album', 'similar: same artist+album top, labelled album');
select pg_temp.ok((select reason from s_guest where track_id='00000000-0000-0000-0000-000000000005') <> 'album', 'similar: other artist not album');
select pg_temp.ok(not exists (select 1 from similar_tracks('00000000-0000-0000-0000-000000000001', null, 10, array['00000000-0000-0000-0000-000000000002'::uuid], 10) where track_id='00000000-0000-0000-0000-000000000002'), 'similar: exclude respected');
select pg_temp.ok((select count(*) from similar_tracks('00000000-0000-0000-0000-000000000001', null, 10, '{}', 1) r join tracks t on t.id=r.track_id where t.artist='Diljit') = 1, 'similar: max_per_artist respected');
select pg_temp.ok((select count(*) from similar_tracks('00000000-0000-0000-0000-000000000099', null, 5, '{}', 5)) = 0, 'similar: missing/removed seed returns nothing');
-- user skipped t2 recently → pushed down for signed-in user
insert into play_history (user_id, track_id, played_at, outcome, listened_s, finished) values ('ret','00000000-0000-0000-0000-000000000002', now() - interval '1 day','skipped',3,true);
select pg_temp.ok((select score from similar_tracks('00000000-0000-0000-0000-000000000001','ret',10,'{}',10) where track_id='00000000-0000-0000-0000-000000000002') < (select score from similar_tracks('00000000-0000-0000-0000-000000000001','ret',10,'{}',10) where track_id='00000000-0000-0000-0000-000000000003'), 'similar: skipped track pushed down');
-- sequence: o2 plays t1 then t10 within 2 minutes
insert into play_history (user_id, track_id, played_at, outcome, finished) values
 ('o2','00000000-0000-0000-0000-000000000001', now() - interval '5 days','completed',true),
 ('o2','00000000-0000-0000-0000-000000000010', now() - interval '5 days' + interval '3 minutes','completed',true);
select pg_temp.ok((select reason from similar_tracks('00000000-0000-0000-0000-000000000001', null, 10, '{}', 10) where track_id='00000000-0000-0000-0000-000000000010') in ('sequence','similar'), 'similar: sequence/co-listen signal labels t10');

-- ───── schema constraints (feedback tracking storage)
do $$ begin
  begin insert into play_history (user_id, track_id, outcome) values ('ret','00000000-0000-0000-0000-000000000001','bogus'); raise exception 'FAIL: bad outcome accepted';
  exception when check_violation then raise notice 'ok - invalid outcome rejected'; end;
end $$;
select pg_temp.ok((select has_function_privilege('anon','recommend_for_user(text,int,text,uuid[],int)','execute')) = false, 'anon cannot call recommend_for_user');
select pg_temp.ok((select has_function_privilege('service_role','similar_tracks(uuid,text,int,uuid[],int)','execute')), 'service_role can call similar_tracks');
