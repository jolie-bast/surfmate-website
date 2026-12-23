"use client";

import { useEffect, useState } from "react";
import { getWebsiteTeam } from "../lib/supabase";

const TILE = { blue: "var(--sm-blue-light)", mint: "var(--sm-mint)" };

// Built-in list: used when the dashboard list cannot be loaded or is empty.
export const FALLBACK_TEAM = [
  { id: "jolie", display_name: "Jolie Bast", team_role: "Founder · Stoked developer", photo_url: "/images/team-jolie-bast.webp", tile_color: "blue" },
  { id: "marlina", display_name: "Marlina", team_role: "IT Backend", tile_color: "blue" },
  { id: "mavie", display_name: "Mavie", team_role: "Social media", tile_color: "mint" },
  { id: "magnus", display_name: "Magnus Wolter", team_role: "Business development", tile_color: "blue" },
  { id: "nikolaus", display_name: "Nikolaus Lieberum", team_role: "Keeps the spots accurate", tile_color: "blue" },
  { id: "marlene-v", display_name: "Marlene Volz", team_role: "Networking & on-site", tile_color: "mint" },
  { id: "marlene-w", display_name: "Marlene Wüsten", team_role: "Photography & branding", photo_url: "/images/team-marlene-wuesten.webp", tile_color: "blue" },
  { id: "maurizio", display_name: "Maurizio", team_role: "Events", tile_color: "mint" },
  { id: "lou", display_name: "Lou", team_role: "Newsletter", tile_color: "blue" },
  { id: "paul", display_name: "Paul Grey", team_role: "Team rider", tile_color: "mint" },
];

// "Jolie Bast" -> "JB", "Marlina" -> "M".
function initials(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => Array.from(w)[0].toUpperCase()).join("");
}

// Only photos from the Surfmate storage or this site are shown.
function safePhoto(url) {
  if (typeof url !== "string" || !url) return null;
  if (url.startsWith("/images/")) return url;
  try {
    const parsed = new URL(url);
    const trusted = parsed.hostname.endsWith(".supabase.co") || parsed.hostname === "surfmate.eu" || parsed.hostname === "www.surfmate.eu";
    return parsed.protocol === "https:" && trusted ? parsed.href : null;
  } catch {
    return null;
  }
}

/**
 * Team grid. Server-rendered from the build-time list (good for crawlers, no flash),
 * then refreshed from the dashboard on load so a new photo or name shows up without
 * waiting for the next site rebuild.
 */
export default function TeamSection({ initialMembers }) {
  const [members, setMembers] = useState(initialMembers);

  useEffect(() => {
    let cancelled = false;
    getWebsiteTeam().then((rows) => {
      if (!cancelled && rows.length) setMembers(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="sm-team-grid">
      {members.map((member) => {
        const photo = safePhoto(member.photo_url);
        return (
          <div key={member.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {photo ? (
              <img src={photo} alt={member.display_name} loading="lazy" style={{ display: "block", width: "100%", aspectRatio: "4 / 5", objectFit: "cover", borderRadius: 15 }} />
            ) : (
              <div
                aria-hidden="true"
                className="sm-heavy"
                style={{ borderRadius: 15, background: TILE[member.tile_color] || TILE.blue, aspectRatio: "4 / 5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "clamp(40px, 6vw, 72px)", color: "var(--sm-black)" }}
              >
                {initials(member.display_name)}
              </div>
            )}
            <strong style={{ fontSize: 18, fontWeight: 600 }}>{member.display_name}</strong>
            {member.team_role ? <span style={{ fontSize: 15, color: "var(--sm-muted)" }}>{member.team_role}</span> : null}
          </div>
        );
      })}
    </div>
  );
}
