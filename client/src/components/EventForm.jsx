import { useState } from 'react';
import LocationPickerMap from './LocationPickerMap.jsx';
import ImageUpload from './ImageUpload.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { createEvent } from '../services/api.js';
import { EVENT_CATEGORIES } from '../config/campus.js';

export default function EventForm({ onDone }) {
  const { addPost } = usePosts();
  const { showToast } = useUI();
  const [form, setForm] = useState({
    category: 'technical', title: '', description: '', organizer: '',
    eventDate: '', eventTime: '', venue: '', registrationLink: '', locationName: '',
  });
  const [location, setLocation] = useState(null);
  const [image, setImage] = useState(null);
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
      if (image) fd.append('image', image);
      const post = await createEvent(fd);
      addPost(post);
      showToast('Event published!');
      onDone?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not publish the event.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="field-row">
        <label className="field">
          <span>Title</span>
          <input value={form.title} onChange={set('title')} required minLength={3} placeholder="e.g. Kshitij Tech Fest" />
        </label>
        <label className="field">
          <span>Category</span>
          <select value={form.category} onChange={set('category')}>
            {EVENT_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.icon} {c.label}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Description</span>
        <textarea value={form.description} onChange={set('description')} rows={3} placeholder="What's happening?" />
      </label>
      <div className="field-row">
        <label className="field"><span>Organizer</span><input value={form.organizer} onChange={set('organizer')} placeholder="Club / department" /></label>
        <label className="field"><span>Venue</span><input value={form.venue} onChange={set('venue')} placeholder="e.g. Netaji Auditorium" /></label>
      </div>
      <div className="field-row">
        <label className="field"><span>Date</span><input type="date" value={form.eventDate} onChange={set('eventDate')} /></label>
        <label className="field"><span>Time</span><input value={form.eventTime} onChange={set('eventTime')} placeholder="e.g. 6:00 PM onwards" /></label>
      </div>
      <label className="field"><span>Registration link (optional)</span><input value={form.registrationLink} onChange={set('registrationLink')} placeholder="https://…" /></label>
      <ImageUpload onChange={setImage} label="Poster (optional)" />
      <div className="field">
        <span>Location on map (optional)</span>
        <LocationPickerMap value={location} onPick={setLocation} />
      </div>
      {error && <p className="form-error">{error}</p>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Publishing…' : 'Publish event'}</button>
    </form>
  );
}
