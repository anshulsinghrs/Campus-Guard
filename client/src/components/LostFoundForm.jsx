import { useState } from 'react';
import LocationPickerMap from './LocationPickerMap.jsx';
import ImageUpload from './ImageUpload.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePosts } from '../context/PostContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { createLostFound } from '../services/api.js';

export default function LostFoundForm({ onDone }) {
  const { user } = useAuth();
  const { addPost } = usePosts();
  const { showToast } = useUI();
  const [form, setForm] = useState({
    lostType: 'lost', title: '', description: '', locationName: '', contactInfo: '',
  });
  const [location, setLocation] = useState(null);
  const [image, setImage] = useState(null);
  const [anonymous, setAnonymous] = useState(!user);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!location) return setError('Please set where the item was lost/found.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('category', 'lost_found');
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
      fd.append('latitude', location.lat);
      fd.append('longitude', location.lng);
      fd.append('isAnonymous', String(anonymous));
      if (image) fd.append('image', image);
      const post = await createLostFound(fd);
      addPost(post);
      showToast('Posted to Lost & Found.');
      onDone?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not post the item.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="segmented">
        <button type="button" className={form.lostType === 'lost' ? 'active' : ''} onClick={() => setForm((f) => ({ ...f, lostType: 'lost' }))}>😔 I lost something</button>
        <button type="button" className={form.lostType === 'found' ? 'active' : ''} onClick={() => setForm((f) => ({ ...f, lostType: 'found' }))}>😊 I found something</button>
      </div>
      <label className="field"><span>Item name</span><input value={form.title} onChange={set('title')} required minLength={2} placeholder="e.g. Black JBL headphones" /></label>
      <label className="field"><span>Description</span><textarea value={form.description} onChange={set('description')} rows={3} placeholder="Colour, brand, distinguishing marks…" /></label>
      <div className="field-row">
        <label className="field"><span>Where</span><input value={form.locationName} onChange={set('locationName')} placeholder="e.g. Central Library" /></label>
        <label className="field"><span>Contact</span><input value={form.contactInfo} onChange={set('contactInfo')} placeholder="Email / phone" /></label>
      </div>
      <ImageUpload onChange={setImage} />
      <div className="field">
        <span>Pin the location</span>
        <LocationPickerMap value={location} onPick={setLocation} />
      </div>
      <label className="checkbox-field">
        <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
        <span>Post anonymously</span>
      </label>
      {error && <p className="form-error">{error}</p>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Posting…' : 'Post item'}</button>
    </form>
  );
}
