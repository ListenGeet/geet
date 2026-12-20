begin;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
  version text primary key,
  name text,
  statements text[]
);
create or replace function public.ci_applied_migrations()
returns setof text language sql security definer
set search_path = pg_catalog, public
as $$ select version from supabase_migrations.schema_migrations order by version $$;
create or replace function public.ci_apply_migration(p_version text, p_name text, p_sql text)
returns void language plpgsql security definer
set search_path = pg_catalog, public
as $$ begin
  if exists (select 1 from supabase_migrations.schema_migrations where version = p_version) then return; end if;
  execute p_sql;
  insert into supabase_migrations.schema_migrations(version, name, statements)
  values (p_version, p_name, array[p_sql]);
end $$;
revoke all on function public.ci_applied_migrations() from public, anon, authenticated;
grant execute on function public.ci_applied_migrations() to service_role;
revoke all on function public.ci_apply_migration(text, text, text) from public, anon, authenticated;
grant execute on function public.ci_apply_migration(text, text, text) to service_role;

select t.assert(
  to_regprocedure('public.ci_applied_migrations()') is not null,
  'applied migration function exists'
);
select t.assert(
  to_regprocedure('public.ci_apply_migration(text,text,text)') is not null,
  'apply migration function exists'
);
select t.assert(
  not has_function_privilege('anon', 'public.ci_applied_migrations()', 'execute'),
  'anon cannot call the applied migration function'
);
select t.assert(
  not has_function_privilege('authenticated', 'public.ci_apply_migration(text,text,text)', 'execute'),
  'authenticated cannot apply migrations'
);
rollback;
