-- Homepage session counter and the "Yesterday's sessions" page.

begin;

-- Aggregate only: every logged session that was not deleted.
create or replace function public.get_website_session_count()
returns integer
language sql
stable security definer
set search_path to 'public'
as $function$
  select count(*)::int from public.surf_sessions where deleted_at is null;
$function$;

-- Every "Everyone" session posted yesterday (Berlin calendar day), with the same
-- exclusions as the daily Instagram Stories (public spot, non-private profile,
-- "Feature my sessions" on, not banned, no open report). Photo and likes are not
-- required. No day parameter, so older days cannot be collected through this.
create or replace function public.get_website_yesterday_sessions()
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $function$
  with params as (
    select (now() at time zone 'Europe/Berlin')::date - 1 as day
  ),
  eligible as (
    select
      ss.id,
      ss.created_at,
      ss.notes,
      p.display_name,
      p.username,
      p.avatar_url,
      case when coalesce(ss.hide_spot, false) then null else s.name end as spot_name,
      s.country_code,
      (
        select m.url
        from unnest(coalesce(ss.media_urls, '{}'::text[])) with ordinality as m(url, position)
        where btrim(m.url) <> ''
          and split_part(split_part(m.url, '?', 1), '#', 1)
              !~* '\.(mp4|mov|m4v|webm|mkv|avi|3gp)$'
        order by m.position
        limit 1
      ) as photo_url,
      (
        select count(*)::int
        from public.surf_session_likes l
        where l.session_id = ss.id
          and l.user_id <> ss.user_id
          and not public.is_user_banned_now(l.user_id)
      ) as like_count
    from public.surf_sessions ss
    cross join params
    join public.spots s on s.id = ss.spot_id
    join public.profiles p on p.id = ss.user_id
    where ss.deleted_at is null
      and ss.created_at >= (params.day::timestamp at time zone 'Europe/Berlin')
      and ss.created_at < ((params.day + 1)::timestamp at time zone 'Europe/Berlin')
      and (
        ss.session_date is null
        or (ss.session_date_precision = 'day' and ss.session_date >= params.day - 1)
      )
      and ss.visibility = 'visible_to_others'
      and s.visibility = 'public'
      and coalesce(p.is_private, false) = false
      and coalesce(p.show_sessions_on_social_media, true) = true
      and not public.is_user_banned_now(ss.user_id)
      and not exists (
        select 1
        from public.moderation_reports mr
        where mr.target_type = 'surf_session'
          and mr.target_id = ss.id
          and mr.status in ('open', 'reviewing')
      )
  )
  select jsonb_build_object(
    'day', (select day from params),
    'sessions', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', e.id,
          'display_name', e.display_name,
          'username', e.username,
          'avatar_url', e.avatar_url,
          'spot_name', e.spot_name,
          'country_code', e.country_code,
          'notes', e.notes,
          'photo_url', e.photo_url,
          'like_count', e.like_count
        )
        order by (e.photo_url is null), e.like_count desc, e.created_at desc
      )
      from (select * from eligible order by created_at desc limit 200) e
    ), '[]'::jsonb)
  );
$function$;

revoke all on function public.get_website_session_count() from public;
revoke all on function public.get_website_yesterday_sessions() from public;
grant execute on function public.get_website_session_count() to anon, authenticated;
grant execute on function public.get_website_yesterday_sessions() to anon, authenticated;

commit;
