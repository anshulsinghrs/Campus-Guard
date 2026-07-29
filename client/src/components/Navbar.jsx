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
        <span className="brand-mark" aria-hidden>🛡️</span>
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
