import eventTypeBadge from "./EventTypeBadge";
import { eventDateLabel } from "../lib/events";
import { countryName } from "../lib/countries";
import { eventPath } from "../lib/seo";

export default function EventCard({ event }) {
  return (
    <article style={{ background: "#fff", borderRadius: 15, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <a href={eventPath(event)} style={{ display: "block" }}>
        <div style={{ aspectRatio: "16 / 9", background: "var(--sm-blue-light)", position: "relative" }}>
          {event.cover_image_url && (
            <img src={event.cover_image_url} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          )}
          <span style={{ position: "absolute", left: 14, top: 14, background: "#fff", borderRadius: 999, padding: "6px 12px", fontSize: 12, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>
            {eventTypeBadge(event.event_types)}
          </span>
        </div>
      </a>
      <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14, flex: 1 }}>
        <a href={eventPath(event)} style={{ color: "inherit", textDecoration: "none", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: "var(--sm-muted)" }}>{eventDateLabel(event)}
            {event.isPast ? ` ${new Date(event.starts_at || Date.UTC(event.event_year, 0)).getUTCFullYear()} · Our biggest so far` : ""}
          </span>
          <strong style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.25 }}>{event.title}</strong>
          <span style={{ fontSize: 15, color: "var(--sm-muted)" }}>
            {event.location_name}
            {event.country_code && !event.location_name?.endsWith(countryName(event.country_code)) ? `, ${countryName(event.country_code)}` : ""}
          </span>
        </a>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: "auto" }}>
          <div style={{ display: "flex" }}>
            <span style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--sm-blue)", border: "2px solid #fff" }} />
            <span style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--sm-blue-light)", border: "2px solid #fff", marginLeft: -8 }} />
          </div>
          <span style={{ fontSize: 14 }}>
            <strong style={{ fontWeight: 600 }}>{event.going}</strong> Surfmate{event.going === 1 ? "" : "s"} {event.isPast ? "went" : "going"}
          </span>
        </div>
        <a href={event.isPast ? eventPath(event) : "/#download"} className="sm-btn sm-btn-dark" style={{ textAlign: "center", justifyContent: "center" }}>
          {event.isPast ? "See the event" : "I’m going – open in app"}
        </a>
        {event.website_url && (
          <a href={event.website_url} style={{ fontSize: 14, fontWeight: 600, textAlign: "center" }}>
            Event details ↗
          </a>
        )}
      </div>
    </article>
  );
}
