"use client";

import { useEffect, useState } from "react";
import { getWebsiteYesterdaySessions } from "../lib/supabase";
import { countryName } from "../lib/countries";

function dayLabel(day) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

// Most browsers cannot show iPhone HEIC photos; Supabase's image endpoint converts them.
function displayableUrl(url) {
  if (!url || !/\.hei[cf]($|\?)/i.test(url)) return url;
  return `${url.split("?")[0].replace("/object/public/", "/render/image/public/")}?width=1080&resize=contain&quality=80`;
}

function SessionCard({ session }) {
  const name = session.display_name || session.username || "A Surfmate";
  const place = [session.spot_name, session.country_code ? countryName(session.country_code) : null]
    .filter(Boolean)
    .join(", ");

  return (
    <li className="sm-session-card">
      {session.photo_url && <img className="sm-session-photo" src={displayableUrl(session.photo_url)} alt={`Surf session by ${name}`} loading="lazy" />}
      <div className="sm-session-body">
        <div className="sm-session-surfer">
          {session.avatar_url ? (
            <img src={displayableUrl(session.avatar_url)} alt="" loading="lazy" />
          ) : (
            <span className="sm-session-avatar-empty" />
          )}
          <div>
            <strong>{name}</strong>
            {place && <span>{place}</span>}
          </div>
        </div>
        {session.notes && <p>{session.notes}</p>}
        {session.like_count > 0 && (
          <span className="sm-session-likes">
            {session.like_count} like{session.like_count === 1 ? "" : "s"}
          </span>
        )}
      </div>
    </li>
  );
}

// Loaded in the browser rather than at build time: "yesterday" is always right,
// and a session that was deleted or switched off disappears at once.
export default function YesterdaySessions() {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    getWebsiteYesterdaySessions()
      .then(({ day, sessions }) => setState({ status: "ready", day, sessions }))
      .catch((error) => {
        console.error("getWebsiteYesterdaySessions failed:", error.message);
        setState({ status: "error" });
      });
  }, []);

  if (state.status === "loading") return <p role="status">Loading yesterday’s sessions…</p>;
  if (state.status === "error") return <p role="status">Sessions could not be loaded. Please try again later.</p>;
  if (state.sessions.length === 0) return <p>No public sessions yesterday – log yours in the app.</p>;

  return (
    <>
      <p className="sm-eyebrow">
        {dayLabel(state.day)} · {state.sessions.length} public session{state.sessions.length === 1 ? "" : "s"}
      </p>
      <ul className="sm-session-grid">
        {state.sessions.map((session) => (
          <SessionCard key={session.id} session={session} />
        ))}
      </ul>
    </>
  );
}
