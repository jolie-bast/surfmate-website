import Header from "../../components/Header";
import Footer from "../../components/Footer";
import JsonLd from "../../components/JsonLd";
import { getBlogPost, getBlogPosts } from "../../lib/supabase";
import { BLOG_CATEGORY_LABEL, blogDateLabel, blogPath, blogTeaser } from "../../lib/blog";
import { breadcrumbNode, pageMetadata } from "../../lib/seo";

const DESCRIPTION = "Spot guides, surf news and stories from the Surfmate team and community.";

export const metadata = pageMetadata({ title: "Blog", description: DESCRIPTION, path: "/blog/" });

const metaLine = (post) => `${BLOG_CATEGORY_LABEL[post.category] ?? post.category} · ${blogDateLabel(post.published_at)}`;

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

          {featured && (
            <a href={blogPath(featured)} className="sm-blog-card sm-blog-featured" aria-label={featured.title}>
              {featured.cover_image_url ? (
                <img src={featured.cover_image_url} alt="" className="sm-blog-img" />
              ) : (
                <div className="sm-blog-img" />
              )}
              <div className="sm-blog-featured-text">
                <p className="sm-blog-meta">{metaLine(featured)}</p>
                <h2>{featured.title}</h2>
                {teaser && <p className="sm-blog-teaser">{teaser}</p>}
                <p className="sm-blog-author">by {featured.author_name}</p>
                <span className="sm-blog-more">Read the story →</span>
              </div>
            </a>
          )}

          {rest.length >= 1 && (
            <div className="sm-blog-grid">
              {rest.map((post) => (
                <a key={post.id} href={blogPath(post)} className="sm-blog-card">
                  {post.cover_image_url ? (
                    <img src={post.cover_image_url} alt="" loading="lazy" className="sm-blog-img" />
                  ) : (
                    <div className="sm-blog-img" />
                  )}
                  <div className="sm-blog-card-text">
                    <p className="sm-blog-meta">{metaLine(post)}</p>
                    <h3>{post.title}</h3>
                    {post.excerpt && <p className="sm-blog-teaser" style={{ fontSize: 15, WebkitLineClamp: 2 }}>{post.excerpt}</p>}
                    <p className="sm-blog-author">by {post.author_name}</p>
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
