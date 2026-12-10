-- The site now uses get_website_recent_sessions(); this one returned every session of a day.
drop function if exists public.get_website_yesterday_sessions();
