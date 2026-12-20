create table if not exists public.mcp_clients (
  id uuid primary key default gen_random_uuid(),
  client_id text unique not null,
  client_name text not null,
  redirect_uris text[] not null,
  grant_types text[] not null default array['authorization_code','refresh_token'],
  response_types text[] not null default array['code'],
  token_endpoint_auth_method text not null default 'none',
  client_secret_hash text,
  scope text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.mcp_auth_requests (
  id text primary key,
  client_id text not null,
  redirect_uri text not null,
  code_challenge text not null,
  code_challenge_method text not null default 'S256',
  state text,
  scope text not null,
  resource text,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mcp_grants (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  client_id text not null,
  client_name text not null default '',
  scope text[] not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mcp_tokens (
  id uuid primary key default gen_random_uuid(),
  grant_id uuid references public.mcp_grants(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  token_type text not null check (token_type in ('access','refresh','pat')),
  token_hash text unique not null,
  scope text[] not null,
  name text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mcp_authorization_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text unique not null,
  grant_id uuid not null references public.mcp_grants(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  client_id text not null,
  redirect_uri text not null,
  code_challenge text not null,
  scope text[] not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mcp_audit_log (
  id bigint generated always as identity primary key,
  profile_id uuid,
  client_id text,
  event_name text not null,
  success boolean not null,
  created_at timestamptz not null default now()
);

alter table public.mcp_clients enable row level security;
alter table public.mcp_auth_requests enable row level security;
alter table public.mcp_grants enable row level security;
alter table public.mcp_tokens enable row level security;
alter table public.mcp_authorization_codes enable row level security;
alter table public.mcp_audit_log enable row level security;

drop policy if exists mcp_grants_own on public.mcp_grants;
create policy mcp_grants_own on public.mcp_grants for select to authenticated
  using (profile_id = (select public.uid()));
drop policy if exists mcp_tokens_own on public.mcp_tokens;
create policy mcp_tokens_own on public.mcp_tokens for select to authenticated
  using (profile_id = (select public.uid()));
drop policy if exists mcp_audit_own on public.mcp_audit_log;
create policy mcp_audit_own on public.mcp_audit_log for select to authenticated
  using (profile_id = (select public.uid()));

revoke all on public.mcp_clients, public.mcp_auth_requests, public.mcp_grants,
  public.mcp_tokens, public.mcp_authorization_codes, public.mcp_audit_log
  from public, anon, authenticated;
grant select on public.mcp_grants, public.mcp_tokens, public.mcp_audit_log to authenticated;
grant all on public.mcp_clients, public.mcp_auth_requests, public.mcp_grants,
  public.mcp_tokens, public.mcp_authorization_codes, public.mcp_audit_log
  to service_role;

create index if not exists mcp_tokens_hash_idx on public.mcp_tokens(token_hash);
create index if not exists mcp_grants_profile_idx on public.mcp_grants(profile_id);
create index if not exists mcp_audit_profile_idx on public.mcp_audit_log(profile_id, created_at desc);

create or replace function public.cleanup_mcp_expired() returns integer
language plpgsql security definer set search_path = public
as $$
declare
  deleted_count integer;
begin
  delete from public.mcp_auth_requests where expires_at < now() or consumed_at is not null;
  delete from public.mcp_authorization_codes where expires_at < now() or consumed_at is not null;
  delete from public.mcp_tokens where expires_at < now() or revoked_at is not null;
  get diagnostics deleted_count = row_count;
  return deleted_count;
end
$$;
revoke all on function public.cleanup_mcp_expired() from public, anon, authenticated;
grant execute on function public.cleanup_mcp_expired() to service_role;
