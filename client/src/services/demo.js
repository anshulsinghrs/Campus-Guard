// Demo dataset + in-memory store.
//
// When Campus Guard is deployed without a reachable backend (e.g. the
// GitHub Pages frontend-only demo), the API layer falls back to this store
// so the map, dashboard, feeds and analytics are full of realistic IIT
// Kharagpur content instead of empty. A real backend, when present, always
// takes precedence — this only activates after a live request fails.

let _id = 1;
const nid = () => `demo-${_id++}`;
const now = Date.now();
const daysAgo = (d) => new Date(now - d * 86400000).toISOString();
const daysAhead = (d) => new Date(now + d * 86400000).toISOString();

// IIT Kharagpur landmarks (used for search + post anchoring).
export const DEMO_BUILDINGS = [
  { _id: 'b1', name: 'Nehru Hall of Residence', shortName: 'Nehru Hall', kind: 'hostel', lat: 22.3205, lng: 87.307 },
  { _id: 'b2', name: 'Rajendra Prasad Hall', shortName: 'RP Hall', kind: 'hostel', lat: 22.3193, lng: 87.304 },
  { _id: 'b3', name: 'Patel Hall of Residence', shortName: 'Patel Hall', kind: 'hostel', lat: 22.3168, lng: 87.3115 },
  { _id: 'b4', name: 'Lala Lajpat Rai Hall', shortName: 'LLR Hall', kind: 'hostel', lat: 22.3222, lng: 87.3098 },
  { _id: 'b5', name: 'Nalanda Classroom Complex', shortName: 'Nalanda', kind: 'academic', lat: 22.3195, lng: 87.3095 },
  { _id: 'b6', name: 'Vikramshila Classroom Complex', shortName: 'Vikramshila', kind: 'academic', lat: 22.3188, lng: 87.311 },
  { _id: 'b7', name: 'Central Library', shortName: 'Library', kind: 'library', lat: 22.32, lng: 87.3092 },
  { _id: 'b8', name: 'Technology Students Gymkhana', shortName: 'Gymkhana', kind: 'sports', lat: 22.316, lng: 87.306 },
  { _id: 'b9', name: 'Tata Sports Complex', shortName: 'Tata Sports', kind: 'sports', lat: 22.315, lng: 87.3035 },
  { _id: 'b10', name: 'B. C. Roy Technology Hospital', shortName: 'BC Roy Hospital', kind: 'medical', lat: 22.3178, lng: 87.302 },
  { _id: 'b11', name: 'Main Building', shortName: 'Main Building', kind: 'admin', lat: 22.3192, lng: 87.3088 },
  { _id: 'b12', name: 'Department of Computer Science & Engineering', shortName: 'CSE', kind: 'department', lat: 22.3192, lng: 87.3106 },
  { _id: 'b13', name: 'Department of Electrical Engineering', shortName: 'EE', kind: 'department', lat: 22.3185, lng: 87.3082 },
  { _id: 'b14', name: 'Gopali Gate (Puri Gate)', shortName: 'Puri Gate', kind: 'gate', lat: 22.314, lng: 87.316 },
  { _id: 'b15', name: 'Scholars Avenue', shortName: 'Scholars Avenue', kind: 'landmark', lat: 22.321, lng: 87.31 },
];

const jit = (v, j = 0.0012) => v + (Math.random() - 0.5) * j;

function post(p) {
  const lat = jit(p.lat);
  const lng = jit(p.lng);
  return {
    _id: nid(),
    layer: p.layer,
    type: p.type,
    category: p.category,
    title: p.title,
    description: p.description || '',
    status: p.status || 'open',
    priority: p.priority || 'medium',
    locationName: p.locationName || '',
    location: { type: 'Point', coordinates: [lng, lat] },
    lat,
    lng,
    imageUrl: null,
    thumbnailUrl: null,
    isAnonymous: !!p.isAnonymous,
    createdByName: p.isAnonymous ? 'Anonymous' : p.by || 'Campus member',
    createdAt: p.createdAt || daysAgo(Math.floor(Math.random() * 8) + 1),
    comments: [],
    bookmarkedBy: [],
    upvotedBy: [],
    approved: true,
    ...p.extra,
  };
}

