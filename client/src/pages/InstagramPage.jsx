import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { fetchInstagram } from '../services/api.js';
import { TSG_ACCOUNT } from '../services/instagram.js';
import { categoryIcon, categoryLabel, LAYERS } from '../config/campus.js';
import { timeAgo } from '../utils/format.js';

const ACCENT = LAYERS.instagram.color;

// A single TSG post tile. Image when available, otherwise an Instagram-gradient
// placeholder with the post's category icon. Clicking opens the detail view;
// the location badge and the Instagram link are always visible.
function IgCard({ post, onOpen }) {
  return (
    <article className="ig-card glass" style={{ '--accent': ACCENT }}>
      <button className="ig-card-media" onClick={() => onOpen(post)} aria-label="Open post">
        {post.imageUrl || post.thumbnailUrl ? (
          <img src={post.imageUrl || post.thumbnailUrl} alt="" loading="lazy" />
        ) : (
          <span className="ig-card-media-ph" aria-hidden>
            {categoryIcon(post.category) || '📸'}
          </span>
        )}
        {post.mediaType === 'VIDEO' && <span className="ig-badge-media">▶</span>}
        {post.mediaType === 'CAROUSEL_ALBUM' && <span className="ig-badge-media">▦</span>}
      </button>

      <div className="ig-card-body">
        <p className="ig-card-caption" onClick={() => onOpen(post)}>
          {post.title}
        </p>
        <div className="ig-card-meta">
          <span className="ig-loc" title="Resolved campus location">📍 {post.locationName}</span>
          <span className="ig-time">{timeAgo(post.createdAt)}</span>
        </div>
        <div className="ig-card-foot">
          <span className="ig-cat">{categoryIcon(post.category)} {categoryLabel(post.category)}</span>
          <a className="ig-open" href={post.permalink || TSG_ACCOUNT.url} target="_blank" rel="noreferrer">
            Instagram ↗
          </a>
        </div>
      </div>
    </article>
  );
}

export default function InstagramPage() {
  const { setSelectedPost } = usePosts();
  const [feed, setFeed] = useState({ posts: [], demo: false, account: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchInstagram()
      .then((d) => alive && setFeed(d || { posts: [] }))
      .catch(() => alive && setFeed({ posts: [] }))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const posts = useMemo(
    () => [...(feed.posts || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [feed]
  );

  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <h1>📸 TSG on Instagram</h1>
          <p className="muted">
            Live activity from{' '}
            <a href={TSG_ACCOUNT.url} target="_blank" rel="noreferrer" className="ig-handle-link">
              @{TSG_ACCOUNT.handle}
            </a>{' '}
            — the Technology Students' Gymkhana. Each post is placed on the{' '}
            <Link to="/map">campus map</Link> at its venue.
          </p>
        </div>
        <a className="btn btn-primary btn-ig" href={TSG_ACCOUNT.url} target="_blank" rel="noreferrer">
          Follow @{TSG_ACCOUNT.handle}
        </a>
      </header>

      {feed.demo && (
        <div className="ig-note glass">
          <span>ℹ️</span>
          <p>
            Showing a curated sample of TSG activity. Connect the backend Instagram
            integration (set <code>INSTAGRAM_ACCESS_TOKEN</code>) to stream live posts.
          </p>
        </div>
      )}

      {loading ? (
        <div className="page-loading">Loading TSG feed…</div>
      ) : posts.length ? (
        <div className="ig-grid">
          {posts.map((p) => (
            <IgCard key={p._id} post={p} onOpen={setSelectedPost} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="📸"
          title="No Instagram activity yet"
          message="Once the TSG feed is connected, its latest posts will appear here and on the map."
        />
      )}
    </div>
  );
}
