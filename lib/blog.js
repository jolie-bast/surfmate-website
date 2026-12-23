export const blogPath = (post) => `/blog/${post.slug}/`;

export const BLOG_CATEGORY_LABEL = {
  spot_guide: "Spot Guide",
  news: "News",
  events: "Events",
  community: "Community",
};

export function blogDateLabel(iso) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export function readMinutes(content) {
  const words = plainText(content).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function plainText(node) {
  if (!node || typeof node !== "object") return "";
  return `${node.text ?? ""} ${(node.content ?? []).map(plainText).join(" ")}`;
}

// Ids of the spot and event cards in a post, in document order.
export function collectCardIds(content) {
  const spots = [];
  const events = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "spot" && node.attrs?.spot_id && !spots.includes(node.attrs.spot_id)) spots.push(node.attrs.spot_id);
    if (node.type === "spot_mention" && node.attrs?.spot_id && !spots.includes(node.attrs.spot_id)) spots.push(node.attrs.spot_id);
    if (node.type === "event" && node.attrs?.event_id && !events.includes(node.attrs.event_id)) events.push(node.attrs.event_id);
    for (const child of node.content ?? []) walk(child);
  };
  walk(content);
  return { spots, events };
}

function inlineText(node) {
  if (!node || typeof node !== "object") return "";
  if (node.type === "hardBreak") return " ";
  return (node.text ?? "") + (node.content ?? []).map(inlineText).join("");
}

// Short teaser: the post's excerpt, else its opening paragraph, cut at a word boundary.
export function blogTeaser(post, max = 220) {
  let text = post.excerpt?.trim() || "";
  if (!text) {
    for (const block of post.content?.content ?? []) {
      if (block.type !== "paragraph") continue;
      text = inlineText(block).replace(/\s+/g, " ").trim();
      if (text) break;
    }
  }
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  // Prefer ending on a full sentence; otherwise cut at a word boundary with an ellipsis.
  const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (sentenceEnd >= 100) return cut.slice(0, sentenceEnd + 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 40)).replace(/[\s,.;:!?-]+$/, "")}…`;
}
