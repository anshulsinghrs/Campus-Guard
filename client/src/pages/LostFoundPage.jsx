import { useEffect, useState } from 'react';
import PostCard from '../components/PostCard.jsx';
import Modal from '../components/Modal.jsx';
import LostFoundForm from '../components/LostFoundForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { fetchLostFound } from '../services/api.js';

export default function LostFoundPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all'); // all | lost | found
  const [showForm, setShowForm] = useState(false);

  const load = () => {
    setLoading(true);
    fetchLostFound().then((d) => setItems(d.posts || [])).catch(() => setItems([])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = tab === 'all' ? items : items.filter((i) => i.lostType === tab);

  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <h1>🎒 Lost &amp; Found</h1>
          <p className="muted">Lost something? Found something? Reunite it with its owner.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Report an item</button>
      </header>

      <div className="segmented segmented-inline">
        <button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>All</button>
        <button className={tab === 'lost' ? 'active' : ''} onClick={() => setTab('lost')}>😔 Lost</button>
        <button className={tab === 'found' ? 'active' : ''} onClick={() => setTab('found')}>😊 Found</button>
      </div>

      {loading ? (
        <div className="page-loading">Loading items…</div>
      ) : filtered.length ? (
        <div className="card-grid">
          {filtered.map((i) => <PostCard key={i._id} post={i} />)}
        </div>
      ) : (
        <EmptyState icon="🔎" title="Nothing here yet" message="No lost or found items to show." />
      )}

      {showForm && (
        <Modal title="Report a lost or found item" onClose={() => setShowForm(false)} size="md">
          <LostFoundForm onDone={() => { setShowForm(false); load(); }} />
        </Modal>
      )}
    </div>
  );
}
