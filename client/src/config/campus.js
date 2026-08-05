// Campus Guard — central configuration & taxonomy.
//
// This is the single source of truth the whole frontend reads from:
// map centre, layer definitions (colours + labels), the full report-type
// taxonomy, and small helpers to derive a post's layer / colour / label.
// It mirrors server/models/CampusPost.js so client and server agree.

// ----- Campus map defaults (IIT Kharagpur), overridable via env -----
export const campusConfig = {
  name: import.meta.env.VITE_CAMPUS_NAME || 'IIT Kharagpur',
  center: [
    parseFloat(import.meta.env.VITE_CAMPUS_LAT || '22.3190'),
    parseFloat(import.meta.env.VITE_CAMPUS_LNG || '87.3091'),
  ],
  zoom: parseInt(import.meta.env.VITE_CAMPUS_ZOOM || '15', 10),
  // Bounding box biases the OSM geocoder to campus: minLng,minLat,maxLng,maxLat
  osmBbox: import.meta.env.VITE_CAMPUS_OSM_BBOX || '87.28,22.30,87.34,22.34',
};

// ----- Map layers: colour + label + icon (spec-mandated palette) -----
export const LAYERS = {
  safety: { key: 'safety', label: 'Incidents', color: '#dc2626', icon: '🚨' },
  infrastructure: { key: 'infrastructure', label: 'Infrastructure', color: '#2563eb', icon: '🔧' },
  events: { key: 'events', label: 'Events', color: '#16a34a', icon: '🎉' },
  construction: { key: 'construction', label: 'Construction', color: '#ea580c', icon: '🚧' },
  lost_found: { key: 'lost_found', label: 'Lost & Found', color: '#7c3aed', icon: '🎒' },
  notices: { key: 'notices', label: 'Notices', color: '#eab308', icon: '📢' },
  community: { key: 'community', label: 'Community', color: '#0d9488', icon: '💬' },
  instagram: { key: 'instagram', label: 'TSG on Instagram', color: '#e1306c', icon: '📸' },
};

export const LAYER_ORDER = [
  'safety',
  'infrastructure',
  'construction',
  'events',
  'notices',
  'lost_found',
  'community',
  'instagram',
];

// ----- Post types -----
export const POST_TYPES = ['incident', 'event', 'notice', 'lost_found', 'maintenance'];

// ----- Report categories (grouped for the report form) -----
export const CATEGORY_GROUPS = [
  {
    group: 'Safety',
    color: '#dc2626',
    categories: [
      { key: 'accident', label: 'Accident', icon: '🚑' },
      { key: 'theft', label: 'Theft', icon: '🕵️' },
      { key: 'medical_emergency', label: 'Medical Emergency', icon: '🩺' },
      { key: 'fire', label: 'Fire', icon: '🔥' },
      { key: 'suspicious_activity', label: 'Suspicious Activity', icon: '⚠️' },
    ],
  },
  {
    group: 'Infrastructure',
    color: '#2563eb',
    categories: [
      { key: 'broken_streetlight', label: 'Broken Streetlight', icon: '💡' },
      { key: 'damaged_road', label: 'Damaged Road', icon: '🛣️' },
      { key: 'broken_footpath', label: 'Broken Footpath', icon: '🚶' },
      { key: 'waterlogging', label: 'Waterlogging', icon: '💧' },
      { key: 'electricity', label: 'Electricity', icon: '⚡' },
      { key: 'internet', label: 'Internet', icon: '📶' },
      { key: 'hostel_issue', label: 'Hostel Issue', icon: '🏠' },
    ],
  },
  {
    group: 'Campus',
    color: '#ea580c',
    categories: [
      { key: 'construction', label: 'Construction', icon: '🚧' },
      { key: 'garbage', label: 'Garbage', icon: '🗑️' },
      { key: 'traffic', label: 'Traffic', icon: '🚦' },
      { key: 'animal_sighting', label: 'Animal Sighting', icon: '🐍' },
    ],
  },
  {
    group: 'Community',
    color: '#0d9488',
    categories: [
      { key: 'book_exchange', label: 'Book Exchange', icon: '📚' },
      { key: 'study_group', label: 'Study Group', icon: '👥' },
      { key: 'miscellaneous', label: 'Miscellaneous', icon: '💬' },
    ],
  },
];

export const EVENT_CATEGORIES = [
  { key: 'cultural', label: 'Cultural', icon: '🎭' },
  { key: 'technical', label: 'Technical', icon: '🤖' },
  { key: 'sports', label: 'Sports', icon: '🏅' },
  { key: 'workshop', label: 'Workshop', icon: '🛠️' },
  { key: 'talk', label: 'Talk / Lecture', icon: '🎤' },
  { key: 'fest', label: 'Fest', icon: '🎪' },
  { key: 'club_activity', label: 'Club Activity', icon: '🎯' },
  { key: 'academic', label: 'Academic', icon: '🎓' },
  { key: 'other', label: 'Other', icon: '✨' },
];

