-- 004_scale.sql: scale-up primitives. Safe to run more than once.
-- Adds: windowed rate limiter, egress accounting, async upload job queue, jam revision counter.
-- All new tables are service-role only (RLS on, no policies) except where noted.

-- ───────── 1. Rate limiter (fixed window, atomic, works across serverless instances)
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits int not null default 0
);
alter table public.rate_limits enable row level security;

-- Fixed window: every call counts. allowed = (hits in this window <= p_max). Blocked calls keep counting
-- but cannot extend the window, so the caller is unblocked exactly p_window_s after the window started.
create or replace function public.rate_hit(p_key text, p_window_s int, p_max int)
returns table (o_hits int, o_window_start timestamptz, o_allowed boolean)
language plpgsql security definer set search_path = public as $$
declare now_ts timestamptz := clock_timestamp();
begin
  -- RETURNING sees the row AFTER the update, so r.hits is already this call's count.
  return query
  insert into rate_limits as r (key, window_start, hits) values (p_key, now_ts, 1)
  on conflict (key) do update set
    window_start = case when r.window_start + make_interval(secs => p_window_s) <= now_ts then now_ts else r.window_start end,
    hits = case when r.window_start + make_interval(secs => p_window_s) <= now_ts then 1 else r.hits + 1 end
  returning r.hits, r.window_start, r.hits <= p_max;
end $$;
revoke all on function public.rate_hit from public, anon, authenticated;
grant execute on function public.rate_hit(text, int, int) to service_role;

-- Cleanup helper, called by the daily housekeeping job.
create or replace function public.rate_limits_gc() returns int language sql security definer set search_path = public as $$
  with d as (delete from rate_limits where window_start < now() - interval '1 day' returning 1) select count(*)::int from d $$;
revoke all on function public.rate_limits_gc from public, anon, authenticated;
grant execute on function public.rate_limits_gc() to service_role;

-- ───────── 2. Egress accounting (estimated from file sizes when a signed URL is issued)
create table if not exists public.egress_daily (
  day date not null,
  kind text not null check (kind in ('full','preview','cover','offline')),
  requests int not null default 0,
  bytes bigint not null default 0,
  primary key (day, kind)
);
alter table public.egress_daily enable row level security;

create or replace function public.add_egress(p_kind text, p_bytes bigint) returns void
language sql security definer set search_path = public as $$
  insert into egress_daily (day, kind, requests, bytes)
  values ((now() at time zone 'Asia/Kolkata')::date, p_kind, 1, greatest(p_bytes, 0))
  on conflict (day, kind) do update set requests = egress_daily.requests + 1, bytes = egress_daily.bytes + excluded.bytes $$;
revoke all on function public.add_egress from public, anon, authenticated;
grant execute on function public.add_egress(text, bigint) to service_role;

-- ───────── 3. Upload / transcode job queue
create table if not exists public.upload_jobs (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null unique references tracks(id) on delete cascade,
  uploader text not null,
  status text not null default 'queued' check (status in ('queued','running','done','failed')),
  attempts int not null default 0,
  max_attempts int not null default 3,
  run_after timestamptz not null default now(),
  locked_until timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists upload_jobs_ready on public.upload_jobs (status, run_after);
alter table public.upload_jobs enable row level security;

-- Atomically claim one runnable job. A 'running' job whose lease expired (crashed worker) is claimable again.
create or replace function public.claim_upload_job(p_lease_s int default 330)
returns setof public.upload_jobs language plpgsql security definer set search_path = public as $$
declare j upload_jobs;
begin
  select * into j from upload_jobs
   where (status = 'queued' and run_after <= now())
      or (status = 'running' and locked_until < now())
   order by run_after limit 1 for update skip locked;
  if not found then return; end if;
  if j.attempts >= j.max_attempts then
    update upload_jobs set status = 'failed', locked_until = null, updated_at = now(),
      last_error = coalesce(last_error, 'Gave up after repeated attempts') where id = j.id returning * into j;
    update tracks set status = 'failed' where id = j.track_id and status = 'processing';
    return next j; return;
  end if;
  update upload_jobs set status = 'running', attempts = attempts + 1,
    locked_until = now() + make_interval(secs => p_lease_s), updated_at = now()
   where id = j.id returning * into j;
  return next j;
end $$;
revoke all on function public.claim_upload_job from public, anon, authenticated;
grant execute on function public.claim_upload_job(int) to service_role;

-- ───────── 4. Jam revision counter: clients drop stale or out-of-order broadcasts
alter table public.jams add column if not exists rev bigint not null default 0;
create or replace function public.touch_jam() returns trigger language plpgsql as
$$ begin new.updated_at = now(); new.rev = old.rev + 1; return new; end $$;
