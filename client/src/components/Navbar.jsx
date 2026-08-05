import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import Avatar from './Avatar.jsx';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/map', label: 'Map' },
  { to: '/report', label: 'Report' },
  { to: '/events', label: 'Events' },
  { to: '/notices', label: 'Notices' },
  { to: '/lost-found', label: 'Lost & Found' },
  { to: '/tsg', label: 'TSG Feed' },
  { to: '/analytics', label: 'Analytics' },
];

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { openAuth } = useUI();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const navigate = useNavigate();

  const close = () => setMenuOpen(false);

  return (
    <nav className="navbar glass">
      <Link to="/" className="brand" onClick={close}>
        <span className="brand-mark" aria-hidden>
          <svg viewBox="0 0 64 64" width="26" height="26">
            <defs>
              <linearGradient id="nbg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#2563eb" />
                <stop offset="0.55" stopColor="#4f46e5" />
                <stop offset="1" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
            <path d="M32 3 L56 12 V32 C56 47 45 57 32 61 C19 57 8 47 8 32 V12 Z" fill="url(#nbg)" />
            <path d="M32 20 c-6 0 -10.5 4.5 -10.5 10.5 c0 7.5 10.5 17 10.5 17 s10.5 -9.5 10.5 -17 c0 -6 -4.5 -10.5 -10.5 -10.5 z" fill="#fff" />
            <circle cx="32" cy="30.5" r="4.6" fill="url(#nbg)" />
          </svg>
        </span>
        <span className="brand-text">
          Campus<span>Guard</span>
        </span>
      </Link>

      <button
        className="nav-burger icon-btn"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="Toggle menu"
      >
        {menuOpen ? '✕' : '☰'}
      </button>

      <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={close}
          >
            {l.label}
          </NavLink>
        ))}
        {user && (
          <NavLink to="/dashboard" className="nav-link" onClick={close}>
            Dashboard
          </NavLink>
        )}

        <div className="nav-actions">
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {user ? (
            <div className="user-menu-wrap">
              <button
                className="user-chip"
                onClick={() => setUserMenu((v) => !v)}
              >
                <Avatar name={user.name} color={user.avatarColor} size={30} />
                <span className="user-chip-name">{user.name?.split(' ')[0]}</span>
              </button>
              {userMenu && (
                <div className="user-menu glass" onMouseLeave={() => setUserMenu(false)}>
                  <div className="user-menu-head">
                    <strong>{user.name}</strong>
                    <span className="role-tag">{user.role}</span>
                  </div>
                  <button onClick={() => { setUserMenu(false); close(); navigate('/profile'); }}>
                    Profile
                  </button>
                  <button onClick={() => { setUserMenu(false); close(); navigate('/dashboard'); }}>
                    Dashboard
                  </button>
                  {isAdmin && (
                    <button onClick={() => { setUserMenu(false); close(); navigate('/admin'); }}>
                      Admin Console
                    </button>
                  )}
                  <button className="danger" onClick={() => { logout(); setUserMenu(false); close(); }}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={() => { openAuth('login'); close(); }}>
              Sign in
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
