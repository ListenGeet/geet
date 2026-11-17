-- Auth linking: accept both Clerk and Firebase identities, link by verified email.
-- Additive only. Safe to re-run.

create extension if not exists pgcrypto;

-- Profile gains verified email for linking/merge and admin promotion.
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists email_verified boolean not null default false;

create table if not exists public.identities (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('clerk','firebase')),
  provider_uid text not null,
  email text,
  email_verified boolean not null default false,
  profile_id text not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (provider, provider_uid)
);
create index if not exists identities_email_idx on public.identities (lower(email)) where email is not null;
create index if not exists identities_profile_idx on public.identities (profile_id);

alter table public.identities enable row level security;
-- service role only (no policies).

-- Offset lookups: which canonical profile should a provider uid use.
create or replace function public.profile_for_provider(p text, u text) returns text
language sql stable security definer set search_path = public as
$$
  select profile_id from public.identities where provider = p and provider_uid = u limit 1
$$;

-- Best-effort transfer of ownership from one profile id to another (used when linking
-- a newly arrived provider to an earlier profile that must remain canonical).
create or replace function public.transfer_profile(old_id text, new_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if old_id is null or new_id is null or old_id = new_id then return; end if;
  update public.tracks set uploader = new_id where uploader = old_id;
  update public.playlists set owner = new_id where owner = old_id;
  update public.suggestions set sender = new_id where sender = old_id;
  update public.suggestions set recipient = new_id where recipient = old_id;
  update public.messages set sender = new_id where sender = old_id;
  update public.jams set host = new_id where host = old_id;
  update public.jam_members set user_id = new_id where user_id = old_id;
  update public.jam_queue set added_by = new_id where added_by = old_id;
  update public.devices set user_id = new_id where user_id = old_id;
  update public.reports set reporter = new_id where reporter = old_id;
  -- friendships: update endpoints, drop rows that would violate the unique pair or self-link
  update public.friendships set requester = new_id
    where requester = old_id and addressee <> new_id
      and not exists (select 1 from public.friendships f where f.requester = new_id and f.addressee = public.friendships.addressee);
  delete from public.friendships where requester = old_id;
  update public.friendships set addressee = new_id
    where addressee = old_id and requester <> new_id
      and not exists (select 1 from public.friendships f where f.requester = public.friendships.requester and f.addressee = new_id);
  delete from public.friendships where addressee = old_id;
  -- conversations: reroute endpoints, drop conflicting unique pairs
  update public.conversations set user_a = new_id
    where user_a = old_id and user_b <> new_id
      and not exists (select 1 from public.conversations c where c.user_a = new_id and c.user_b = public.conversations.user_b);
  delete from public.conversations where user_a = old_id or user_b = old_id;
  update public.conversations set user_b = new_id
    where user_b = old_id and user_a <> new_id
      and not exists (select 1 from public.conversations c where c.user_a = public.conversations.user_a and c.user_b = new_id);
  -- usage + favorites + history tables if present
  begin
    update public.usage_daily set user_id = new_id where user_id = old_id
      on conflict (user_id, day) do nothing;
  exception when others then null; end;
  begin
    update public.favorites set user_id = new_id where user_id = old_id
      on conflict (user_id, track_id) do nothing;
  exception when others then null; end;
  begin
    update public.play_history set user_id = new_id where user_id = old_id;
  exception when others then null; end;
  -- identities: repoint to the canonical profile
  update public.identities set profile_id = new_id where profile_id = old_id;
  -- remove the old profile row
  delete from public.profiles where id = old_id;
end $$;