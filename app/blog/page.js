import Header from "../../components/Header";
import Footer from "../../components/Footer";
import JsonLd from "../../components/JsonLd";
import { getBlogPosts } from "../../lib/supabase";
import { BLOG_CATEGORY_LABEL, blogDateLabel, blogPath } from "../../lib/blog";
import { breadcrumbNode, pageMetadata } from "../../lib/seo";

const DESCRIPTION = "Spot guides, surf news and stories from the Surfmate team and community.";

export const metadata = pageMetadata({ title: "Blog", description: DESCRIPTION, path: "/blog/" });

export default async function BlogIndexPage() {
  const posts = await getBlogPosts();

  return (
    <>
      <JsonLd data={[breadcrumbNode([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog/" }])]} />
      <Header />
      <main>
        <section className="sm-container" style={{ padding: "48px 24px 24px", display: "flex", flexDirection: "column", gap: 18 }}>
          <p className="sm-eyebrow">Surfmate blog</p>
          <h1 className="sm-heavy" style={{ margin: 0, fontSize: "clamp(40px, 6vw, 72px)", lineHeight: 0.95 }}>Stories from the water.</h1>
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55, color: "var(--sm-ink)", maxWidth: 640 }}>{DESCRIPTION}</p>
        </section>

        <section className="sm-container" style={{ padding: "0 24px 80px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 24 }}>
          {posts.length === 0 && <p>No posts yet.</p>}
          {posts.map((post) => (
            <article key={post.id} style={{ background: "#fff", borderRadius: 15, overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <a href={blogPath(post)} style={{ display: "block" }}>
                <div style={{ aspectRatio: "16 / 9", background: "var(--sm-blue-light)" }}>
                  {post.cover_image_url && <img src={post.cover_image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
                </div>
              </a>
              <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--sm-muted)" }}>
                  {BLOG_CATEGORY_LABEL[post.category] ?? post.category} · {blogDateLabel(post.published_at)}
                </span>
                <a href={blogPath(post)} style={{ color: "inherit", textDecoration: "none" }}>
                  <strong style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.25 }}>{post.title}</strong>
                </a>
                {post.excerpt && <span style={{ fontSize: 15, color: "var(--sm-muted)" }}>{post.excerpt}</span>}
                <span style={{ fontSize: 14, color: "var(--sm-muted)" }}>by {post.author_name}</span>
              </div>
            </article>
          ))}
        </section>
      </main>
      <Footer />
    </>
  );
}
