-- 008_retention.sql: daily housekeeping for bounded operational tables.
-- Safe to run more than once; the service role calls geet_housekeeping().
create or replace function public.geet_housekeeping()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  history_deleted int;
  rate_deleted int;
  jobs_deleted int;
begin
  delete from play_history where played_at < now() - interval '12 months';
  get diagnostics history_deleted = row_count;

  delete from rate_limits where window_start < now() - interval '1 day';
  get diagnostics rate_deleted = row_count;

  delete from upload_jobs where status in ('done', 'failed') and updated_at < now() - interval '14 days';
  get diagnostics jobs_deleted = row_count;

  return jsonb_build_object(
    'history_deleted', history_deleted,
    'rate_limits_deleted', rate_deleted,
    'upload_jobs_deleted', jobs_deleted
  );
end
$$;

revoke all on function public.geet_housekeeping() from public, anon, authenticated;
grant execute on function public.geet_housekeeping() to service_role;
