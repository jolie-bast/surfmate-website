-- Sessions without a photo show a satellite picture of the spot on the website. Adds the
-- spot's coordinates, rounded to 2 decimals (about 1 km, like the spot pages), to both
-- session functions; sessions whose surfer hides the spot get no coordinates.

begin;

create or replace function public.get_website_recent_sessions(p_days_ago integer default 1)
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $function$
  with params as (
    -- Clamped, so older days cannot be collected through this.
    select (now() at time zone 'Europe/Berlin')::date - least(greatest(coalesce(p_days_ago, 1), 1), 7) as day
  ),
  eligible as (
    select
      ss.id,
      ss.user_id,
      ss.created_at,
      ss.notes,
      p.display_name,
      p.username,
      p.avatar_url,
      case when coalesce(ss.hide_spot, false) then null else s.name end as spot_name,
      s.country_code,
      case when coalesce(ss.hide_spot, false) then null else round(s.latitude::numeric, 2) end as spot_latitude,
      case when coalesce(ss.hide_spot, false) then null else round(s.longitude::numeric, 2) end as spot_longitude,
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
    limit 10
  )
  select jsonb_build_object(
    'day', (select day from params),
    'sessions', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', t.id,
          'display_name', t.display_name,
          'username', t.username,
          'avatar_url', t.avatar_url,
          'spot_name', t.spot_name,
          'country_code', t.country_code,
          'spot_latitude', t.spot_latitude,
          'spot_longitude', t.spot_longitude,
          'notes', t.notes,
          'photo_url', t.photo_url,
          'like_count', t.like_count
        )
        order by (t.photo_url is null), t.like_count desc, t.created_at desc
      )
      from top t
    ), '[]'::jsonb)
  );
$function$;

revoke all on function public.get_website_recent_sessions(integer) from public;
grant execute on function public.get_website_recent_sessions(integer) to anon, authenticated;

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
      round(s.latitude::numeric, 2) as spot_latitude,
      round(s.longitude::numeric, 2) as spot_longitude,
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
      'spot_latitude', t.spot_latitude,
      'spot_longitude', t.spot_longitude,
      'like_count', t.like_count
    )
    order by (t.photo_url is null), t.like_count desc, t.created_at desc
  ), '[]'::jsonb)
  from top t;
$function$;

revoke all on function public.get_website_spot_recent_sessions(text, integer) from public;
grant execute on function public.get_website_spot_recent_sessions(text, integer) to anon, authenticated;

commit;
