import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LocationPickerMap from './LocationPickerMap.jsx';
import ImageUpload from './ImageUpload.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { createPost } from '../services/api.js';
import { CATEGORY_GROUPS } from '../config/campus.js';

/**
 * Report an issue — the core reporting workflow. Category selection drives
 * the map layer + marker colour; construction maps to a maintenance post.
 */
export default function ReportForm({ initialLocation }) {
  const { user } = useAuth();
  const { addPost } = usePosts();
  const { showToast } = useUI();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    category: '', title: '', description: '', locationName: '', priority: 'medium',
  });
  const [location, setLocation] = useState(initialLocation || null);
  const [image, setImage] = useState(null);
  const [anonymous, setAnonymous] = useState(!user);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.category) return setError('Please choose a category.');
    if (!location) return setError('Please set a location on the map.');
    setBusy(true);
    try {
      const type = form.category === 'construction' ? 'maintenance' : 'incident';
      const fd = new FormData();
      fd.append('type', type);
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
      fd.append('latitude', location.lat);
      fd.append('longitude', location.lng);
      fd.append('isAnonymous', String(anonymous));
      if (image) fd.append('image', image);
      const post = await createPost(fd);
      addPost(post);
      showToast('Report submitted — thank you!');
      navigate('/map');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit the report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form report-form" onSubmit={submit}>
      <div className="form-section">
        <label className="section-label">1 · What are you reporting?</label>
        <div className="category-grid">
          {CATEGORY_GROUPS.map((group) => (
            <div key={group.group} className="category-group">
              <span className="category-group-title" style={{ color: group.color }}>{group.group}</span>
              <div className="category-chips">
                {group.categories.map((c) => (
                  <button
                    type="button"
                    key={c.key}
                    className={`cat-chip ${form.category === c.key ? 'selected' : ''}`}
                    style={{ '--c': group.color }}
                    onClick={() => setForm((f) => ({ ...f, category: c.key }))}
                  >
                    <span>{c.icon}</span> {c.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="form-section">
        <label className="section-label">2 · Details</label>
        <label className="field">
          <span>Title</span>
          <input value={form.title} onChange={set('title')} required minLength={3} placeholder="e.g. Streetlight out near LLR Hall" />
        </label>
        <label className="field">
          <span>Description</span>
          <textarea value={form.description} onChange={set('description')} rows={3} placeholder="Describe what you saw…" />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Nearest building / place</span>
            <input value={form.locationName} onChange={set('locationName')} placeholder="e.g. Nalanda Complex" />
          </label>
          <label className="field">
            <span>Priority</span>
            <select value={form.priority} onChange={set('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </label>
        </div>
        <ImageUpload onChange={setImage} />
      </div>

      <div className="form-section">
        <label className="section-label">3 · Pin the location</label>
        <LocationPickerMap value={location} onPick={setLocation} />
      </div>

      <label className="checkbox-field">
        <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
        <span>Report anonymously {user ? '' : '(you are not signed in)'}</span>
      </label>

      {error && <p className="form-error">{error}</p>}
      <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
        {busy ? 'Submitting…' : 'Submit report'}
      </button>
    </form>
  );
}
