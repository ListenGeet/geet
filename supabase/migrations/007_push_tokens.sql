create table if not exists public.push_tokens (
  user_id text not null references public.profiles(id) on delete cascade,
  token text primary key,
  platform text not null default 'android',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
-- service role only (no policies)