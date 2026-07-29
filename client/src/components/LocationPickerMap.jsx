import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { campusConfig } from '../config/campus.js';

/**
 * Small Leaflet map for picking a point. Click anywhere to drop/move the
 * marker; the parent receives { lat, lng } via onPick. Reused by every
 * create form so the map-first workflow is consistent.
 */
export default function LocationPickerMap({ value, onPick }) {
  const ref = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (mapRef.current) return;
    const map = L.map(ref.current, {
      center: value ? [value.lat, value.lng] : campusConfig.center,
      zoom: value ? 17 : campusConfig.zoom,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (value) {
      markerRef.current = L.marker([value.lat, value.lng]).addTo(map);
    }
    map.on('click', (e) => {
      if (markerRef.current) markerRef.current.setLatLng(e.latlng);
      else markerRef.current = L.marker(e.latlng).addTo(map);
      onPick?.({ lat: e.latlng.lat, lng: e.latlng.lng });
    });
    mapRef.current = map;
    // Ensure correct sizing inside modals/cards.
    setTimeout(() => map.invalidateSize(), 200);
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  return (
    <div className="picker-map-wrap">
      <div ref={ref} className="picker-map" />
      <div className="picker-hint">
        {value ? `📍 ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : 'Click the map to set the location'}
      </div>
    </div>
  );
}