function buildPosts() {
  _id = 1;
  return [
    // Safety / incidents
    post({ type: 'incident', category: 'suspicious_activity', layer: 'safety', title: 'Suspicious person near Nehru Hall gate', description: 'Unfamiliar person loitering near the back gate around 11 PM.', status: 'acknowledged', priority: 'high', by: 'Aarav Sharma', locationName: 'Nehru Hall', lat: 22.3205, lng: 87.307 }),
    post({ type: 'incident', category: 'theft', layer: 'safety', title: 'Cycle stolen from Nalanda parking', description: 'Black Hercules cycle missing from the Nalanda stand since morning.', status: 'open', by: 'Priya Verma', locationName: 'Nalanda Complex', lat: 22.3195, lng: 87.3095 }),
    post({ type: 'incident', category: 'medical_emergency', layer: 'safety', title: 'Student fainted at Tata Sports Complex', description: 'Dehydration during practice; ambulance called.', status: 'resolved', priority: 'critical', isAnonymous: true, locationName: 'Tata Sports Complex', lat: 22.315, lng: 87.3035 }),
    post({ type: 'incident', category: 'accident', layer: 'safety', title: 'Two-wheeler skid near Scholars Avenue', description: 'Minor skid due to wet road, no serious injuries.', status: 'resolved', by: 'Aarav Sharma', locationName: 'Scholars Avenue', lat: 22.321, lng: 87.31 }),
    post({ type: 'incident', category: 'fire', layer: 'safety', title: 'Short-circuit smoke in RP Hall mess', description: 'Smoke from a faulty exhaust fan; contained quickly.', status: 'resolved', priority: 'high', isAnonymous: true, locationName: 'RP Hall', lat: 22.3193, lng: 87.304 }),
    post({ type: 'incident', category: 'animal_sighting', layer: 'safety', title: 'Snake spotted near Central Library lawn', description: 'Seen in the bushes near the entrance. Please be cautious.', status: 'acknowledged', priority: 'high', by: 'Priya Verma', locationName: 'Central Library', lat: 22.32, lng: 87.3092 }),
    post({ type: 'incident', category: 'garbage', layer: 'safety', title: 'Overflowing bins behind SNVH mess', description: 'Garbage not collected for two days.', status: 'open', priority: 'low', isAnonymous: true, locationName: 'SNVH', lat: 22.3182, lng: 87.3155 }),

    // Infrastructure
    post({ type: 'incident', category: 'broken_streetlight', layer: 'infrastructure', title: 'Streetlight out on the road to LLR Hall', description: 'The stretch between the library and LLR is completely dark at night.', status: 'in_progress', priority: 'high', by: 'Priya Verma', locationName: 'Near LLR Hall', lat: 22.3222, lng: 87.3098 }),
    post({ type: 'incident', category: 'waterlogging', layer: 'infrastructure', title: 'Severe waterlogging near Vikramshila', description: 'Ankle-deep water blocking the main entrance after last night’s rain.', status: 'open', priority: 'high', by: 'Aarav Sharma', locationName: 'Vikramshila', lat: 22.3188, lng: 87.311 }),
    post({ type: 'incident', category: 'internet', layer: 'infrastructure', title: 'Wi-Fi down in Patel Hall B-block', description: 'No connectivity in the entire B-block since yesterday.', status: 'acknowledged', by: 'Priya Verma', locationName: 'Patel Hall', lat: 22.3168, lng: 87.3115 }),
    post({ type: 'incident', category: 'damaged_road', layer: 'infrastructure', title: 'Large pothole on Scholars Avenue', description: 'A hazard for cyclists, especially after dark.', status: 'open', isAnonymous: true, locationName: 'Scholars Avenue', lat: 22.321, lng: 87.31 }),
    post({ type: 'incident', category: 'hostel_issue', layer: 'infrastructure', title: 'No hot water supply in RK Hall', description: 'Geyser malfunction on the third floor for three days.', status: 'in_progress', by: 'Aarav Sharma', locationName: 'RK Hall', lat: 22.3205, lng: 87.313 }),
    post({ type: 'incident', category: 'electricity', layer: 'infrastructure', title: 'Frequent power cuts in Takshashila', description: 'Lab sessions disrupted by repeated trips this week.', status: 'open', by: 'Dr. Ramesh Iyer', locationName: 'Takshashila', lat: 22.3178, lng: 87.3105 }),

    // Construction / maintenance
    post({ type: 'maintenance', category: 'construction', layer: 'construction', title: 'Road resurfacing near Main Building', description: 'Construction ongoing; expect diversions between 9 AM – 5 PM.', status: 'in_progress', by: 'Campus Administrator', locationName: 'Main Building', lat: 22.3192, lng: 87.3088 }),
    post({ type: 'incident', category: 'traffic', layer: 'safety', title: 'Auto congestion at Puri Gate', description: 'Autos blocking the gate during peak hours.', status: 'open', priority: 'low', by: 'Aarav Sharma', locationName: 'Puri Gate', lat: 22.314, lng: 87.316 }),

    // Events
    post({ type: 'event', category: 'technical', layer: 'events', title: 'Kshitij – Techno-Management Fest', description: 'Asia’s largest techno-management fest: workshops, guest lectures and competitions.', by: 'Technology Robotix Society', locationName: 'Nalanda Complex', lat: 22.3195, lng: 87.3095, extra: { organizer: 'Technology Robotix Society', venue: 'Netaji Auditorium', eventDate: daysAhead(12), eventTime: '10:00 AM – 8:00 PM', registrationLink: 'https://ktj.in' } }),
    post({ type: 'event', category: 'cultural', layer: 'events', title: 'Spring Fest – Cultural Night', description: 'Live music, dance and a celebrity concert under the stars.', by: 'Spring Fest Team', locationName: 'Gymkhana', lat: 22.316, lng: 87.306, extra: { organizer: 'Spring Fest Team', venue: 'Gymkhana Grounds', eventDate: daysAhead(20), eventTime: '6:00 PM onwards', registrationLink: 'https://springfest.in' } }),
    post({ type: 'event', category: 'workshop', layer: 'events', title: 'Intro to Machine Learning Workshop', description: 'Hands-on beginner workshop with a mini-project.', by: 'KOSS', locationName: 'CSE Department', lat: 22.3192, lng: 87.3106, extra: { organizer: 'KOSS – Kharagpur Open Source Society', venue: 'CSE Seminar Hall', eventDate: daysAhead(3), eventTime: '4:00 PM – 6:30 PM', registrationLink: 'https://forms.gle/example' } }),
    post({ type: 'event', category: 'sports', layer: 'events', title: 'Inter-Hall Football Finals', description: 'Nehru Hall vs Patel Hall — come cheer for your hall!', by: 'Gymkhana Sports', locationName: 'Tata Sports Complex', lat: 22.315, lng: 87.3035, extra: { organizer: 'Gymkhana Sports', venue: 'Tata Sports Complex', eventDate: daysAhead(1), eventTime: '5:00 PM' } }),
    post({ type: 'event', category: 'talk', layer: 'events', title: 'Distinguished Lecture: Future of Robotics', description: 'A talk by a leading roboticist, followed by Q&A.', by: 'Dept. of Mechanical Engineering', locationName: 'Vikramshila', lat: 22.3188, lng: 87.311, extra: { organizer: 'Dept. of Mechanical Engineering', venue: 'Vikramshila Complex', eventDate: daysAhead(6), eventTime: '3:00 PM' } }),

    // Notices
    post({ type: 'notice', category: 'power_shutdown', layer: 'notices', title: 'Scheduled power shutdown: Nehru & LLR Halls', description: 'Maintenance shutdown on Sunday 6 AM – 10 AM. Please plan accordingly.', priority: 'high', by: 'Campus Administrator', locationName: 'Nehru Hall', lat: 22.3205, lng: 87.307, extra: { validUntil: daysAhead(5) } }),
    post({ type: 'notice', category: 'road_closure', layer: 'notices', title: 'Road closure near Main Building', description: 'The road in front of the Main Building is closed for resurfacing this week.', priority: 'medium', by: 'Campus Administrator', locationName: 'Main Building', lat: 22.3192, lng: 87.3088, extra: { validUntil: daysAhead(7) } }),
    post({ type: 'notice', category: 'emergency_notice', layer: 'notices', title: 'Heavy rain advisory', description: 'IMD has issued a heavy rainfall warning. Avoid low-lying areas near Vikramshila.', priority: 'critical', by: 'Security Control Room', locationName: 'Campus-wide', lat: 22.3188, lng: 87.31, extra: { validUntil: daysAhead(2) } }),
    post({ type: 'notice', category: 'academic_notice', layer: 'notices', title: 'Mid-semester exam schedule released', description: 'The timetable has been published on the ERP portal.', priority: 'medium', by: 'Campus Administrator', locationName: 'Central Library', lat: 22.32, lng: 87.3092, extra: { validUntil: daysAhead(14) } }),

    // Lost & Found
    post({ type: 'lost_found', category: 'lost_found', layer: 'lost_found', title: 'Lost: Black JBL headphones', description: 'Left them in Nalanda room NR-121 after the afternoon lecture.', status: 'open', by: 'Aarav Sharma', locationName: 'Nalanda Complex', lat: 22.3195, lng: 87.3095, extra: { lostType: 'lost', contactInfo: 'aarav@kgpian.iitkgp.ac.in' } }),
    post({ type: 'lost_found', category: 'lost_found', layer: 'lost_found', title: 'Found: Student ID card (EE dept)', description: 'Found near the EE department entrance. Collect from the dept office.', status: 'open', isAnonymous: true, locationName: 'EE Department', lat: 22.3185, lng: 87.3082, extra: { lostType: 'found', contactInfo: 'Dept office' } }),
    post({ type: 'lost_found', category: 'lost_found', layer: 'lost_found', title: 'Lost: Blue water bottle at Tata Sports', description: 'Steel blue bottle with stickers, misplaced during practice.', status: 'resolved', by: 'Priya Verma', locationName: 'Tata Sports Complex', lat: 22.315, lng: 87.3035, extra: { lostType: 'lost' } }),
    post({ type: 'lost_found', category: 'lost_found', layer: 'lost_found', title: 'Found: Set of keys near Central Library', description: 'A bunch of keys with a red keychain found on the library steps.', status: 'open', isAnonymous: true, locationName: 'Central Library', lat: 22.32, lng: 87.3092, extra: { lostType: 'found' } }),

    // Community
    post({ type: 'incident', category: 'book_exchange', layer: 'community', title: 'Book exchange: GATE prep material', description: 'Giving away last year’s GATE CS books. First come first served.', status: 'open', by: 'Aarav Sharma', locationName: 'Nehru Hall', lat: 22.3205, lng: 87.307 }),
    post({ type: 'incident', category: 'study_group', layer: 'community', title: 'Study group: Algorithms mid-sem', description: 'Forming a group to prep for the Algorithms mid-sem. Meet at the library.', status: 'open', by: 'Priya Verma', locationName: 'Central Library', lat: 22.32, lng: 87.3092 }),
  ];
}

