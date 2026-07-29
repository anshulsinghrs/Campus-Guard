import { usePosts } from '../context/PostContext.jsx';
import { StatusBadge, LayerBadge } from './Badge.jsx';
import { resolveImageUrl } from '../services/api.js';
import { categoryLabel, categoryIcon, colorForPost } from '../config/campus.js';
import { timeAgo, formatDate } from '../utils/format.js';

/**
 * Universal card for any CampusPost — reused by Events, Notices, Lost &
 * Found, Dashboard and search results. Clicking opens the detail modal.
 */
export default function PostCard({ post }) {
  const { setSelectedPost } = usePosts();
  const accent = colorForPost(post);
  const img = resolveImageUrl(post.thumbnailUrl || post.imageUrl);

  return (
    <article
      className="post-card glass"
      style={{ '--accent': accent }}
      onClick={() => setSelectedPost(post)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && setSelectedPost(post)}
    >
      {img ? (
        <div className="post-card-img" style={{ backgroundImage: `url(${img})` }} />
      ) : (
        <div className="post-card-img post-card-img--placeholder" style={{ background: `${accent}22` }}>
          <span style={{ fontSize: 34 }}>{categoryIcon(post.category) || '📍'}</span>
        </div>
      )}
      <div className="post-card-body">
        <div className="post-card-badges">
          <LayerBadge post={post} />
          {post.type !== 'event' && post.type !== 'notice' && (
            <StatusBadge status={post.status} />
          )}
        </div>
        <h3 className="post-card-title">{post.title}</h3>
        {post.description && (
          <p className="post-card-desc">{post.description}</p>
        )}
        <div className="post-card-meta">
          {post.type === 'event' && post.eventDate ? (
            <span>📅 {formatDate(post.eventDate)}{post.venue ? ` · ${post.venue}` : ''}</span>
          ) : (
            <span>{categoryIcon(post.category)} {categoryLabel(post.category)}</span>
          )}
          <span className="dot">·</span>
          <span>{post.locationName || 'Campus'}</span>
        </div>
        <div className="post-card-foot">
          <span>{post.isAnonymous ? 'Anonymous' : post.createdByName || 'Campus'}</span>
          <span>{timeAgo(post.createdAt)}</span>
        </div>
      </div>
    </article>
  );
}
