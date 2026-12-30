import { getBlogPost, getBlogPosts, getWebsiteSpots } from "../../../lib/supabase";
import { collectCardIds } from "../../../lib/blog";
import { spotPath } from "../../../lib/seo";
import SpotRedirect from "./SpotRedirect";

// Newsletter, Instagram and blog link to surfmate.eu/spot/<id>: the app opens it directly;
// everyone else lands on the spot's web page.
export const metadata = { robots: { index: false } };

// Spots without a web page yet (not in the website's spot list) can still be linked from a blog
// post or the newsletter, so their ids are generated too and send visitors to the app download.
export async function generateStaticParams() {
  const [spots, posts] = await Promise.all([getWebsiteSpots(), getBlogPosts()]);
  const ids = new Set(spots.map((spot) => spot.id));
  for (const post of await Promise.all(posts.map((p) => getBlogPost(p.slug)))) {
    for (const id of collectCardIds(post?.content).spots) ids.add(id);
  }
  return [...ids].map((spotId) => ({ spotId }));
}

export default async function SpotLinkPage({ params }) {
  const { spotId } = await params;
  const spots = await getWebsiteSpots();
  const spot = spots.find((s) => s.id === spotId);
  const target = spot ? spotPath(spot) : "/#download";
  return <SpotRedirect target={target} />;
}
