-- Geet schema. Run once in Supabase Dashboard > SQL Editor (or `supabase db push`).
-- Auth: Clerk session tokens are accepted by Supabase (third-party auth). User id = JWT "sub" (text).

create extension if not exists pgcrypto;

create or replace function public.uid() returns text language sql stable as
$$ select nullif(auth.jwt() ->> 'sub', '') $$;

create or replace function public.server_now() returns timestamptz language sql stable as $$ select now() $$;

-- ───────── People
create table public.profiles (
  id text primary key,
  username text unique not null,
  display_name text not null,
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = public.uid() and role = 'admin') $$;

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester text not null references profiles(id) on delete cascade,
  addressee text not null references profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','blocked')),
  created_at timestamptz not null default now(),
  unique (requester, addressee),
  check (requester <> addressee)
);

create or replace function public.are_friends(a text, b text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from friendships where status = 'accepted'
   and ((requester = a and addressee = b) or (requester = b and addressee = a))) $$;

-- ───────── Music
create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  uploader text not null references profiles(id),
  title text not null,
  artist text not null default 'Unknown artist',
  album text not null default '',
  duration_s int not null default 0,
  cover_path text,
  status text not null default 'processing' check (status in ('processing','ready','failed','removed')),
  plays int not null default 0,
  created_at timestamptz not null default now()
);
create index tracks_search on tracks using gin (to_tsvector('simple', title || ' ' || artist || ' ' || album));
create index tracks_status_created on tracks (status, created_at desc);

