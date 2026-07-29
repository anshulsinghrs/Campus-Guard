import { useEffect, useState } from 'react';
import StatCard from '../components/StatCard.jsx';
import { StatusBadge } from '../components/Badge.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import * as api from '../services/api.js';
import { ROLES, STATUS_META, typeLabel, categoryLabel } from '../config/campus.js';
import { timeAgo } from '../utils/format.js';

const TABS = ['Overview', 'Moderation', 'Users', 'Export'];

export default function AdminPage() {
  const [tab, setTab] = useState('Overview');
  const { showToast } = useUI();
  const { setSelectedPost, reload } = usePosts();
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);

  const loadStats = () => api.adminStats().then(setStats).catch(() => {});
  const loadPosts = () => api.adminListPosts().then((d) => setPosts(d.posts || [])).catch(() => {});
  const loadUsers = () => api.adminListUsers().then((d) => setUsers(d.users || [])).catch(() => {});

  useEffect(() => { loadStats(); }, []);
  useEffect(() => {
    if (tab === 'Moderation') loadPosts();
    if (tab === 'Users') loadUsers();
  }, [tab]);

  const setStatus = async (id, status) => {
    await api.adminSetStatus(id, status);
    setPosts((p) => p.map((x) => (x._id === id ? { ...x, status } : x)));
    reload();
    showToast(`Marked ${STATUS_META[status]?.label}`);
  };
  const del = async (id) => {
    await api.adminDeletePost(id);
    setPosts((p) => p.filter((x) => x._id !== id));
    reload();
    showToast('Post deleted');
  };
  const setRole = async (id, role) => {
    await api.adminSetRole(id, role);
    setUsers((u) => u.map((x) => (x._id === id ? { ...x, role } : x)));
    showToast('Role updated');
  };

  return (
    <div className="page">
      <header className="page-header"><h1>🛡️ Admin Console</h1><p className="muted">Moderation, users and data export.</p></header>

      <div className="admin-tabs">
        {TABS.map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="stat-grid">
          <StatCard icon="🗂️" label="Total posts" value={stats?.total ?? '—'} accent="#2563eb" />
          <StatCard icon="⏳" label="Pending approval" value={stats?.pending ?? '—'} accent="#ea580c" />
          <StatCard icon="👥" label="Registered users" value={stats?.users ?? '—'} accent="#7c3aed" />
          <StatCard icon="✅" label="Resolved" value={(stats?.byStatus || []).find((s) => s.label === 'resolved')?.count ?? 0} accent="#16a34a" />
        </div>
      )}

      {tab === 'Moderation' && (
        <div className="table-wrap card glass">
          <table className="admin-table">
            <thead><tr><th>Title</th><th>Type</th><th>Status</th><th>When</th><th>Actions</th></tr></thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p._id}>
                  <td><button className="link-btn" onClick={() => setSelectedPost(p)}>{p.title}</button></td>
                  <td>{typeLabel(p.type)}<br /><small className="muted">{categoryLabel(p.category)}</small></td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{timeAgo(p.createdAt)}</td>
                  <td className="admin-actions">
                    <select value={p.status} onChange={(e) => setStatus(p._id, e.target.value)}>
                      {Object.keys(STATUS_META).map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
                    </select>
                    <button className="icon-btn danger" onClick={() => del(p._id)} title="Delete">🗑️</button>
                  </td>
                </tr>
              ))}
              {!posts.length && <tr><td colSpan={5} className="muted center">No posts.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Users' && (
        <div className="table-wrap card glass">
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Affiliation</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td className="muted">{u.email}</td>
                  <td>
                    <select value={u.role} onChange={(e) => setRole(u._id, e.target.value)}>
                      {ROLES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                    </select>
                  </td>
                  <td className="muted">{u.hall || u.department || '—'}</td>
                </tr>
              ))}
              {!users.length && <tr><td colSpan={4} className="muted center">No users.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Export' && (
        <div className="card glass card-pad export-card">
          <h3 className="card-title">Export campus data</h3>
          <p className="muted">Download every post for offline analysis or GIS tools.</p>
          <div className="export-btns">
            <button className="btn btn-primary" onClick={() => api.adminDownloadExport('json')}>Download JSON</button>
            <button className="btn btn-ghost" onClick={() => api.adminDownloadExport('geojson')}>Download GeoJSON</button>
            <button className="btn btn-ghost" onClick={() => api.adminDownloadExport('csv')}>Download CSV</button>
          </div>
          <p className="muted small">Exports are generated on demand and downloaded to your device.</p>
        </div>
      )}
    </div>
  );
}
