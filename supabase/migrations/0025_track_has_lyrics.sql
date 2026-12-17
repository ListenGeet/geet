alter table public.tracks
  add column if not exists has_lyrics boolean not null default false;

update public.tracks t
set has_lyrics = exists (
  select 1 from public.track_lyrics l where l.track_id = t.id
);

create or replace function public.track_lyrics_sync_has_lyrics() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    update public.tracks t
    set has_lyrics = exists (
      select 1 from public.track_lyrics l where l.track_id = old.track_id
    )
    where t.id = old.track_id;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.track_id is distinct from new.track_id then
    update public.tracks t
    set has_lyrics = exists (
      select 1 from public.track_lyrics l where l.track_id = old.track_id
    )
    where t.id = old.track_id;
  end if;

  update public.tracks t
  set has_lyrics = exists (
    select 1 from public.track_lyrics l where l.track_id = new.track_id
  )
  where t.id = new.track_id;
  return new;
end
$$;

drop trigger if exists track_lyrics_sync_has_lyrics_trg on public.track_lyrics;
create trigger track_lyrics_sync_has_lyrics_trg
after insert or update or delete on public.track_lyrics
for each row execute function public.track_lyrics_sync_has_lyrics();

revoke all on function public.track_lyrics_sync_has_lyrics() from public, anon, authenticated;
grant execute on function public.track_lyrics_sync_has_lyrics() to service_role;