create table public.track_files (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references tracks(id) on delete cascade,
  kind text not null check (kind in ('full','preview')),
  path text not null,
  bytes bigint not null default 0,
  codec text not null default 'aac',
  unique (track_id, kind)
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  owner text not null references profiles(id) on delete cascade,
  name text not null,
  cover_path text,
  share_code text unique not null default substr(md5(gen_random_uuid()::text), 1, 10),
  shared boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.playlist_tracks (
  playlist_id uuid not null references playlists(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  position int not null default 0,
  primary key (playlist_id, track_id)
);

create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  sender text not null references profiles(id) on delete cascade,
  recipient text not null references profiles(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  note text not null default '',
  seen boolean not null default false,
  created_at timestamptz not null default now()
);

-- ───────── Social + realtime
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a text not null references profiles(id) on delete cascade,
  user_b text not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table public.jams (
  id uuid primary key default gen_random_uuid(),
  host text not null references profiles(id) on delete cascade,
  name text not null default 'Jam',
  track_id uuid references tracks(id) on delete set null,
  is_playing boolean not null default false,
  position_ms int not null default 0,
  updated_at timestamptz not null default now(),
  ended boolean not null default false,
  created_at timestamptz not null default now()
);
create or replace function public.touch_jam() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
create trigger jams_touch before update on public.jams for each row execute function public.touch_jam();

create table public.jam_members (
  jam_id uuid not null references jams(id) on delete cascade,
  user_id text not null references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (jam_id, user_id)
);

create or replace function public.in_jam(j uuid, u text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from jams where id = j and host = u) or exists (select 1 from jam_members where jam_id = j and user_id = u) $$;


create or replace function public.can_join_jam(j uuid, u text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from jams x where x.id = j and not x.ended and (x.host = u or public.are_friends(x.host, u))) $$;

create table public.jam_queue (
  id uuid primary key default gen_random_uuid(),
  jam_id uuid not null references jams(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  position int not null default 0,
  added_by text not null references profiles(id),
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender text not null references profiles(id) on delete cascade,
  type text not null default 'text' check (type in ('text','track','jam')),
  body text not null default '',
  track_id uuid references tracks(id) on delete set null,
  jam_id uuid references jams(id) on delete set null,
  created_at timestamptz not null default now()
);
create index messages_conv on messages (conversation_id, created_at);

create table public.devices (
  id text primary key,
  user_id text not null references profiles(id) on delete cascade,
  name text not null,
  last_seen timestamptz not null default now()
);

-- ───────── Operations
create table public.promos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_url text not null,
  link_url text not null default '',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  active boolean not null default true,
  created_by text references profiles(id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references tracks(id) on delete cascade,
  reporter text not null references profiles(id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  handled_by text references profiles(id),
  created_at timestamptz not null default now()
);

-- Per-user daily counters (server-only, IST day)
create table public.usage_daily (
  user_id text not null,
  day date not null,
  full_plays int not null default 0,
  uploads int not null default 0,
  ai_requests int not null default 0,
  primary key (user_id, day)
);

create or replace function public.bump_usage(p_user text, p_field text, p_max int) returns int
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date; v int;
begin
  insert into usage_daily (user_id, day) values (p_user, d) on conflict do nothing;
  if p_field = 'full_plays' then
    update usage_daily set full_plays = full_plays + 1 where user_id = p_user and day = d and full_plays < p_max returning full_plays into v;
  elsif p_field = 'uploads' then
    update usage_daily set uploads = uploads + 1 where user_id = p_user and day = d and uploads < p_max returning uploads into v;
  elsif p_field = 'ai_requests' then
    update usage_daily set ai_requests = ai_requests + 1 where user_id = p_user and day = d and ai_requests < p_max returning ai_requests into v;
  else raise exception 'bad field';
  end if;
  return coalesce(v, -1);   -- -1 means limit reached
end $$;
revoke all on function public.bump_usage from public, anon, authenticated;

-- Conversation helper: only friends can open one.
create or replace function public.open_conversation(friend text) returns uuid
language plpgsql security definer set search_path = public as $$
declare me text := public.uid(); a text; b text; cid uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if not public.are_friends(me, friend) then raise exception 'not friends'; end if;
  a := least(me, friend); b := greatest(me, friend);
  insert into conversations (user_a, user_b) values (a, b) on conflict (user_a, user_b) do nothing;
  select id into cid from conversations where user_a = a and user_b = b;
  return cid;
end $$;

create or replace function public.in_conversation(c uuid, u text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from conversations where id = c and (user_a = u or user_b = u)) $$;

create or replace function public.conversation_peer(c uuid, u text) returns text language sql stable security definer set search_path = public as
$$ select case when user_a = u then user_b else user_a end from conversations where id = c $$;

-- ───────── Row-level security
alter table profiles enable row level security;
alter table friendships enable row level security;
alter table tracks enable row level security;
alter table track_files enable row level security;
alter table playlists enable row level security;
alter table playlist_tracks enable row level security;
alter table suggestions enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table jams enable row level security;
alter table jam_members enable row level security;
alter table jam_queue enable row level security;
alter table devices enable row level security;
alter table promos enable row level security;
alter table reports enable row level security;
alter table usage_daily enable row level security;
-- track_files and usage_daily: no policies = service role only.

-- profiles: any signed-in user can find others; users edit only themselves (role is not editable)
create policy profiles_read on profiles for select to authenticated using (true);
create policy profiles_update on profiles for update to authenticated using (id = public.uid()) with check (id = public.uid() and role = (select role from profiles where id = public.uid()));

-- friendships
create policy fr_read on friendships for select to authenticated using (requester = public.uid() or addressee = public.uid());
create policy fr_send on friendships for insert to authenticated with check (requester = public.uid() and status = 'pending'
  and not exists (select 1 from friendships f where f.requester = friendships.addressee and f.addressee = friendships.requester and f.status = 'blocked'));
create policy fr_respond on friendships for update to authenticated using (addressee = public.uid() or requester = public.uid())
  with check ((addressee = public.uid() and status in ('accepted','declined','blocked')) or (requester = public.uid() and status = 'blocked'));
create policy fr_delete on friendships for delete to authenticated using (requester = public.uid() or addressee = public.uid());

-- tracks: everyone (incl. guests) sees ready tracks; uploaders see/edit own; admins see all
create policy tracks_read on tracks for select to anon, authenticated using (status = 'ready' or uploader = public.uid() or public.is_admin());
create policy tracks_edit on tracks for update to authenticated using (uploader = public.uid() or public.is_admin()) with check (uploader = public.uid() or public.is_admin());

-- playlists
create policy pl_read on playlists for select to authenticated using (owner = public.uid() or shared);
create policy pl_write on playlists for all to authenticated using (owner = public.uid()) with check (owner = public.uid());
create policy plt_read on playlist_tracks for select to authenticated using (exists (select 1 from playlists p where p.id = playlist_id and (p.owner = public.uid() or p.shared)));
create policy plt_write on playlist_tracks for all to authenticated using (exists (select 1 from playlists p where p.id = playlist_id and p.owner = public.uid()))
  with check (exists (select 1 from playlists p where p.id = playlist_id and p.owner = public.uid()));

-- suggestions: friends only
create policy sg_read on suggestions for select to authenticated using (sender = public.uid() or recipient = public.uid());
create policy sg_send on suggestions for insert to authenticated with check (sender = public.uid() and public.are_friends(sender, recipient));
create policy sg_update on suggestions for update to authenticated using (recipient = public.uid()) with check (recipient = public.uid());

-- conversations + messages: accepted friends only (enforced here, not just in UI)
create policy cv_read on conversations for select to authenticated using (user_a = public.uid() or user_b = public.uid());
create policy msg_read on messages for select to authenticated using (public.in_conversation(conversation_id, public.uid()));
create policy msg_send on messages for insert to authenticated with check (
  sender = public.uid() and public.in_conversation(conversation_id, public.uid())
  and public.are_friends(public.uid(), public.conversation_peer(conversation_id, public.uid())));

-- jams
create policy jam_read on jams for select to authenticated using (public.in_jam(id, public.uid()) or host = public.uid());
create policy jam_make on jams for insert to authenticated with check (host = public.uid());
create policy jam_ctrl on jams for update to authenticated using (public.in_jam(id, public.uid())) with check (public.in_jam(id, public.uid()));
create policy jm_read on jam_members for select to authenticated using (public.in_jam(jam_id, public.uid()));
create policy jm_join on jam_members for insert to authenticated with check (user_id = public.uid() and public.can_join_jam(jam_id, public.uid()));
create policy jm_leave on jam_members for delete to authenticated using (user_id = public.uid());
create policy jq_read on jam_queue for select to authenticated using (public.in_jam(jam_id, public.uid()));
create policy jq_write on jam_queue for all to authenticated using (public.in_jam(jam_id, public.uid())) with check (public.in_jam(jam_id, public.uid()) and added_by = public.uid());

-- devices (friends can see each other's registered devices for remote play)
create policy dv_read on devices for select to authenticated using (user_id = public.uid() or public.are_friends(user_id, public.uid()));
create policy dv_write on devices for all to authenticated using (user_id = public.uid()) with check (user_id = public.uid());

-- promos
create policy promo_read on promos for select to anon, authenticated using (active and starts_at <= now() and (ends_at is null or ends_at > now()) or public.is_admin());
create policy promo_admin on promos for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- reports
create policy rp_send on reports for insert to authenticated with check (reporter = public.uid());
create policy rp_read on reports for select to authenticated using (reporter = public.uid() or public.is_admin());
create policy rp_admin on reports for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────── Realtime
alter publication supabase_realtime add table messages, friendships, suggestions;

-- ───────── Storage bucket (private; files are served through signed URLs)
insert into storage.buckets (id, name, public) values ('audio', 'audio', false) on conflict (id) do nothing;

create or replace function public.inc_plays(t uuid) returns void language sql security definer set search_path = public as
$$ update tracks set plays = plays + 1 where id = t $$;
revoke all on function public.inc_plays from public, anon, authenticated;
