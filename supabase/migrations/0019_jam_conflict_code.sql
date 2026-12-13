-- Return stale jam updates as HTTP 409 instead of SQLSTATE 40001.
do $$
declare f record;
begin
  for f in
    select p.oid from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('update_jam_state', 'advance_jam_queue')
  loop
    execute replace(pg_get_functiondef(f.oid), '''40001''', '''PT409''');
  end loop;
end $$;
-- Existing database connections are left undisturbed.