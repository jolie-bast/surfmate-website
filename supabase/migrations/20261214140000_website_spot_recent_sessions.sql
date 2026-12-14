-- Recent public sessions for one spot page: same eligibility as get_website_recent_sessions()
-- (visible to others, public spot, public profile, not reported, not banned), but for one
-- spot, the last 30 days, one session per surfer. Sessions whose surfer hides the spot are left out.

begin;

create or replace function public.get_website_spot_recent_sessions(p_slug text, p_limit integer default 6)
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $function$
  with eligible as (
    select
      ss.id,
      ss.user_id,
      ss.created_at,
      ss.notes,
      p.display_name,
      p.username,
      p.avatar_url,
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
    join public.spots s on s.id = ss.spot_id
    join public.profiles p on p.id = ss.user_id
    where s.slug = p_slug
      and s.is_listed_on_website = true
      and ss.deleted_at is null
      and coalesce(ss.hide_spot, false) = false
      and ss.created_at >= now() - interval '30 days'
      and (
        ss.session_date is null
        or (ss.session_date_precision = 'day'
            and ss.session_date >= (ss.created_at at time zone 'Europe/Berlin')::date - 1)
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
  ),
  best_per_user as (
    select distinct on (user_id) *
    from eligible
    order by user_id, (photo_url is null), like_count desc, created_at desc
  ),
  top as (
    select *
    from best_per_user
    order by (photo_url is null), like_count desc, created_at desc
    limit least(greatest(coalesce(p_limit, 6), 1), 12)
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', t.id,
      'display_name', t.display_name,
      'username', t.username,
      'avatar_url', t.avatar_url,
      'notes', t.notes,
      'photo_url', t.photo_url,
      'like_count', t.like_count
    )
    order by (t.photo_url is null), t.like_count desc, t.created_at desc
  ), '[]'::jsonb)
  from top t;
$function$;

revoke all on function public.get_website_spot_recent_sessions(text, integer) from public;
grant execute on function public.get_website_spot_recent_sessions(text, integer) to anon, authenticated;

commit;
