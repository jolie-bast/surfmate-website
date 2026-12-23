import { BLOG_CATEGORY_LABEL, blogDateLabel, blogPath } from "../lib/blog";

export const blogMetaLine = (post) => `${BLOG_CATEGORY_LABEL[post.category] ?? post.category} · ${blogDateLabel(post.published_at)}`;

function Cover({ post, lazy }) {
  return post.cover_image_url ? (
    <img src={post.cover_image_url} alt="" loading={lazy ? "lazy" : undefined} className="sm-blog-img" />
  ) : (
    <div className="sm-blog-img" />
  );
}

// Grid card: no box, image rounded all around, text flush with the image's left edge.
export function BlogCard({ post }) {
  return (
    <a href={blogPath(post)} className="sm-blog-card">
      <Cover post={post} lazy />
      <div className="sm-blog-card-text">
        <p className="sm-blog-meta">{blogMetaLine(post)}</p>
        <h3>{post.title}</h3>
        {post.excerpt && <p className="sm-blog-teaser" style={{ fontSize: 15, WebkitLineClamp: 2 }}>{post.excerpt}</p>}
        <p className="sm-blog-author">by {post.author_name}</p>
      </div>
    </a>
  );
}

// Featured story, one clickable block. `textFirst` puts the text on the left (home page),
// otherwise the image is on the left (blog overview). On mobile the image is always on top.
export function BlogFeatured({ post, teaser, textFirst = false, showAuthor = true, lines = 3 }) {
  return (
    <a href={blogPath(post)} className={`sm-blog-card sm-blog-featured${textFirst ? " sm-blog-featured-text-first" : ""}`} aria-label={post.title}>
      <Cover post={post} />
      <div className="sm-blog-featured-text">
        <p className="sm-blog-meta">{blogMetaLine(post)}</p>
        <h2>{post.title}</h2>
        {teaser && <p className="sm-blog-teaser" style={{ WebkitLineClamp: lines }}>{teaser}</p>}
        {showAuthor && <p className="sm-blog-author">by {post.author_name}</p>}
        <span className="sm-blog-more">Read the story →</span>
      </div>
    </a>
  );
}
