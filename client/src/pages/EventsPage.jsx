import { useEffect, useState } from 'react';
import PostCard from '../components/PostCard.jsx';
import Modal from '../components/Modal.jsx';
import EventForm from '../components/EventForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { fetchEvents } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { EVENT_CATEGORIES } from '../config/campus.js';

export default function EventsPage() {
  const { user } = useAuth();
  const { openAuth } = useUI();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState('all');
  const [showForm, setShowForm] = useState(false);

  const load = () => {
    setLoading(true);
    fetchEvents().then((d) => setEvents(d.posts || [])).catch(() => setEvents([])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = cat === 'all' ? events : events.filter((e) => e.category === cat);
  const upcoming = filtered
    .filter((e) => !e.eventDate || new Date(e.eventDate) >= new Date(Date.now() - 86400000))
    .sort((a, b) => new Date(a.eventDate || 0) - new Date(b.eventDate || 0));

  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <h1>🎉 Campus Events</h1>
          <p className="muted">Fests, talks, workshops, sports and club activities.</p>
        </div>
        <button className="btn btn-primary" onClick={() => (user ? setShowForm(true) : openAuth('login'))}>
          + Publish event
        </button>
      </header>

      <div className="chip-filter">
        <button className={cat === 'all' ? 'active' : ''} onClick={() => setCat('all')}>All</button>
        {EVENT_CATEGORIES.map((c) => (
          <button key={c.key} className={cat === c.key ? 'active' : ''} onClick={() => setCat(c.key)}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="page-loading">Loading events…</div>
      ) : upcoming.length ? (
        <div className="card-grid">
          {upcoming.map((e) => <PostCard key={e._id} post={e} />)}
        </div>
      ) : (
        <EmptyState icon="🎈" title="No events yet" message="Be the first to publish one!" />
      )}

      {showForm && (
        <Modal title="Publish an event" subtitle="Share what's happening on campus" onClose={() => setShowForm(false)} size="md">
          <EventForm onDone={() => { setShowForm(false); load(); }} />
        </Modal>
      )}
    </div>
  );
}
