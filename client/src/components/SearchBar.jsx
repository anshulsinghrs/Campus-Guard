import { useEffect, useRef, useState } from 'react';
import { campusSearch } from '../services/api.js';

/**
 * Campus search — resolves buildings, hostels and departments to a map
 * location. Backed by /api/campus/search (debounced). onSelect receives
 * { lat, lng, label }.
 */
export default function SearchBar({ onSelect, placeholder = 'Search buildings, hostels, departments…' }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const { results } = await campusSearch(term);
        setResults(results || []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setBusy(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const pick = (r) => {
    onSelect?.({ lat: r.lat, lng: r.lng, label: r.label });
    setQ(r.label);
    setOpen(false);
  };

  return (
    <div className="search-bar glass" ref={wrapRef}>
      <span className="search-icon">🔍</span>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        placeholder={placeholder}
        aria-label="Search campus"
      />
      {busy && <span className="search-spinner" />}
      {open && results.length > 0 && (
        <ul className="search-results">
          {results.map((r) => (
            <li key={`${r.kind}-${r.id}`} onClick={() => pick(r)}>
              <span className="search-res-icon">{r.kind === 'department' ? '🏛️' : '📍'}</span>
              <span className="search-res-label">{r.label}</span>
              <span className="search-res-sub">{r.sub}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
