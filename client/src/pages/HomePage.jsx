import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LAYER_ORDER, LAYERS, campusConfig } from '../config/campus.js';
import { fetchSummary } from '../services/api.js';
import { useUI } from '../context/UIContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  { icon: '🗺️', title: 'Interactive Campus Map', text: 'Every report, event and notice on one live, layered map of the campus.' },
  { icon: '🚨', title: 'Report in Seconds', text: 'Tap the map, pick a category, add a photo — anonymously if you prefer.' },
  { icon: '🎉', title: 'Discover Events', text: 'Fests, talks, workshops and matches — never miss what’s happening.' },
  { icon: '📢', title: 'Official Notices', text: 'Power shutdowns, road closures and emergencies, pinned to the map.' },
  { icon: '🎒', title: 'Lost & Found', text: 'Reunite with lost belongings across the campus community.' },
  { icon: '📊', title: 'Live Analytics', text: 'See trends, hotspots and resolution rates at a glance.' },
];

export default function HomePage() {
  const [stats, setStats] = useState(null);
  const { openAuth } = useUI();
  const { user } = useAuth();

  useEffect(() => {
    fetchSummary().then(setStats).catch(() => {});
  }, []);

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-glow" aria-hidden />
        <div className="hero-inner">
          <span className="hero-eyebrow">A real-time digital layer over {campusConfig.name}</span>
          <h1 className="hero-title">
            One campus. <span className="grad">One map.</span> Every update.
          </h1>
          <p className="hero-sub">
            Campus Guard unifies incident reporting, campus events, official notices and
            lost &amp; found into a single, beautiful, live platform.
          </p>
          <div className="hero-cta">
            <Link to="/map" className="btn btn-primary btn-lg">Open the map</Link>
            <Link to="/report" className="btn btn-ghost btn-lg">Report an issue</Link>
          </div>

          {stats && (
            <div className="hero-stats">
              <HeroStat value={stats.openReports} label="Open reports" />
              <HeroStat value={stats.todaysEvents} label="Upcoming events" />
              <HeroStat value={stats.activeNotices} label="Active notices" />
              <HeroStat value={stats.lostItems} label="Lost & found" />
            </div>
          )}
        </div>
      </section>

      <section className="layers-strip">
        {LAYER_ORDER.map((k) => (
          <span key={k} className="layer-pill" style={{ '--c': LAYERS[k].color }}>
            {LAYERS[k].icon} {LAYERS[k].label}
          </span>
        ))}
      </section>

      <section className="features">
        <h2 className="section-heading">Everything, in one place</h2>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature-card glass">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cta-band glass">
        <div>
          <h2>Ready to make campus better?</h2>
          <p>Join students, faculty and staff keeping {campusConfig.name} safe and connected.</p>
        </div>
        {user ? (
          <Link to="/dashboard" className="btn btn-primary btn-lg">Go to dashboard</Link>
        ) : (
          <button className="btn btn-primary btn-lg" onClick={() => openAuth('register')}>Create an account</button>
        )}
      </section>

      <footer className="site-footer">
        <p>Campus Guard · Built for the IIT Kharagpur Platinum Jubilee Innovation Challenge</p>
        <p className="muted">Reused &amp; transformed from the Urban Mobility safety platform · Powered by OpenStreetMap &amp; Leaflet</p>
      </footer>
    </div>
  );
}

function HeroStat({ value, label }) {
  return (
    <div className="hero-stat">
      <div className="hero-stat-value">{value ?? '—'}</div>
      <div className="hero-stat-label">{label}</div>
    </div>
  );
}
