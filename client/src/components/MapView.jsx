import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.heat';
import { usePosts } from '../context/PostContext.jsx';
import SearchBar from './SearchBar.jsx';
import { campusConfig, LAYER_ORDER, LAYERS, layerForPost, colorForPost, categoryIcon, categoryLabel, typeLabel } from '../config/campus.js';
import { resolveImageUrl } from '../services/api.js';
import { STATUS_META } from '../config/campus.js';

// Default Leaflet marker icons rely on relative URLs that break under
// bundlers — point them at the CDN copies.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const MARKER_SIZE = 32;

function buildIcon(post) {
  const color = colorForPost(post);
  const emoji =
    post._source === 'instagram' || post.type === 'social'
      ? '📸'
      : post.type === 'event'
      ? '🎉'
      : post.type === 'notice'
      ? '📢'
      : post.type === 'lost_found'
      ? '🎒'
      : categoryIcon(post.category) || '📍';
  return L.divIcon({
    className: 'cg-marker',
    html: `<div class="cg-pin" style="background:${color}"><span>${emoji}</span></div>`,
    iconSize: [MARKER_SIZE, MARKER_SIZE],
    iconAnchor: [MARKER_SIZE / 2, MARKER_SIZE],
    popupAnchor: [0, -MARKER_SIZE],
  });
}

function popupHtml(post) {
  const img = resolveImageUrl(post.thumbnailUrl || post.imageUrl);
  const status = STATUS_META[post.status];
  const when = new Date(post.createdAt).toLocaleDateString();
  return `
    <div class="cg-popup">
      ${img ? `<img class="cg-popup-img" src="${img}" alt="" />` : ''}
      <div class="cg-popup-tag" style="color:${colorForPost(post)}">${typeLabel(post.type)} · ${categoryLabel(post.category)}</div>
      <strong class="cg-popup-title">${escapeHtml(post.title)}</strong>
      ${post.description ? `<p class="cg-popup-desc">${escapeHtml(post.description.slice(0, 110))}${post.description.length > 110 ? '…' : ''}</p>` : ''}
      <div class="cg-popup-meta">
        <span>${post.isAnonymous ? 'Anonymous' : escapeHtml(post.createdByName || 'Campus')}</span>
        <span>${when}</span>
      </div>
      ${status ? `<span class="cg-popup-status" style="background:${status.color}">${status.label}</span>` : ''}
      <button class="cg-popup-btn" data-id="${post._id}">View details →</button>
    </div>`;
}

function escapeHtml(s = '') {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export default function MapView({ pickingLocation, onMapPick }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const clustersRef = useRef({}); // layer key -> markerClusterGroup
  const pickMarkerRef = useRef(null);
  const searchMarkerRef = useRef(null);
  const userMarkerRef = useRef(null);
  const pickingRef = useRef(pickingLocation);
  const onPickRef = useRef(onMapPick);
  const [locating, setLocating] = useState(false);

  const { visiblePosts, setSelectedPost, activeLayers } = usePosts();

  useEffect(() => { pickingRef.current = pickingLocation; }, [pickingLocation]);
  useEffect(() => { onPickRef.current = onMapPick; }, [onMapPick]);

  // ---- Map init (once) ----
  useEffect(() => {
    if (mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: campusConfig.center,
      zoom: campusConfig.zoom,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    // One cluster group per layer.
    LAYER_ORDER.forEach((key) => {
      const c = L.markerClusterGroup({
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true,
        maxClusterRadius: 45,
      });
      map.addLayer(c);
      clustersRef.current[key] = c;
    });

    map.on('click', (e) => {
      if (!pickingRef.current) return;
      if (pickMarkerRef.current) pickMarkerRef.current.remove();
      pickMarkerRef.current = L.marker(e.latlng).addTo(map);
      onPickRef.current?.(e.latlng);
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      clustersRef.current = {};
    };
  }, []);

  // ---- Cursor while picking ----
  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.style.cursor = pickingLocation ? 'crosshair' : '';
    if (!pickingLocation && pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }
  }, [pickingLocation]);

  // ---- Render markers whenever visible posts change ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    Object.values(clustersRef.current).forEach((c) => c.clearLayers());

    visiblePosts.forEach((post) => {
      const lat = post.lat ?? post.location?.coordinates?.[1];
      const lng = post.lng ?? post.location?.coordinates?.[0];
      if (lat == null || lng == null) return;
      const layer = layerForPost(post);
      const cluster = clustersRef.current[layer];
      if (!cluster) return;
      const marker = L.marker([lat, lng], { icon: buildIcon(post) });
      marker.bindPopup(popupHtml(post));
      marker.on('popupopen', () => {
        setTimeout(() => {
          const btn = document.querySelector(`.cg-popup-btn[data-id="${post._id}"]`);
          if (btn) btn.onclick = () => setSelectedPost(post);
        }, 0);
      });
      cluster.addLayer(marker);
    });
  }, [visiblePosts, setSelectedPost]);

  // ---- Toggle cluster visibility as layers change ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    LAYER_ORDER.forEach((key) => {
      const cluster = clustersRef.current[key];
      if (!cluster) return;
      const on = activeLayers[key];
      if (on && !map.hasLayer(cluster)) map.addLayer(cluster);
      if (!on && map.hasLayer(cluster)) map.removeLayer(cluster);
    });
  }, [activeLayers]);

  const onSearchSelect = ({ lat, lng, label }) => {
    const map = mapRef.current;
    if (!map || lat == null) return;
    if (searchMarkerRef.current) searchMarkerRef.current.remove();
    map.flyTo([lat, lng], Math.max(map.getZoom(), 17), { duration: 0.8 });
    searchMarkerRef.current = L.marker([lat, lng]).addTo(map).bindPopup(`<strong>${label}</strong>`).openPopup();
  };

  const locateMe = () => {
    const map = mapRef.current;
    if (!map || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        map.flyTo([latitude, longitude], 17, { duration: 0.8 });
        if (userMarkerRef.current) userMarkerRef.current.remove();
        userMarkerRef.current = L.circleMarker([latitude, longitude], {
          radius: 8, color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1,
        }).addTo(map).bindPopup('You are here');
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="map-wrap">
      <div className="map-search-slot">
        <SearchBar onSelect={onSearchSelect} />
      </div>
      <button className="map-locate-btn icon-btn glass" onClick={locateMe} disabled={locating} title="Show my location">
        {locating ? '…' : '📍'}
      </button>
      <div ref={containerRef} className="map" />
    </div>
  );
}
