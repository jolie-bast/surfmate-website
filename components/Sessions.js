"use client";

import { useEffect, useState } from "react";
import { getWebsiteRecentSessions, getWebsiteSpotRecentSessions } from "../lib/supabase";
import { countryName } from "../lib/countries";

const DAYS_BACK = 7;
const PREVIEW_COUNT = 3;

function dayLabel(day, options = { weekday: "long", day: "numeric", month: "long" }) {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

// "Yesterday" and the days before it, counted on the Berlin calendar like the database does.
function recentDays() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
  return Array.from({ length: DAYS_BACK }, (_, i) => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (i + 1));
    return date.toISOString().slice(0, 10);
  });
}

// Loaded in the browser rather than at build time: the days are always right,
// and a session that was deleted or switched off disappears at once.
function useSessions(daysAgo) {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    getWebsiteRecentSessions(daysAgo)
      .then(({ day, sessions }) => current && setState({ status: "ready", day, sessions }))
      .catch((error) => {
        console.error("getWebsiteRecentSessions failed:", error.message);
        if (current) setState({ status: "error" });
      });
    return () => {
      current = false;
    };
  }, [daysAgo]);

  return state;
}

// Most browsers cannot show iPhone HEIC photos; Supabase's image endpoint converts them.
function displayableUrl(url) {
  if (!url || !/\.hei[cf]($|\?)/i.test(url)) return url;
  return `${url.split("?")[0].replace("/object/public/", "/render/image/public/")}?width=1080&resize=contain&quality=80`;
}

// Esri World Imagery around the spot. The coordinates are rounded to about 1 km,
// so the picture shows the area, with a ring instead of an exact pin.
function satelliteUrl(lat, lng) {
  const R = 6378137;
  const x = (lng * Math.PI * R) / 180;
  const y = R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const halfW = 1600;
  const halfH = (halfW * 5) / 4;
  const bbox = [x - halfW, y - halfH, x + halfW, y + halfH].map(Math.round).join(",");
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${bbox}&bboxSR=3857&imageSR=3857&size=640,800&format=jpg&f=image`;
}

function SessionCard({ session }) {
  const name = session.display_name || session.username || "A Surfmate";
  const place = [session.spot_name, session.country_code ? countryName(session.country_code) : null]
    .filter(Boolean)
    .join(", ");

  return (
    <li className="sm-session-card">
      {session.photo_url ? (
        <img className="sm-session-photo" src={displayableUrl(session.photo_url)} alt={`Surf session by ${name}`} loading="lazy" />
      ) : (
        session.spot_latitude != null &&
        session.spot_longitude != null && (
          <div className="sm-session-satellite" role="img" aria-label={`Satellite view of ${session.spot_name || "the surf spot"}`}>
            <img src={satelliteUrl(Number(session.spot_latitude), Number(session.spot_longitude))} alt="" loading="lazy" />
            <span className="sm-session-satellite-ring" aria-hidden="true" />
            <small>Imagery: Esri, Maxar, Earthstar Geographics</small>
          </div>
        )
      )}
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

// Homepage teaser. Renders nothing until there is something to show.
export function SessionsPreview() {
  const state = useSessions(1);
  if (state.status !== "ready" || state.sessions.length === 0) return null;

  return (
    <section id="sessions" className="sm-container sm-sessions-preview">
      <div className="sm-sessions-head">
        <div>
          <p className="sm-eyebrow">Yesterday on Surfmate</p>
          <h2 className="sm-heavy">Fresh from the water.</h2>
        </div>
        <a href="/sessions/">See more sessions →</a>
      </div>
      <ul className="sm-session-rail">
        {state.sessions.slice(0, PREVIEW_COUNT).map((session) => (
          <SessionCard key={session.id} session={session} />
        ))}
      </ul>
    </section>
  );
}

// Recent public sessions on a spot page, loaded in the browser so deleted or
// switched-off sessions disappear at once.
export function SpotSessions({ slug, spotName }) {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let current = true;
    getWebsiteSpotRecentSessions(slug)
      .then((sessions) => current && setState({ status: "ready", sessions }))
      .catch((error) => {
        console.error("getWebsiteSpotRecentSessions failed:", error.message);
        if (current) setState({ status: "error" });
      });
    return () => {
      current = false;
    };
  }, [slug]);

  if (state.status === "loading") return <p role="status">Loading sessions…</p>;
  if (state.status === "error") return <p role="status">Sessions could not be loaded. Please try again later.</p>;
  if (state.sessions.length === 0) {
    return (
      <div style={{ border: "1px solid var(--sm-border)", borderRadius: 15, padding: 32, fontSize: 16, lineHeight: 1.55, color: "var(--sm-ink)" }}>
        No public sessions at {spotName} in the last 30 days. Sessions you share in the app with everyone will show up here.
      </div>
    );
  }
  return (
    <ul className="sm-session-grid">
      {state.sessions.map((session) => (
        <SessionCard key={session.id} session={session} />
      ))}
    </ul>
  );
}

export default function SessionsByDay() {
  const [daysAgo, setDaysAgo] = useState(1);
  const [days, setDays] = useState([]);
  const state = useSessions(daysAgo);

  useEffect(() => setDays(recentDays()), []);

  return (
    <>
      <div className="sm-day-picker" role="group" aria-label="Choose a day">
        {days.map((day, i) => (
          <button key={day} type="button" aria-pressed={daysAgo === i + 1} onClick={() => setDaysAgo(i + 1)}>
            {i === 0 ? "Yesterday" : dayLabel(day, { weekday: "short", day: "numeric", month: "short" })}
          </button>
        ))}
      </div>
      {state.status === "loading" && <p role="status">Loading sessions…</p>}
      {state.status === "error" && <p role="status">Sessions could not be loaded. Please try again later.</p>}
      {state.status === "ready" && (
        <>
          <p className="sm-eyebrow">{dayLabel(state.day)}</p>
          {state.sessions.length === 0 ? (
            <p>No public sessions on this day.</p>
          ) : (
            <ul className="sm-session-grid">
              {state.sessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
