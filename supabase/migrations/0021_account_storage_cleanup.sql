create table if not exists public.account_storage_cleanup (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  track_id uuid not null,
  paths text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.account_storage_cleanup enable row level security;
revoke all on public.account_storage_cleanup from public, anon, authenticated;
grant all on public.account_storage_cleanup to service_role;