export const NOTICE_CATEGORIES = [
  { key: 'road_closure', label: 'Road Closure', icon: '🚧' },
  { key: 'maintenance', label: 'Maintenance', icon: '🔧' },
  { key: 'power_shutdown', label: 'Power Shutdown', icon: '🔌' },
  { key: 'internet_maintenance', label: 'Internet Maintenance', icon: '📶' },
  { key: 'emergency_notice', label: 'Emergency Notice', icon: '🚨' },
  { key: 'hostel_notice', label: 'Hostel Notice', icon: '🏠' },
  { key: 'academic_notice', label: 'Academic Notice', icon: '📚' },
];

// ----- Status metadata -----
export const STATUS_META = {
  open: { label: 'Open', color: '#dc2626' },
  acknowledged: { label: 'Acknowledged', color: '#d97706' },
  in_progress: { label: 'In Progress', color: '#2563eb' },
  resolved: { label: 'Resolved', color: '#16a34a' },
  closed: { label: 'Closed', color: '#64748b' },
  rejected: { label: 'Rejected', color: '#64748b' },
};

export const PRIORITY_META = {
  low: { label: 'Low', color: '#16a34a' },
  medium: { label: 'Medium', color: '#d97706' },
  high: { label: 'High', color: '#ea580c' },
  critical: { label: 'Critical', color: '#dc2626' },
};

// ----- Roles -----
export const ROLES = [
  { key: 'student', label: 'Student' },
  { key: 'faculty', label: 'Faculty' },
  { key: 'club', label: 'Club / Society' },
  { key: 'security', label: 'Security' },
  { key: 'admin', label: 'Administration' },
  { key: 'superadmin', label: 'Super Admin' },
];

// ----- Derivation helpers (mirror server deriveLayer) -----
const SAFETY = ['accident', 'theft', 'medical_emergency', 'fire', 'suspicious_activity'];
const INFRA = ['broken_streetlight', 'damaged_road', 'broken_footpath', 'waterlogging', 'electricity', 'internet', 'hostel_issue'];
const CAMPUS = ['construction', 'garbage', 'traffic', 'animal_sighting'];
const COMMUNITY = ['book_exchange', 'study_group', 'lost_found'];

export function layerForPost(post) {
  if (post.layer && LAYERS[post.layer]) return post.layer;
  const { type, category } = post;
  if (type === 'social') return 'instagram';
  if (type === 'event') return 'events';
  if (type === 'notice') return 'notices';
  if (type === 'lost_found') return 'lost_found';
  if (type === 'maintenance' || category === 'construction') return 'construction';
  if (SAFETY.includes(category)) return 'safety';
  if (INFRA.includes(category)) return 'infrastructure';
  if (CAMPUS.includes(category)) return 'safety';
  if (COMMUNITY.includes(category)) return 'community';
  return 'community';
}

export function colorForPost(post) {
  return LAYERS[layerForPost(post)]?.color || '#64748b';
}

// Social / Instagram categories (TSG activity feed).
export const SOCIAL_CATEGORIES = [
  { key: 'instagram', label: 'TSG Post', icon: '📸' },
  { key: 'announcement', label: 'Announcement', icon: '📣' },
];

// Flat lookup: category key -> { label, icon }
const CATEGORY_LOOKUP = {};
CATEGORY_GROUPS.forEach((g) => g.categories.forEach((c) => (CATEGORY_LOOKUP[c.key] = c)));
EVENT_CATEGORIES.forEach((c) => (CATEGORY_LOOKUP[c.key] = c));
NOTICE_CATEGORIES.forEach((c) => (CATEGORY_LOOKUP[c.key] = c));
SOCIAL_CATEGORIES.forEach((c) => (CATEGORY_LOOKUP[c.key] = c));

export function categoryLabel(key) {
  return CATEGORY_LOOKUP[key]?.label || prettify(key);
}
export function categoryIcon(key) {
  return CATEGORY_LOOKUP[key]?.icon || '📍';
}

export function typeLabel(type) {
  return (
    {
      incident: 'Report',
      event: 'Event',
      notice: 'Notice',
      lost_found: 'Lost & Found',
      maintenance: 'Maintenance',
      social: 'TSG · Instagram',
    }[type] || prettify(type)
  );
}

export function prettify(key = '') {
  return String(key)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
