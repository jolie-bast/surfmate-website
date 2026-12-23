import { notFound } from "next/navigation";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import JsonLd from "../../../components/JsonLd";
import BlogContent from "../../../components/BlogContent";
import { getBlogPost, getBlogPosts, getWebsiteSpots, resolveBlogEvents, resolveBlogSpots } from "../../../lib/supabase";
import { BLOG_CATEGORY_LABEL, blogDateLabel, blogPath, collectCardIds, plainText, readMinutes } from "../../../lib/blog";
import { absoluteUrl, breadcrumbNode, pageMetadata } from "../../../lib/seo";

export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

function description(post) {
  const text = post.excerpt?.trim() || plainText(post.content).replace(/\s+/g, " ").trim();
  return text.length > 200 ? `${text.slice(0, 197).trimEnd()}…` : text || post.title;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title,
    description: description(post),
    path: blogPath(post),
    ...(post.cover_image_url ? { image: { url: post.cover_image_url, width: 1200, height: 630, alt: post.title } } : {}),
  });
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) notFound();

  const ids = collectCardIds(post.content);
  const [spots, events, websiteSpots] = await Promise.all([
    resolveBlogSpots(ids.spots),
    resolveBlogEvents(ids.events),
    ids.spots.length ? getWebsiteSpots() : Promise.resolve([]),
  ]);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbNode([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog/" },
            { name: post.title, path: blogPath(post) },
          ]),
          {
            "@type": "BlogPosting",
            headline: post.title,
            datePublished: post.published_at,
            author: { "@type": "Person", name: post.author_name },
            mainEntityOfPage: absoluteUrl(blogPath(post)),
            ...(post.cover_image_url ? { image: post.cover_image_url } : {}),
          },
        ]}
      />
      <Header />
      <main>
        <article className="sm-container" style={{ padding: "32px 24px 56px", maxWidth: 760 }}>
          <nav aria-label="Breadcrumb" style={{ fontSize: 14, color: "var(--sm-muted)", display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a href="/">Home</a>
            <span aria-hidden="true">/</span>
            <a href="/blog/">Blog</a>
          </nav>
          <p className="sm-eyebrow" style={{ margin: "28px 0 0" }}>{BLOG_CATEGORY_LABEL[post.category] ?? post.category}</p>
          <h1 className="sm-heavy" style={{ margin: "8px 0 12px", fontSize: "clamp(36px, 5vw, 56px)", lineHeight: 1.02 }}>{post.title}</h1>
          <p style={{ margin: "0 0 28px", fontSize: 15, fontWeight: 600, color: "var(--sm-muted)" }}>
            by {post.author_name} · {blogDateLabel(post.published_at)} · {readMinutes(post.content)} min read
          </p>
          {post.cover_image_url && (
            <img src={post.cover_image_url} alt="" style={{ display: "block", width: "100%", height: "auto", borderRadius: 20, marginBottom: 32 }} />
          )}
          <BlogContent content={post.content} spots={spots} websiteSpots={websiteSpots} events={events} />
          <p style={{ margin: "48px 0 0" }}><a href="/blog/" style={{ fontSize: 16, fontWeight: 600 }}>← All posts</a></p>
        </article>

        <section style={{ background: "var(--sm-mint)" }}>
          <div className="sm-container" style={{ padding: "64px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
            <strong className="sm-heavy" style={{ fontSize: "clamp(26px, 3vw, 40px)", lineHeight: 1 }}>Your surf. Your story.</strong>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <a href="https://apps.apple.com/app/id6760191082" aria-label="Download on the App Store">
                <img src="/assets/Download_on_the_App_Store_Badge_US-UK_RGB_blk_092917.svg" alt="Download on the App Store" style={{ height: 52, width: "auto", display: "block" }} />
              </a>
              <a href="https://play.google.com/store/apps/details?id=com.joliebast.surfmateapp" aria-label="Get it on Google Play">
                <img src="/assets/GetItOnGooglePlay_Badge_Web_color_English.svg" alt="Get it on Google Play" style={{ height: 52, width: "auto", display: "block" }} />
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
