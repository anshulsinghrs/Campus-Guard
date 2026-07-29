import { useState } from 'react';
import LocationPickerMap from './LocationPickerMap.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { createNotice } from '../services/api.js';
import { NOTICE_CATEGORIES } from '../config/campus.js';

export default function NoticeForm({ onDone }) {
  const { addPost } = usePosts();
  const { showToast } = useUI();
  const [form, setForm] = useState({
    category: 'academic_notice', title: '', description: '', priority: 'medium', locationName: '', validUntil: '',
  });
  const [location, setLocation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
      if (location) { fd.append('latitude', location.lat); fd.append('longitude', location.lng); }
      const post = await createNotice(fd);
      addPost(post);
      showToast('Notice published.');
      onDone?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not publish the notice.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="field-row">
        <label className="field">
          <span>Notice type</span>
          <select value={form.category} onChange={set('category')}>
            {NOTICE_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.icon} {c.label}</option>)}
          </select>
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
      <label className="field"><span>Title</span><input value={form.title} onChange={set('title')} required minLength={3} placeholder="e.g. Scheduled power shutdown" /></label>
      <label className="field"><span>Details</span><textarea value={form.description} onChange={set('description')} rows={3} placeholder="Notice body…" /></label>
      <div className="field-row">
        <label className="field"><span>Area / building</span><input value={form.locationName} onChange={set('locationName')} placeholder="e.g. Nehru Hall / Campus-wide" /></label>
        <label className="field"><span>Valid until</span><input type="date" value={form.validUntil} onChange={set('validUntil')} /></label>
      </div>
      <div className="field">
        <span>Location on map (optional)</span>
        <LocationPickerMap value={location} onPick={setLocation} />
      </div>
      {error && <p className="form-error">{error}</p>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Publishing…' : 'Publish notice'}</button>
    </form>
  );
}
