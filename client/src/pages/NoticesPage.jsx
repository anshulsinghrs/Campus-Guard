import { useEffect, useState } from 'react';
import Modal from '../components/Modal.jsx';
import NoticeForm from '../components/NoticeForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { PriorityBadge } from '../components/Badge.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { fetchNotices } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { categoryLabel, categoryIcon, NOTICE_CATEGORIES } from '../config/campus.js';
import { timeAgo, formatDate } from '../utils/format.js';

export default function NoticesPage() {
  const { isAdmin } = useAuth();
  const { setSelectedPost } = usePosts();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [cat, setCat] = useState('all');

  const load = () => {
    setLoading(true);
    fetchNotices().then((d) => setNotices(d.posts || [])).catch(() => setNotices([])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = cat === 'all' ? notices : notices.filter((n) => n.category === cat);

  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <h1>📢 Notice Board</h1>
          <p className="muted">Official announcements from administration &amp; security.</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Publish notice</button>
        )}
      </header>

      <div className="chip-filter">
        <button className={cat === 'all' ? 'active' : ''} onClick={() => setCat('all')}>All</button>
        {NOTICE_CATEGORIES.map((c) => (
          <button key={c.key} className={cat === c.key ? 'active' : ''} onClick={() => setCat(c.key)}>{c.icon} {c.label}</button>
        ))}
      </div>

      {loading ? (
        <div className="page-loading">Loading notices…</div>
      ) : filtered.length ? (
        <ul className="notice-list">
          {filtered.map((n) => (
            <li key={n._id} className="notice-item glass" onClick={() => setSelectedPost(n)} style={{ '--accent': n.priority === 'critical' ? '#dc2626' : '#eab308' }}>
              <div className="notice-icon">{categoryIcon(n.category)}</div>
              <div className="notice-main">
                <div className="notice-top">
                  <h3>{n.title}</h3>
                  <PriorityBadge priority={n.priority} />
                </div>
                {n.description && <p>{n.description}</p>}
                <div className="notice-meta">
                  <span>{categoryLabel(n.category)}</span>
                  <span>·</span>
                  <span>{n.locationName || 'Campus-wide'}</span>
                  <span>·</span>
                  <span>{timeAgo(n.createdAt)}</span>
                  {n.validUntil && <><span>·</span><span>valid till {formatDate(n.validUntil)}</span></>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon="📭" title="No notices" message="There are no active notices right now." />
      )}

      {showForm && (
        <Modal title="Publish an official notice" onClose={() => setShowForm(false)} size="md">
          <NoticeForm onDone={() => { setShowForm(false); load(); }} />
        </Modal>
      )}
    </div>
  );
}