// ---- Mutable in-memory store ----
let posts = buildPosts();

function matches(p, q) {
  if (q.type) {
    const types = String(q.type).split(',');
    if (!types.includes(p.type)) return false;
  }
  if (q.layer && !String(q.layer).split(',').includes(p.layer)) return false;
  if (q.status && q.status !== 'all' && !String(q.status).split(',').includes(p.status)) return false;
  if (q.lostType && p.lostType !== q.lostType) return false;
  if (q.q) {
    const rx = String(q.q).toLowerCase();
    const hay = `${p.title} ${p.description} ${p.locationName} ${p.category}`.toLowerCase();
    if (!hay.includes(rx)) return false;
  }
  return true;
}

export const demoStore = {
  isDemo: true,

  list(params = {}) {
    const items = posts.filter((p) => matches(p, params));
    return { count: items.length, posts: items };
  },

  get(id) {
    return posts.find((p) => p._id === id) || posts[0];
  },

  create(fields) {
    const lat = parseFloat(fields.latitude ?? fields.lat) || 22.319;
    const lng = parseFloat(fields.longitude ?? fields.lng) || 87.3091;
    const type = fields.type || 'incident';
    const layer = deriveLayerLocal(type, fields.category);
    const p = {
      _id: nid(),
      type,
      category: fields.category || 'miscellaneous',
      layer,
      title: fields.title || 'Untitled',
      description: fields.description || '',
      status: 'open',
      priority: fields.priority || 'medium',
      locationName: fields.locationName || '',
      location: { type: 'Point', coordinates: [lng, lat] },
      lat,
      lng,
      isAnonymous: String(fields.isAnonymous) === 'true',
      createdByName: String(fields.isAnonymous) === 'true' ? 'Anonymous' : 'You (demo)',
      createdAt: new Date().toISOString(),
      comments: [],
      bookmarkedBy: [],
      upvotedBy: [],
      approved: true,
      organizer: fields.organizer,
      eventDate: fields.eventDate,
      eventTime: fields.eventTime,
      venue: fields.venue,
      registrationLink: fields.registrationLink,
      validUntil: fields.validUntil,
      lostType: fields.lostType,
      contactInfo: fields.contactInfo,
    };
    posts = [p, ...posts];
    return p;
  },

  summary() {
    const isReport = (p) => p.type === 'incident' || p.type === 'maintenance';
    return {
      openReports: posts.filter((p) => isReport(p) && ['open', 'acknowledged', 'in_progress'].includes(p.status)).length,
      resolvedReports: posts.filter((p) => isReport(p) && p.status === 'resolved').length,
      todaysEvents: posts.filter((p) => p.type === 'event').length,
      activeNotices: posts.filter((p) => p.type === 'notice').length,
      lostItems: posts.filter((p) => p.type === 'lost_found' && p.status !== 'resolved').length,
      recent: posts.slice(0, 8),
    };
  },

  analytics() {
    const count = (fn) => {
      const m = {};
      posts.forEach((p) => { const k = fn(p); if (k) m[k] = (m[k] || 0) + 1; });
      return Object.entries(m).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
    };
    const reports = posts.filter((p) => p.type === 'incident' || p.type === 'maintenance');
    const catCount = {};
    reports.forEach((p) => { catCount[p.category] = (catCount[p.category] || 0) + 1; });
    const statusCount = {};
    reports.forEach((p) => { statusCount[p.status] = (statusCount[p.status] || 0) + 1; });
    const locCount = {};
    posts.forEach((p) => { if (p.locationName) locCount[p.locationName] = (locCount[p.locationName] || 0) + 1; });
    const userCount = {};
    posts.forEach((p) => { if (!p.isAnonymous && p.createdByName) userCount[p.createdByName] = (userCount[p.createdByName] || 0) + 1; });
    const toArr = (m, n = 8) => Object.entries(m).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, n);

    // Synthetic monthly trend.
    const monthly = [];
    const d = new Date();
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(d.getFullYear(), d.getMonth() - i, 1);
      monthly.push({ label: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`, count: Math.floor(Math.random() * 12) + 4 });
    }
    return {
      byCategory: toArr(catCount, 15),
      byStatus: toArr(statusCount),
      byLayer: count((p) => p.layer),
      monthly,
      topLocations: toArr(locCount),
      topUsers: toArr(userCount),
    };
  },

  searchBuildings(q) {
    const rx = String(q || '').toLowerCase();
    const results = DEMO_BUILDINGS.filter((b) => `${b.name} ${b.shortName}`.toLowerCase().includes(rx))
      .slice(0, 10)
      .map((b) => ({ id: b._id, label: b.name, sub: b.kind, lat: b.lat, lng: b.lng, kind: b.kind === 'department' ? 'department' : 'building' }));
    return { results };
  },
};

function deriveLayerLocal(type, category) {
  if (type === 'event') return 'events';
  if (type === 'notice') return 'notices';
  if (type === 'lost_found') return 'lost_found';
  if (type === 'maintenance' || category === 'construction') return 'construction';
  const safety = ['accident', 'theft', 'medical_emergency', 'fire', 'suspicious_activity', 'garbage', 'traffic', 'animal_sighting'];
  const infra = ['broken_streetlight', 'damaged_road', 'broken_footpath', 'waterlogging', 'electricity', 'internet', 'hostel_issue'];
  if (safety.includes(category)) return 'safety';
  if (infra.includes(category)) return 'infrastructure';
  return 'community';
}
