import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MapView from '../components/MapView.jsx';
import Sidebar from '../components/Sidebar.jsx';

export default function MapPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [picking, setPicking] = useState(false);
  const navigate = useNavigate();

  // Click-to-report: enter picking mode, then a map click carries the
  // location straight into the report form.
  const handleMapPick = (latlng) => {
    setPicking(false);
    navigate('/report', { state: { location: { lat: latlng.lat, lng: latlng.lng } } });
  };

  return (
    <div className={`map-page ${sidebarOpen ? 'with-sidebar' : ''}`}>
      <button
        className="sidebar-toggle icon-btn glass"
        onClick={() => setSidebarOpen((v) => !v)}
        aria-label="Toggle layers"
        title="Layers & filters"
      >
        {sidebarOpen ? '⟨' : '☰'}
      </button>

      {sidebarOpen && <Sidebar onClose={() => setSidebarOpen(false)} />}

      <div className="map-page-map">
        {picking && (
          <div className="picking-banner glass">
            📍 Click anywhere on the map to place your report
            <button className="btn btn-sm" onClick={() => setPicking(false)}>Cancel</button>
          </div>
        )}
        <MapView pickingLocation={picking} onMapPick={handleMapPick} />
        {!picking && (
          <button className="report-fab" onClick={() => setPicking(true)}>
            <span className="report-fab-plus">＋</span>
            <span>Report here</span>
          </button>
        )}
      </div>
    </div>
  );
}
