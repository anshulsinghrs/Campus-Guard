import { useMemo } from 'react';
import { usePosts } from '../context/PostContext.jsx';
import { LAYER_ORDER, LAYERS, layerForPost, STATUS_META } from '../config/campus.js';

export default function Sidebar({ onClose }) {
  const {
    posts,
    activeLayers,
    toggleLayer,
    setAllLayers,
    filters,
    setFilters,
  } = usePosts();

  // Count posts per layer for the legend.
  const counts = useMemo(() => {
    const c = {};
    LAYER_ORDER.forEach((k) => (c[k] = 0));
    posts.forEach((p) => {
      const l = layerForPost(p);
      c[l] = (c[l] || 0) + 1;
    });
    return c;
  }, [posts]);

  const allOn = LAYER_ORDER.every((k) => activeLayers[k]);

  return (
    <aside className="map-sidebar glass">
      <div className="sidebar-head">
        <h2>Map Layers</h2>
        {onClose && (
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        )}
      </div>

      <button className="layer-all" onClick={() => setAllLayers(!allOn)}>
        {allOn ? 'Hide all' : 'Show all'}
      </button>

      <ul className="layer-list">
        {LAYER_ORDER.map((key) => {
          const meta = LAYERS[key];
          const on = activeLayers[key];
          return (
            <li key={key}>
              <label className={`layer-item ${on ? 'on' : ''}`}>
                <input type="checkbox" checked={on} onChange={() => toggleLayer(key)} />
                <span className="layer-swatch" style={{ background: meta.color }}>
                  {meta.icon}
                </span>
                <span className="layer-label">{meta.label}</span>
                <span className="layer-count">{counts[key] || 0}</span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="sidebar-section">
        <h3>Filters</h3>
        <label className="field">
          <span>Search</span>
          <input
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            placeholder="Title, category, location…"
          />
        </label>
        <label className="field">
          <span>Status</span>
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="all">All statuses</option>
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </label>
        <div className="field-row">
          <label className="field">
            <span>From</span>
            <input type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} />
          </label>
          <label className="field">
            <span>To</span>
            <input type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} />
          </label>
        </div>
      </div>

      <p className="sidebar-hint">
        💡 Tip: use <strong>Report here</strong> on the map, then click any spot to drop a pin.
      </p>
    </aside>
  );
}
