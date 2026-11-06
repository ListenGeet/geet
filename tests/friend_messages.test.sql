-- Assertions for 005_friend_message_summaries.sql.
create or replace function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(c, false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok - %', msg; end $$;

insert into profiles (id, username, display_name) values ('u2','u2','U2');
insert into friendships (requester, addressee, status) values ('u1','u2','accepted');
insert into conversations (id, user_a, user_b) values ('00000000-0000-0000-0000-0000000000c1','u1','u2');
insert into messages (conversation_id, sender, body, created_at) values
  ('00000000-0000-0000-0000-0000000000c1','u2','First incoming','2025-01-01 10:00:00+00'),
  ('00000000-0000-0000-0000-0000000000c1','u2','Unread incoming','2025-01-01 10:01:00+00'),
  ('00000000-0000-0000-0000-0000000000c1','u1','Latest outgoing','2025-01-01 10:02:00+00');
insert into conversation_reads (conversation_id, user_id, last_read_at)
values ('00000000-0000-0000-0000-0000000000c1','u1','2025-01-01 10:00:30+00');

select set_config('request.jwt.claim.sub', 'u1', false);
select pg_temp.ok((select unread_count = 1 from friend_message_summaries() where friend_id = 'u2'), 'unread count excludes messages at or before the read position');
select pg_temp.ok((select last_body = 'Latest outgoing' and last_sender = 'u1' from friend_message_summaries() where friend_id = 'u2'), 'summary returns the latest message and sender');
select mark_conversation_read('00000000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select unread_count = 0 from friend_message_summaries() where friend_id = 'u2'), 'marking a conversation read clears its unread count');

select set_config('request.jwt.claim.sub', 'u2', false);
select pg_temp.ok((select unread_count = 1 from friend_message_summaries() where friend_id = 'u1'), 'read positions are independent for each conversation participant');