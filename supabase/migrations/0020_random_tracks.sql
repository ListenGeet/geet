create or replace function public.random_tracks(p_language text, p_limit int)
returns setof public.tracks
language sql volatile security definer set search_path = public
as $$
  select t.*
  from public.tracks t
  where t.status = 'ready'
    and (p_language is null or t.language = p_language)
  order by random()
  limit least(greatest(coalesce(p_limit, 1), 1), 100)
$$;

revoke all on function public.random_tracks(text, int) from public, anon, authenticated;
grant execute on function public.random_tracks(text, int) to service_role;
