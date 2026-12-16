alter table public.artist_images
  add column if not exists source text not null default 'admin',
  add column if not exists source_url text,
  add column if not exists author text,
  add column if not exists license text,
  add column if not exists checked_at timestamptz;

do $$ begin
  alter table public.artist_images
    add constraint artist_images_source_check
    check (source in ('admin', 'wikimedia'));
exception when duplicate_object then null;
end $$;

create table if not exists public.artist_image_checks (
  artist_key text primary key,
  checked_at timestamptz not null default now(),
  status text not null
);
alter table public.artist_image_checks enable row level security;
revoke all on public.artist_image_checks from public, anon, authenticated;
grant select, insert, update, delete on public.artist_image_checks to service_role;
