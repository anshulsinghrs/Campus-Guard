import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { StatusBadge, PriorityBadge, LayerBadge } from './Badge.jsx';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import * as api from '../services/api.js';
import { categoryLabel, typeLabel, STATUS_META } from '../config/campus.js';
import { formatDateTime, timeAgo } from '../utils/format.js';

export default function PostDetail({ post: initial, onClose }) {
  const { user, isAdmin } = useAuth();
  const { reload } = usePosts();
  const { openAuth, showToast } = useUI();
  const [post, setPost] = useState(initial);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const isSocial = post._source === 'instagram' || post.type === 'social';

  // Fetch the full record (comments, populated refs) on open. Instagram feed
  // items are external and already complete — there's no /posts/:id to fetch.
  useEffect(() => {
    if (initial._source === 'instagram' || initial.type === 'social') {
      setPost(initial);
      return;
    }
    api.fetchPost(initial._id).then(setPost).catch(() => {});
  }, [initial._id]);

  const img = api.resolveImageUrl(post.imageUrl || post.thumbnailUrl);
  const bookmarked = user && post.bookmarkedBy?.some((b) => String(b) === user.id);
  const upvoted = user && post.upvotedBy?.some((b) => String(b) === user.id);

  const requireAuth = () => {
    if (!user) { openAuth('login'); return false; }
    return true;
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!requireAuth() || !comment.trim()) return;
    setBusy(true);
    try {
      const c = await api.addComment(post._id, comment.trim());
      setPost((p) => ({ ...p, comments: [...(p.comments || []), c] }));
      setComment('');
    } finally {
      setBusy(false);
    }
  };

  const onBookmark = async () => {
    if (!requireAuth()) return;
    const { bookmarked } = await api.toggleBookmark(post._id);
    setPost((p) => {
      const list = new Set((p.bookmarkedBy || []).map(String));
      bookmarked ? list.add(user.id) : list.delete(user.id);
      return { ...p, bookmarkedBy: [...list] };
    });
    showToast(bookmarked ? 'Bookmarked' : 'Removed bookmark');
  };

  const onUpvote = async () => {
    if (!requireAuth()) return;
    const { upvoted } = await api.toggleUpvote(post._id);
    setPost((p) => {
      const list = new Set((p.upvotedBy || []).map(String));
      upvoted ? list.add(user.id) : list.delete(user.id);
      return { ...p, upvotedBy: [...list] };
    });
  };

  const changeStatus = async (status) => {
    const updated = await api.adminSetStatus(post._id, status);
    setPost((p) => ({ ...p, status: updated.status }));
    reload();
    showToast(`Marked ${STATUS_META[status]?.label || status}`);
  };

  return (
    <Modal
      onClose={onClose}
      size="lg"
      title={post.title}
      subtitle={`${typeLabel(post.type)} · ${categoryLabel(post.category)}`}
    >
      <div className="detail">
        {img && <img className="detail-img" src={img} alt="" />}

        <div className="detail-badges">
          <LayerBadge post={post} />
          {post.type !== 'event' && post.type !== 'notice' && <StatusBadge status={post.status} />}
          <PriorityBadge priority={post.priority} />
          {post.lostType && <span className="badge badge-outline">{post.lostType === 'lost' ? 'Lost item' : 'Found item'}</span>}
        </div>

        {post.description && <p className="detail-desc">{post.description}</p>}

        <div className="detail-grid">
          {post.locationName && <Info label="Location" value={post.locationName} />}
          {isSocial && (
            <>
              <Info label="Posted by" value={`@${post.handle || 'tsg.iitkharagpur'}`} />
              {post.permalink && (
                <Info
                  label="Source"
                  value={<a href={post.permalink} target="_blank" rel="noreferrer">View on Instagram ↗</a>}
                />
              )}
            </>
          )}
          {post.type === 'event' && (
            <>
              {post.organizer && <Info label="Organizer" value={post.organizer} />}
              {post.eventDate && <Info label="Date" value={formatDateTime(post.eventDate)} />}
              {post.eventTime && <Info label="Time" value={post.eventTime} />}
              {post.venue && <Info label="Venue" value={post.venue} />}
              {post.registrationLink && (
                <Info label="Register" value={<a href={post.registrationLink} target="_blank" rel="noreferrer">Registration link ↗</a>} />
              )}
            </>
          )}
          {post.type === 'notice' && post.validUntil && (
            <Info label="Valid until" value={formatDateTime(post.validUntil)} />
          )}
          {post.contactInfo && <Info label="Contact" value={post.contactInfo} />}
          <Info
            label={isSocial ? 'Posted' : 'Reported'}
            value={`${timeAgo(post.createdAt)} · ${post.isAnonymous ? 'Anonymous' : post.createdByName || 'Campus'}`}
          />
        </div>

        {/* Instagram source CTA */}
        {isSocial && post.permalink && (
          <div className="detail-actions">
            <a className="btn btn-primary btn-ig" href={post.permalink} target="_blank" rel="noreferrer">
              📸 Open on Instagram ↗
            </a>
          </div>
        )}

        {/* Engagement */}
        {!isSocial && (
          <div className="detail-actions">
            <button className={`chip-btn ${upvoted ? 'active' : ''}`} onClick={onUpvote}>
              👍 {post.upvotedBy?.length || 0}
            </button>
            <button className={`chip-btn ${bookmarked ? 'active' : ''}`} onClick={onBookmark}>
              {bookmarked ? '🔖 Saved' : '🔖 Save'}
            </button>
          </div>
        )}

        {/* Staff status controls */}
        {!isSocial && isAdmin && post.type !== 'event' && post.type !== 'notice' && (
          <div className="detail-staff">
            <span className="detail-staff-label">Update status:</span>
            {Object.keys(STATUS_META).map((s) => (
              <button
                key={s}
                className={`status-btn ${post.status === s ? 'active' : ''}`}
                style={{ '--c': STATUS_META[s].color }}
                onClick={() => changeStatus(s)}
              >
                {STATUS_META[s].label}
              </button>
            ))}
          </div>
        )}

        {/* Comments */}
        {!isSocial && (
        <div className="detail-comments">
          <h4>Comments ({post.comments?.length || 0})</h4>
          <ul className="comment-list">
            {(post.comments || []).map((c, i) => (
              <li key={c._id || i} className="comment">
                <Avatar name={c.authorName} size={30} />
                <div>
                  <div className="comment-head">
                    <strong>{c.authorName}</strong>
                    <span>{timeAgo(c.createdAt)}</span>
                  </div>
                  <p>{c.text}</p>
                </div>
              </li>
            ))}
            {!post.comments?.length && <p className="muted">No comments yet — start the conversation.</p>}
          </ul>
          <form className="comment-form" onSubmit={submitComment}>
            <input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={user ? 'Add a comment…' : 'Sign in to comment'}
              onFocus={() => !user && openAuth('login')}
            />
            <button className="btn btn-primary btn-sm" disabled={busy || !comment.trim()}>Post</button>
          </form>
        </div>
        )}
      </div>
    </Modal>
  );
}

function Info({ label, value }) {
  return (
    <div className="info-item">
      <span className="info-label">{label}</span>
      <span className="info-value">{value}</span>
    </div>
  );
}
