-- Per-user read position and compact message summaries for the Friends screen.
create table if not exists public.conversation_reads (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id text not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
alter table public.conversation_reads enable row level security;
insert into public.conversation_reads (conversation_id, user_id, last_read_at)
select c.id, participant.user_id, now()
from public.conversations c
cross join lateral (values (c.user_a), (c.user_b)) as participant(user_id)
on conflict (conversation_id, user_id) do nothing;
drop policy if exists cr_read on public.conversation_reads;
drop policy if exists cr_write on public.conversation_reads;
create policy cr_read on public.conversation_reads for select to authenticated using (user_id = public.uid());
grant select on public.conversation_reads to authenticated;

create or replace function public.mark_conversation_read(p_conversation uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.uid() is null or not public.in_conversation(p_conversation, public.uid()) then
    raise exception 'not a conversation participant';
  end if;
  insert into conversation_reads (conversation_id, user_id, last_read_at)
  values (p_conversation, public.uid(), clock_timestamp())
  on conflict (conversation_id, user_id) do update
    set last_read_at = greatest(conversation_reads.last_read_at, excluded.last_read_at);
end $$;
revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

create or replace function public.friend_message_summaries()
returns table (
  friend_id text,
  conversation_id uuid,
  last_sender text,
  last_type text,
  last_body text,
  last_created_at timestamptz,
  unread_count bigint
)
language sql stable set search_path = public as $$
  select case when c.user_a = public.uid() then c.user_b else c.user_a end,
    c.id, latest.sender, latest.type, latest.body, latest.created_at, coalesce(unread.count, 0)::bigint
  from conversations c
  left join conversation_reads r on r.conversation_id = c.id and r.user_id = public.uid()
  left join lateral (
    select m.sender, m.type, m.body, m.created_at
    from messages m where m.conversation_id = c.id
    order by m.created_at desc, m.id desc limit 1
  ) latest on true
  left join lateral (
    select count(*) as count from messages m
    where m.conversation_id = c.id and m.sender <> public.uid()
      and m.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)
  ) unread on true
  where (c.user_a = public.uid() or c.user_b = public.uid())
    and public.are_friends(case when c.user_a = public.uid() then c.user_b else c.user_a end, public.uid())
$$;
revoke all on function public.friend_message_summaries() from public, anon;
grant execute on function public.friend_message_summaries() to authenticated;