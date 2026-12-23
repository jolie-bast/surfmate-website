import { getWebsiteSpots } from "../../../lib/supabase";
import { spotPath } from "../../../lib/seo";
import SpotRedirect from "./SpotRedirect";

// Newsletter, Instagram and blog link to surfmate.eu/spot/<id>: the app opens it directly;
// everyone else lands on the spot's web page.
export const metadata = { robots: { index: false } };

export async function generateStaticParams() {
  const spots = await getWebsiteSpots();
  return spots.map((spot) => ({ spotId: spot.id }));
}

export default async function SpotLinkPage({ params }) {
  const { spotId } = await params;
  const spots = await getWebsiteSpots();
  const spot = spots.find((s) => s.id === spotId);
  const target = spot ? spotPath(spot) : "/spots/";
  return <SpotRedirect target={target} />;
}
