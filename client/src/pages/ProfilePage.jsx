import { useState } from 'react';
import Avatar from '../components/Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { prettify } from '../config/campus.js';

export default function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const { showToast } = useUI();
  const [form, setForm] = useState({
    name: user?.name || '', hall: user?.hall || '', department: user?.department || '', rollNumber: user?.rollNumber || '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile(form);
      showToast('Profile updated.');
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;

  return (
    <div className="page narrow">
      <header className="page-header"><h1>Your profile</h1></header>

      <div className="card glass card-pad profile-head">
        <Avatar name={user.name} color={user.avatarColor} size={72} />
        <div>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <span className="role-tag lg">{prettify(user.role)}</span>
        </div>
      </div>

      <form className="card glass card-pad form" onSubmit={save}>
        <h3 className="card-title">Edit details</h3>
        <label className="field"><span>Full name</span><input value={form.name} onChange={set('name')} /></label>
        <div className="field-row">
          <label className="field"><span>Hall</span><input value={form.hall} onChange={set('hall')} placeholder="e.g. Nehru Hall" /></label>
          <label className="field"><span>Department</span><input value={form.department} onChange={set('department')} placeholder="e.g. CSE" /></label>
        </div>
        <label className="field"><span>Roll number</span><input value={form.rollNumber} onChange={set('rollNumber')} placeholder="e.g. 22CS10012" /></label>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          <button type="button" className="btn btn-ghost danger" onClick={logout}>Sign out</button>
        </div>
      </form>
    </div>
  );
}
