-- Assertions for 004_scale.sql: rate limiter, upload job queue, jam revision. Fails loudly.
create or replace function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(c, false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok - %', msg; end $$;

-- ───── rate_hit: 3 allowed, then blocked; independent keys; window reset
select pg_temp.ok((select o_allowed from rate_hit('k1', 60, 3)), 'hit 1 allowed');
select pg_temp.ok((select o_allowed from rate_hit('k1', 60, 3)), 'hit 2 allowed');
select pg_temp.ok((select o_allowed from rate_hit('k1', 60, 3)), 'hit 3 allowed (at the limit)');
select pg_temp.ok(not (select o_allowed from rate_hit('k1', 60, 3)), 'hit 4 blocked');
select pg_temp.ok((select o_hits from rate_hit('k1', 60, 3)) = 5, 'blocked calls still counted');
select pg_temp.ok((select o_allowed from rate_hit('k2', 60, 3)), 'other key unaffected');
update rate_limits set window_start = now() - interval '61 seconds' where key = 'k1';
select pg_temp.ok((select o_allowed and o_hits = 1 from rate_hit('k1', 60, 3)), 'window expiry resets the count');
update rate_limits set window_start = now() - interval '2 days' where key = 'k2';
select pg_temp.ok(rate_limits_gc() = 1, 'gc removes expired windows only');

-- ───── egress accounting
select add_egress('full', 3000000); select add_egress('full', 3000000); select add_egress('preview', 500000);
select pg_temp.ok((select bytes from egress_daily where kind = 'full') = 6000000 and (select requests from egress_daily where kind = 'full') = 2, 'egress sums per kind per day');

-- ───── job queue
insert into profiles (id, username, display_name) values ('u1','u1','U1');
insert into tracks (id, uploader, title, status) values
 ('00000000-0000-0000-0000-0000000000a1','u1','a','processing'), ('00000000-0000-0000-0000-0000000000a2','u1','b','processing');
insert into upload_jobs (track_id, uploader) values ('00000000-0000-0000-0000-0000000000a1','u1'), ('00000000-0000-0000-0000-0000000000a2','u1');
create temp table c1 as select * from claim_upload_job(300);
create temp table c2 as select * from claim_upload_job(300);
select pg_temp.ok((select count(*) from c1) = 1 and (select count(*) from c2) = 1 and (select id from c1) <> (select id from c2), 'two claims get two different jobs');
select pg_temp.ok((select attempts from c1) = 1 and (select status from c1) = 'running', 'claim marks running and counts the attempt');
select pg_temp.ok((select count(*) from claim_upload_job(300)) = 0, 'nothing left to claim while both leases are valid');
-- worker 1 crashes: lease expires -> claimable again
update upload_jobs set locked_until = now() - interval '1 second' where id = (select id from c1);
create temp table c3 as select * from claim_upload_job(300);
select pg_temp.ok((select id from c3) = (select id from c1) and (select attempts from c3) = 2, 'expired lease is reclaimed with attempts + 1');
-- backoff: a queued job in the future is not claimable
update upload_jobs set status = 'queued', locked_until = null, run_after = now() + interval '1 minute' where id = (select id from c3);
select pg_temp.ok((select count(*) from claim_upload_job(300)) = 0, 'job waiting out its backoff is not claimed');
-- exhausted attempts: claim gives up, fails the job and the track
update upload_jobs set status = 'running', locked_until = now() - interval '1 second', attempts = max_attempts where id = (select id from c3);
create temp table c4 as select * from claim_upload_job(300);
select pg_temp.ok((select status from c4) = 'failed', 'exhausted job is marked failed');
select pg_temp.ok((select status from tracks where id = (select track_id from c4)) = 'failed', 'its track is marked failed');
select pg_temp.ok((select count(*) from claim_upload_job(300)) = 0, 'failed jobs are never claimed again');
-- uniqueness: one job per track
do $$ begin insert into upload_jobs (track_id, uploader) values ('00000000-0000-0000-0000-0000000000a2','u1'); raise exception 'FAIL: duplicate job allowed'; exception when unique_violation then null; end $$;

-- ───── jam rev
insert into jams (id, host) values ('00000000-0000-0000-0000-0000000000b1','u1');
select pg_temp.ok((select rev from jams) = 0, 'new jam starts at rev 0');
update jams set is_playing = true; update jams set position_ms = 5000;
select pg_temp.ok((select rev from jams) = 2, 'each update bumps rev by one');
