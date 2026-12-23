import Header from "../../components/Header";
import Footer from "../../components/Footer";
import JsonLd from "../../components/JsonLd";
import { getBlogPost, getBlogPosts } from "../../lib/supabase";
import { BlogCard, BlogFeatured } from "../../components/BlogCard";
import { blogTeaser } from "../../lib/blog";
import { breadcrumbNode, pageMetadata } from "../../lib/seo";

const DESCRIPTION = "Spot guides, surf news and stories from the Surfmate team and community.";

export const metadata = pageMetadata({ title: "Blog", description: DESCRIPTION, path: "/blog/" });

export default async function BlogIndexPage() {
  const posts = await getBlogPosts();
  const [featured, ...rest] = posts;
  // The list RPC has no body, so the featured teaser falls back to the post's first paragraph.
  const featuredFull = featured ? await getBlogPost(featured.slug) : null;
  const teaser = featured ? blogTeaser(featuredFull ?? featured) : "";

  return (
    <>
      <JsonLd data={[breadcrumbNode([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog/" }])]} />
      <Header />
      <main>
        <section className="sm-container sm-blog-head">
          <p className="sm-eyebrow">Surfmate blog</p>
          <h1 className="sm-heavy">Stories from the water.</h1>
          <p className="sm-blog-sub">{DESCRIPTION}</p>
        </section>

        <section className="sm-container" style={{ paddingBottom: 96 }}>
          {!featured && <p>No posts yet.</p>}

          {featured && <BlogFeatured post={featured} teaser={teaser} />}

          {rest.length >= 1 && (
            <div className="sm-blog-grid">
              {rest.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
