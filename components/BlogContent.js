import { eventPath, spotPath } from "../lib/seo";
import { countryName } from "../lib/countries";

const SPOT_TYPE_LABEL = { ocean: "Ocean", river: "River", rapid: "Rapid", wavepool: "Wavepool" };

// Only http(s), mailto and site-relative links are rendered; anything else (javascript: ...) is dropped.
function safeUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  return /^(https?:\/\/|mailto:|\/(?!\/))/i.test(trimmed) ? trimmed : null;
}

function renderMarks(text, marks = [], key) {
  let out = text;
  for (const mark of marks) {
    if (mark.type === "bold") out = <strong key={key}>{out}</strong>;
    else if (mark.type === "italic") out = <em key={key}>{out}</em>;
    else if (mark.type === "strike") out = <s key={key}>{out}</s>;
    else if (mark.type === "code") out = <code key={key}>{out}</code>;
    else if (mark.type === "link") {
      const href = safeUrl(mark.attrs?.href);
      if (href) out = <a key={key} href={href} rel="noopener noreferrer">{out}</a>;
    }
  }
  return out;
}

function Inline({ nodes = [], ctx }) {
  return nodes.map((node, i) => {
    if (node.type === "text") return <span key={i} style={{ display: "contents" }}>{renderMarks(node.text ?? "", node.marks, i)}</span>;
    if (node.type === "hardBreak") return <br key={i} />;
    if (node.type === "spot_mention") {
      const spot = ctx.spotLink(node.attrs?.spot_id);
      const label = node.attrs?.label || spot?.name || "";
      return spot?.href ? <a key={i} href={spot.href}>{label}</a> : <span key={i}>{label}</span>;
    }
    return null; // user_mention and unknown inline nodes
  });
}

function SpotCard({ id, ctx }) {
  const spot = ctx.spotLink(id);
  if (!spot) return null;
  const place = spot.country_code ? countryName(spot.country_code) : "";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, border: "3px solid var(--sm-black)", borderRadius: 24, padding: "16px 20px", margin: "24px 0" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="sm-eyebrow" style={{ margin: 0 }}>Spot</p>
        <p style={{ margin: "2px 0 0", fontSize: 20, fontWeight: 700 }}>{spot.name}</p>
        <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--sm-muted)" }}>
          {[SPOT_TYPE_LABEL[spot.spot_type] ?? spot.spot_type, place].filter(Boolean).join(" · ")}
        </p>
      </div>
      {spot.href && <a href={spot.href} className="sm-btn sm-btn-dark">Open spot</a>}
    </div>
  );
}

function EventCard({ id, ctx }) {
  const event = ctx.events.get(id);
  if (!event) return null;
  const date = event.starts_at
    ? new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(event.starts_at))
    : "";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, border: "3px solid var(--sm-black)", borderRadius: 24, padding: "16px 20px", margin: "24px 0" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="sm-eyebrow" style={{ margin: 0 }}>Event</p>
        <p style={{ margin: "2px 0 0", fontSize: 20, fontWeight: 700 }}>{event.title}</p>
        <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--sm-muted)" }}>
          {[date, event.location_name].filter(Boolean).join(" · ")}
        </p>
      </div>
      <a href={eventPath(event)} className="sm-btn sm-btn-dark">Open event</a>
    </div>
  );
}

function Img({ src, alt = "", caption }) {
  const url = safeUrl(src);
  if (!url) return null;
  return (
    <figure style={{ margin: "28px 0" }}>
      <img src={url} alt={alt || caption || ""} loading="lazy" style={{ display: "block", width: "100%", height: "auto", borderRadius: 20 }} />
      {caption ? <figcaption style={{ marginTop: 8, fontSize: 14, color: "var(--sm-muted)" }}>{caption}</figcaption> : null}
    </figure>
  );
}

function Block({ node, ctx }) {
  switch (node.type) {
    case "paragraph":
      return <p><Inline nodes={node.content} ctx={ctx} /></p>;
    case "heading":
      return <h2 className="sm-heavy" style={{ fontSize: "clamp(24px, 3vw, 32px)", lineHeight: 1.1, margin: "40px 0 8px" }}><Inline nodes={node.content} ctx={ctx} /></h2>;
    case "bulletList":
      return <ul>{(node.content ?? []).map((item, i) => <li key={i}><Blocks nodes={item.content} ctx={ctx} /></li>)}</ul>;
    case "orderedList":
      return <ol>{(node.content ?? []).map((item, i) => <li key={i}><Blocks nodes={item.content} ctx={ctx} /></li>)}</ol>;
    case "blockquote":
      return <blockquote style={{ margin: "24px 0", paddingLeft: 20, borderLeft: "4px solid var(--sm-blue)" }}><Blocks nodes={node.content} ctx={ctx} /></blockquote>;
    case "horizontalRule":
      return <hr />;
    case "image":
      return <Img src={node.attrs?.src} alt={node.attrs?.alt} caption={node.attrs?.caption} />;
    case "gallery": {
      const images = (node.attrs?.images ?? []).filter((img) => safeUrl(img?.src));
      if (!images.length) return null;
      return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10, margin: "28px 0" }}>
          {images.map((img, i) => (
            <a key={i} href={safeUrl(img.src)} target="_blank" rel="noopener noreferrer">
              <img src={safeUrl(img.src_small) || safeUrl(img.src)} alt={img.caption || ""} loading="lazy" style={{ display: "block", width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 14 }} />
            </a>
          ))}
        </div>
      );
    }
    case "spot":
      return <SpotCard id={node.attrs?.spot_id} ctx={ctx} />;
    case "event":
      return <EventCard id={node.attrs?.event_id} ctx={ctx} />;
    default:
      return null;
  }
}

function Blocks({ nodes = [], ctx }) {
  return nodes.map((node, i) => <Block key={i} node={node} ctx={ctx} />);
}

/**
 * Renders the dashboard's Tiptap/ProseMirror JSON. `spots` are the resolved spot rows,
 * `spotPaths` maps spot id -> website spot (slug, region_slug, country_code), `events` the resolved events.
 */
export default function BlogContent({ content, spots, websiteSpots, events }) {
  const spotById = new Map(spots.map((s) => [s.id, s]));
  const websiteById = new Map(websiteSpots.map((s) => [s.id, s]));
  const ctx = {
    events: new Map(events.map((e) => [e.id, e])),
    spotLink(id) {
      const spot = spotById.get(id);
      if (!spot) return null; // secret or deleted spots stay hidden
      const site = websiteById.get(id);
      return { ...spot, href: site?.slug && site.region_slug && site.country_code ? spotPath(site) : null };
    },
  };
  return (
    <div className="sm-blog-content" style={{ fontSize: 18, lineHeight: 1.7, color: "var(--sm-ink)" }}>
      <Blocks nodes={content?.content ?? []} ctx={ctx} />
    </div>
  );
}
