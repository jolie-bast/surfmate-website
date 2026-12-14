-- Spots list ranked by how many different surfers have ever logged a session there.
-- Same count as get_website_spot_surfed_count (an aggregate headcount only; secret spots
-- and "only me" sessions are excluded), now also returned as surfer_count.

begin;

create or replace function public.get_website_spots()
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $function$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', t.id,
      'slug', t.slug,
      'name', t.name,
      'region', t.region,
      'region_slug', t.region_slug,
      'country_code', t.country_code,
      'latitude', round(t.latitude::numeric, 2),
      'longitude', round(t.longitude::numeric, 2),
      'surfer_count', t.surfer_count
    )
    order by t.surfer_count desc, t.name
  ), '[]'::jsonb)
  from (
    select
      s.*,
      (
        select count(distinct ss.user_id)::int
        from public.surf_sessions ss
        where ss.spot_id = s.id
          and ss.deleted_at is null
          and ss.visibility <> 'only_me'
      ) as surfer_count
    from public.spots s
    where s.visibility = 'public'
      and s.is_listed_on_website = true
      and s.slug is not null
  ) t;
$function$;

grant execute on function public.get_website_spots() to anon, authenticated;

commit;
