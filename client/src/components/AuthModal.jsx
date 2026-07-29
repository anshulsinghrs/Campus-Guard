import { useState } from 'react';
import Modal from './Modal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';

const ROLE_OPTIONS = [
  { key: 'student', label: 'Student' },
  { key: 'faculty', label: 'Faculty' },
  { key: 'club', label: 'Club / Society' },
];

export default function AuthModal() {
  const { authMode, closeAuth, showToast } = useUI();
  const { login, register } = useAuth();
  const [mode, setMode] = useState(authMode || 'login');
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'student', hall: '', department: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        showToast(`Welcome back, ${u.name.split(' ')[0]}!`);
      } else {
        const res = await register(form);
        if (res.token) showToast('Account created — you are signed in.');
        else showToast(res.message || 'Account created.');
      }
      closeAuth();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={mode === 'login' ? 'Sign in to Campus Guard' : 'Create your account'}
      subtitle={mode === 'login' ? 'Report issues, publish events and more.' : 'Join the campus community.'}
      onClose={closeAuth}
      size="sm"
    >
      <form className="form" onSubmit={submit}>
        {mode === 'register' && (
          <label className="field">
            <span>Full name</span>
            <input value={form.name} onChange={set('name')} required minLength={2} placeholder="e.g. Aarav Sharma" />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" value={form.email} onChange={set('email')} required placeholder="you@kgpian.iitkgp.ac.in" />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={form.password} onChange={set('password')} required minLength={6} placeholder="••••••••" />
        </label>

        {mode === 'register' && (
          <>
            <label className="field">
              <span>I am a…</span>
              <select value={form.role} onChange={set('role')}>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.key} value={r.key}>{r.label}</option>
                ))}
              </select>
            </label>
            <div className="field-row">
              <label className="field">
                <span>Hall (optional)</span>
                <input value={form.hall} onChange={set('hall')} placeholder="e.g. Nehru Hall" />
              </label>
              <label className="field">
                <span>Department (optional)</span>
                <input value={form.department} onChange={set('department')} placeholder="e.g. CSE" />
              </label>
            </div>
          </>
        )}

        {error && <p className="form-error">{error}</p>}

        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>

      <p className="auth-switch">
        {mode === 'login' ? "Don't have an account?" : 'Already registered?'}{' '}
        <button className="link-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'Sign up' : 'Sign in'}
        </button>
      </p>
      <p className="auth-demo">
        Demo: <code>admin@campusguard.in</code> / <code>password123</code>
      </p>
    </Modal>
  );
}
