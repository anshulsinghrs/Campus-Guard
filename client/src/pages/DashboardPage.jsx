import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../components/StatCard.jsx';
import PostCard from '../components/PostCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { StatusBadge } from '../components/Badge.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchSummary, fetchPosts } from '../services/api.js';
import { categoryIcon, categoryLabel, typeLabel } from '../config/campus.js';
import { timeAgo } from '../utils/format.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const { setSelectedPost } = usePosts();
  const [summary, setSummary] = useState(null);
  const [mine, setMine] = useState([]);
  const [saved, setSaved] = useState([]);
  const [tab, setTab] = useState('mine');

  useEffect(() => {
    fetchSummary().then(setSummary).catch(() => {});
    fetchPosts({ mine: true }).then((d) => setMine(d.posts || [])).catch(() => {});
    fetchPosts({ bookmarked: true }).then((d) => setSaved(d.posts || [])).catch(() => {});
  }, []);

  return (
    <div className="page">
      <header className="page-header">
        <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="muted">Here's what's happening across {`the campus`} today.</p>
      </header>

      <div className="stat-grid">
        <StatCard icon="🚨" label="Open reports" value={summary?.openReports ?? '—'} accent="#dc2626" />
        <StatCard icon="✅" label="Resolved reports" value={summary?.resolvedReports ?? '—'} accent="#16a34a" />
        <StatCard icon="🎉" label="Upcoming events" value={summary?.todaysEvents ?? '—'} accent="#2563eb" />
        <StatCard icon="📢" label="Active notices" value={summary?.activeNotices ?? '—'} accent="#eab308" />
        <StatCard icon="🎒" label="Lost & found" value={summary?.lostItems ?? '—'} accent="#7c3aed" />
      </div>

      <div className="dash-grid">
        <section className="dash-col">
          <div className="dash-tabs">
            <button className={tab === 'mine' ? 'active' : ''} onClick={() => setTab('mine')}>My reports ({mine.length})</button>
            <button className={tab === 'saved' ? 'active' : ''} onClick={() => setTab('saved')}>Bookmarks ({saved.length})</button>
          </div>
          {(tab === 'mine' ? mine : saved).length ? (
            <div className="card-grid">
              {(tab === 'mine' ? mine : saved).map((p) => <PostCard key={p._id} post={p} />)}
            </div>
          ) : (
            <EmptyState
              icon={tab === 'mine' ? '📝' : '🔖'}
              title={tab === 'mine' ? 'No reports yet' : 'No bookmarks yet'}
              message={tab === 'mine' ? 'Reports you submit will appear here.' : 'Save posts to find them here later.'}
              action={<Link to="/report" className="btn btn-primary btn-sm">Report an issue</Link>}
            />
          )}
        </section>

        <aside className="dash-side">
          <div className="card glass card-pad">
            <h3 className="card-title">Recent activity</h3>
            <ul className="activity-list">
              {(summary?.recent || []).map((r) => (
                <li key={r._id} onClick={() => setSelectedPost(r)}>
                  <span className="activity-icon">{categoryIcon(r.category)}</span>
                  <div className="activity-main">
                    <span className="activity-title">{r.title}</span>
                    <span className="activity-sub">{typeLabel(r.type)} · {timeAgo(r.createdAt)}</span>
                  </div>
                  {r.status && <StatusBadge status={r.status} />}
                </li>
              ))}
              {!summary?.recent?.length && <p className="muted">No recent activity.</p>}
            </ul>
          </div>

          <Link to="/map" className="card glass card-pad map-preview-card">
            <div className="map-preview-icon">🗺️</div>
            <div>
              <h3 className="card-title">Open the campus map</h3>
              <p className="muted">See every report, event and notice live.</p>
            </div>
            <span className="map-preview-arrow">→</span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
