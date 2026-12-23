// Public Supabase client config (same project as the Surfmate app).
// URL + publishable anon key are safe to expose in the browser/build.
const SUPABASE_URL = "https://jycbthjasldnqavajrlf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Q1q7u9-B8zs4JZuA7HMigw_LPyMkagk";
const RPC_TIMEOUT_MS = 10000;

export async function callRpc(fnName, payload = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(`RPC ${fnName} timed out after ${RPC_TIMEOUT_MS}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    throw new Error(`RPC ${fnName} failed (${res.status})`);
  }

  const data = await res.json();
  return Array.isArray(data) && fnName.startsWith("get_website_event_")
    ? data[0] ?? null
    : data;
}

// Spot data drives generateStaticParams and metadata for /spots/*: a failure
// here must fail the build loudly rather than silently publishing zero spot
// pages, so these two are not wrapped in a try/catch.
export async function getWebsiteSpots() {
  return callRpc("get_website_spots");
}

export async function getWebsiteSpot(slug) {
  const result = await callRpc("get_website_spot", { p_slug: slug });
  return result && Object.keys(result).length ? result : null;
}

// Lensmate data drives generateStaticParams for /lensmates/*, same as spots.
export async function getWebsiteLensmates() {
  return callRpc("get_website_lensmates");
}

export async function getWebsiteLensmate(instagramUsername) {
  const result = await callRpc("get_website_lensmate", { p_instagram: instagramUsername });
  return result && Object.keys(result).length ? result : null;
}

export async function getWebsiteEvents() {
  try {
    return await callRpc("get_website_events");
  } catch (error) {
    console.error("getWebsiteEvents failed:", error.message);
    return [];
  }
}

export async function getWebsiteEvent(eventId) {
  const result = await callRpc("get_website_event", { p_event_id: eventId });
  return result && Object.keys(result).length ? result : null;
}

export async function getWebsiteEventAttendanceCounts(eventId) {
  try {
    const result = await callRpc("get_website_event_attendance_counts", { p_event_id: eventId });
    return result || { going: 0, maybe: 0, went: 0 };
  } catch (error) {
    console.error("getWebsiteEventAttendanceCounts failed:", error.message);
    return { going: 0, maybe: 0, went: 0 };
  }
}

export async function getWebsiteTopEvents(limit = 6) {
  try {
    return await callRpc("get_website_top_events", { p_limit: limit });
  } catch (error) {
    console.error("getWebsiteTopEvents failed:", error.message);
    return [];
  }
}

// Team cards for the landing page. Managed in the Surfmate dashboard (Team tab);
// empty on failure so the page falls back to its built-in list.
export async function getWebsiteTeam() {
  try {
    const rows = await callRpc("list_public_team");
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    console.error("getWebsiteTeam failed:", error.message);
    return [];
  }
}

export async function getWebsitePartners() {
  try {
    return await callRpc("get_website_partners");
  } catch (error) {
    console.error("getWebsitePartners failed:", error.message);
    return { local_businesses: [], event_partners: [], product_partners: [] };
  }
}

export async function getWebsiteSpotSurfedCount(slug) {
  try {
    return await callRpc("get_website_spot_surfed_count", { p_slug: slug });
  } catch (error) {
    console.error("getWebsiteSpotSurfedCount failed:", error.message);
    return 0;
  }
}

export async function getWebsiteSpotSessions(slug, limit = 12) {
  try {
    return await callRpc("get_website_spot_sessions", { p_slug: slug, p_limit: limit });
  } catch (error) {
    console.error("getWebsiteSpotSessions failed:", error.message);
    return [];
  }
}

// Called from the browser, like getWebsiteRecentSessions.
export async function getWebsiteSpotRecentSessions(slug) {
  return callRpc("get_website_spot_recent_sessions", { p_slug: slug });
}

export async function getWebsiteEventGoingCount(eventId) {
  try {
    return await callRpc("get_website_event_going_count", { p_event_id: eventId });
  } catch (error) {
    console.error("getWebsiteEventGoingCount failed:", error.message);
    return 0;
  }
}

export async function getWebsiteSessionCount() {
  try {
    return await callRpc("get_website_session_count");
  } catch (error) {
    console.error("getWebsiteSessionCount failed:", error.message);
    return null;
  }
}

// Called from the browser; the page shows its own error state.
export async function getWebsiteRecentSessions(daysAgo = 1) {
  return callRpc("get_website_recent_sessions", { p_days_ago: daysAgo });
}

export async function getWebsiteUserCount() {
  try {
    return await callRpc("get_website_user_count");
  } catch (error) {
    console.error("getWebsiteUserCount failed:", error.message);
    return null;
  }
}

// Blog (written in the Surfmate dashboard). The list and post pages are built
// from these at deploy time, so a failure must fail the build loudly instead of
// publishing an empty blog.
export async function getBlogPosts() {
  return callRpc("list_published_blog_posts", { p_limit: 100, p_offset: 0 });
}

export async function getBlogPost(slug) {
  const rows = await callRpc("get_published_blog_post", { p_slug: slug });
  return Array.isArray(rows) ? rows[0] ?? null : null;
}

// Fresh data for the spot / event cards inside a post. Secret or unpublished
// ones simply do not come back and are left out.
export async function resolveBlogSpots(ids) {
  if (!ids.length) return [];
  try {
    return await callRpc("resolve_blog_spots", { p_ids: ids });
  } catch (error) {
    console.error("resolveBlogSpots failed:", error.message);
    return [];
  }
}

export async function resolveBlogEvents(ids) {
  if (!ids.length) return [];
  try {
    return await callRpc("resolve_blog_events", { p_ids: ids });
  } catch (error) {
    console.error("resolveBlogEvents failed:", error.message);
    return [];
  }
}
