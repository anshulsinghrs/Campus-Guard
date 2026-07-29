/**
 * Campus Guard — seed script.
 *
 * Populates the database with IIT Kharagpur reference data (halls,
 * departments, landmarks), a handful of demo accounts spanning the campus
 * roles, and a rich spread of CampusPosts across every map layer so the
 * platform is demo-ready out of the box.
 *
 * Usage:  npm run seed
 */
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Building = require('./models/Building');
const Department = require('./models/Department');
const CampusPost = require('./models/CampusPost');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campus-guard';

// IIT Kharagpur — approximate campus coordinates ([lng, lat]).
const BUILDINGS = [
  { name: 'Nehru Hall of Residence', shortName: 'Nehru Hall', kind: 'hostel', coordinates: [87.3070, 22.3205] },
  { name: 'Rajendra Prasad Hall', shortName: 'RP Hall', kind: 'hostel', coordinates: [87.3040, 22.3193] },
  { name: 'Patel Hall of Residence', shortName: 'Patel Hall', kind: 'hostel', coordinates: [87.3115, 22.3168] },
  { name: 'Lala Lajpat Rai Hall', shortName: 'LLR Hall', kind: 'hostel', coordinates: [87.3098, 22.3222] },
  { name: 'Radha Krishnan Hall', shortName: 'RK Hall', kind: 'hostel', coordinates: [87.3130, 22.3205] },
  { name: 'Sarojini Naidu Hall', shortName: 'SNVH', kind: 'hostel', coordinates: [87.3155, 22.3182] },
  { name: 'Nalanda Classroom Complex', shortName: 'Nalanda', kind: 'academic', coordinates: [87.3095, 22.3195] },
  { name: 'Vikramshila Classroom Complex', shortName: 'Vikramshila', kind: 'academic', coordinates: [87.3110, 22.3188] },
  { name: 'Central Library', shortName: 'Library', kind: 'library', coordinates: [87.3092, 22.3200] },
  { name: 'Technology Students Gymkhana', shortName: 'Gymkhana', kind: 'sports', coordinates: [87.3060, 22.3160] },
  { name: 'Tata Sports Complex', shortName: 'Tata Sports', kind: 'sports', coordinates: [87.3035, 22.3150] },
  { name: 'B. C. Roy Technology Hospital', shortName: 'BC Roy Hospital', kind: 'medical', coordinates: [87.3020, 22.3178] },
  { name: 'Main Building', shortName: 'Main Building', kind: 'admin', coordinates: [87.3088, 22.3192] },
  { name: 'Technology Guest House', shortName: 'TGH', kind: 'landmark', coordinates: [87.3050, 22.3210] },
  { name: 'Gopali Gate (Puri Gate)', shortName: 'Puri Gate', kind: 'gate', coordinates: [87.3160, 22.3140] },
  { name: 'Hijli Gate', shortName: 'Hijli Gate', kind: 'gate', coordinates: [87.2995, 22.3205] },
  { name: 'Scholars Avenue', shortName: 'Scholars Avenue', kind: 'landmark', coordinates: [87.3100, 22.3210] },
  { name: 'Takshashila Building', shortName: 'Takshashila', kind: 'academic', coordinates: [87.3105, 22.3178] },
];

const DEPARTMENTS = [
  { name: 'Department of Computer Science & Engineering', shortName: 'CSE', coordinates: [87.3106, 22.3192] },
  { name: 'Department of Electrical Engineering', shortName: 'EE', coordinates: [87.3082, 22.3185] },
  { name: 'Department of Mechanical Engineering', shortName: 'ME', coordinates: [87.3072, 22.3180] },
  { name: 'Department of Civil Engineering', shortName: 'CE', coordinates: [87.3078, 22.3199] },
  { name: 'Department of Mathematics', shortName: 'Maths', coordinates: [87.3090, 22.3186] },
  { name: 'Vinod Gupta School of Management', shortName: 'VGSoM', coordinates: [87.3120, 22.3172] },
];

// Jitter a base coordinate slightly so demo posts don't stack.
const near = (coords, j = 0.0015) => [
  coords[0] + (Math.random() - 0.5) * j,
  coords[1] + (Math.random() - 0.5) * j,
];

async function run() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected. Clearing existing data…');
  await Promise.all([
    User.deleteMany({}),
    Building.deleteMany({}),
    Department.deleteMany({}),
    CampusPost.deleteMany({}),
  ]);

  // ----- Buildings & departments -----
  const buildings = await Building.insertMany(
    BUILDINGS.map((b) => ({
      name: b.name,
      shortName: b.shortName,
      kind: b.kind,
      location: { type: 'Point', coordinates: b.coordinates },
    }))
  );
  const departments = await Department.insertMany(
    DEPARTMENTS.map((d) => ({
      name: d.name,
      shortName: d.shortName,
      location: { type: 'Point', coordinates: d.coordinates },
    }))
  );
  const byShort = Object.fromEntries(buildings.map((b) => [b.shortName, b]));
  console.log(`Inserted ${buildings.length} buildings, ${departments.length} departments.`);

  // ----- Users (password for all demo accounts: "password123") -----
  const users = await User.create([
    { name: 'Campus Administrator', email: 'admin@campusguard.in', password: 'password123', role: 'superadmin', isAdmin: true, department: 'Administration', avatarColor: '#4f46e5' },
    { name: 'Security Control Room', email: 'security@campusguard.in', password: 'password123', role: 'security', isAdmin: true, hall: 'Security Section', avatarColor: '#dc2626' },
    { name: 'Aarav Sharma', email: 'aarav@kgpian.iitkgp.ac.in', password: 'password123', role: 'student', hall: 'Nehru Hall', department: 'CSE', rollNumber: '22CS10012', avatarColor: '#2563eb' },
    { name: 'Priya Verma', email: 'priya@kgpian.iitkgp.ac.in', password: 'password123', role: 'student', hall: 'SNVH', department: 'EE', rollNumber: '22EE10044', avatarColor: '#db2777' },
    { name: 'Dr. Ramesh Iyer', email: 'ramesh@iitkgp.ac.in', password: 'password123', role: 'faculty', department: 'Mechanical Engineering', avatarColor: '#16a34a' },
    { name: 'Technology Robotix Society', email: 'robotix@kgpian.iitkgp.ac.in', password: 'password123', role: 'club', hall: 'Gymkhana', avatarColor: '#ea580c' },
  ]);
  const [admin, security, aarav, priya, faculty, club] = users;
  console.log(`Inserted ${users.length} users.`);

  // ----- Posts -----
  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 86400000);
  const daysAhead = (d) => new Date(now + d * 86400000);

  const posts = [
    // Safety / incidents
    { type: 'incident', category: 'suspicious_activity', title: 'Suspicious person near Nehru Hall gate', description: 'An unfamiliar person was seen loitering near the back gate around 11 PM.', status: 'acknowledged', priority: 'high', locationName: 'Nehru Hall', building: byShort['Nehru Hall']?._id, coords: near(byShort['Nehru Hall'].location.coordinates), createdBy: aarav, createdAt: daysAgo(1) },
    { type: 'incident', category: 'theft', title: 'Cycle stolen from Nalanda parking', description: 'Black Hercules cycle missing from the Nalanda cycle stand since morning.', status: 'open', priority: 'medium', locationName: 'Nalanda Complex', building: byShort['Nalanda']?._id, coords: near(byShort['Nalanda'].location.coordinates), createdBy: priya, createdAt: daysAgo(2) },
    { type: 'incident', category: 'medical_emergency', title: 'Student fainted at Tata Sports Complex', description: 'Dehydration case during football practice, ambulance was called.', status: 'resolved', priority: 'critical', locationName: 'Tata Sports Complex', building: byShort['Tata Sports']?._id, coords: near(byShort['Tata Sports'].location.coordinates), isAnonymous: true, createdAt: daysAgo(4) },
    { type: 'incident', category: 'accident', title: 'Two-wheeler skid near Scholars Avenue', description: 'Minor skid due to wet road, no serious injuries.', status: 'resolved', priority: 'medium', locationName: 'Scholars Avenue', building: byShort['Scholars Avenue']?._id, coords: near(byShort['Scholars Avenue'].location.coordinates), createdBy: aarav, createdAt: daysAgo(6) },
    { type: 'incident', category: 'fire', title: 'Short-circuit smoke in RP Hall mess', description: 'Smoke from a faulty exhaust fan in the mess kitchen; contained quickly.', status: 'resolved', priority: 'high', locationName: 'RP Hall', building: byShort['RP Hall']?._id, coords: near(byShort['RP Hall'].location.coordinates), isAnonymous: true, createdAt: daysAgo(9) },

    // Infrastructure
    { type: 'incident', category: 'broken_streetlight', title: 'Streetlight out on the road to LLR Hall', description: 'The stretch between the library and LLR is completely dark at night.', status: 'in_progress', priority: 'high', locationName: 'Near LLR Hall', building: byShort['LLR Hall']?._id, coords: near(byShort['LLR Hall'].location.coordinates), createdBy: priya, createdAt: daysAgo(3) },
    { type: 'incident', category: 'waterlogging', title: 'Severe waterlogging near Vikramshila', description: 'Ankle-deep water after last night’s rain blocking the main entrance.', status: 'open', priority: 'high', locationName: 'Vikramshila', building: byShort['Vikramshila']?._id, coords: near(byShort['Vikramshila'].location.coordinates), createdBy: aarav, createdAt: daysAgo(1) },
    { type: 'incident', category: 'internet', title: 'Wi-Fi down in Patel Hall B-block', description: 'No internet connectivity in the entire B-block since yesterday evening.', status: 'acknowledged', priority: 'medium', locationName: 'Patel Hall', building: byShort['Patel Hall']?._id, coords: near(byShort['Patel Hall'].location.coordinates), createdBy: priya, createdAt: daysAgo(2) },
    { type: 'incident', category: 'damaged_road', title: 'Large pothole on Scholars Avenue', description: 'Deep pothole is a hazard for cyclists, especially after dark.', status: 'open', priority: 'medium', locationName: 'Scholars Avenue', building: byShort['Scholars Avenue']?._id, coords: near(byShort['Scholars Avenue'].location.coordinates), isAnonymous: true, createdAt: daysAgo(5) },
    { type: 'incident', category: 'hostel_issue', title: 'No hot water supply in RK Hall', description: 'Geyser malfunction on the third floor for the past three days.', status: 'in_progress', priority: 'medium', locationName: 'RK Hall', building: byShort['RK Hall']?._id, coords: near(byShort['RK Hall'].location.coordinates), createdBy: aarav, createdAt: daysAgo(3) },
    { type: 'incident', category: 'electricity', title: 'Frequent power cuts in Takshashila', description: 'Lab sessions disrupted by repeated power trips this week.', status: 'open', priority: 'medium', locationName: 'Takshashila', building: byShort['Takshashila']?._id, coords: near(byShort['Takshashila'].location.coordinates), createdBy: faculty, createdAt: daysAgo(2) },

    // Campus / maintenance / construction
    { type: 'maintenance', category: 'construction', title: 'Road resurfacing near Main Building', description: 'Construction work ongoing; expect diversions between 9 AM – 5 PM.', status: 'in_progress', priority: 'medium', locationName: 'Main Building', building: byShort['Main Building']?._id, coords: near(byShort['Main Building'].location.coordinates), createdBy: admin, createdAt: daysAgo(4) },
    { type: 'incident', category: 'garbage', title: 'Overflowing bins behind SNVH mess', description: 'Garbage not collected for two days, becoming unhygienic.', status: 'open', priority: 'low', locationName: 'SNVH', building: byShort['SNVH']?._id, coords: near(byShort['SNVH'].location.coordinates), isAnonymous: true, createdAt: daysAgo(1) },
    { type: 'incident', category: 'animal_sighting', title: 'Snake spotted near Central Library lawn', description: 'A snake was seen in the bushes near the library entrance. Please be cautious.', status: 'acknowledged', priority: 'high', locationName: 'Central Library', building: byShort['Library']?._id, coords: near(byShort['Library'].location.coordinates), createdBy: priya, createdAt: daysAgo(2) },
    { type: 'incident', category: 'traffic', title: 'Auto congestion at Puri Gate', description: 'Autos blocking the gate during peak hours causing jams.', status: 'open', priority: 'low', locationName: 'Puri Gate', building: byShort['Puri Gate']?._id, coords: near(byShort['Puri Gate'].location.coordinates), createdBy: aarav, createdAt: daysAgo(3) },

    // Events
    { type: 'event', category: 'technical', title: 'Kshitij – Techno-Management Fest', description: 'Asia’s largest techno-management fest returns with workshops, guest lectures and competitions.', organizer: 'Technology Robotix Society', venue: 'Netaji Auditorium', eventDate: daysAhead(12), eventTime: '10:00 AM – 8:00 PM', registrationLink: 'https://ktj.in', locationName: 'Nalanda Complex', building: byShort['Nalanda']?._id, coords: near(byShort['Nalanda'].location.coordinates), createdBy: club, createdAt: daysAgo(2) },
    { type: 'event', category: 'cultural', title: 'Spring Fest – Cultural Night', description: 'Live music, dance performances and a celebrity concert under the stars.', organizer: 'Spring Fest Team', venue: 'Gymkhana Grounds', eventDate: daysAhead(20), eventTime: '6:00 PM onwards', registrationLink: 'https://springfest.in', locationName: 'Gymkhana', building: byShort['Gymkhana']?._id, coords: near(byShort['Gymkhana'].location.coordinates), createdBy: club, createdAt: daysAgo(3) },
    { type: 'event', category: 'workshop', title: 'Intro to Machine Learning Workshop', description: 'Hands-on beginner workshop covering ML fundamentals and a mini-project.', organizer: 'KOSS – Kharagpur Open Source Society', venue: 'CSE Dept. Seminar Hall', eventDate: daysAhead(3), eventTime: '4:00 PM – 6:30 PM', registrationLink: 'https://forms.gle/example', locationName: 'CSE Department', coords: near([87.3106, 22.3192]), createdBy: club, createdAt: daysAgo(1) },
    { type: 'event', category: 'sports', title: 'Inter-Hall Football Finals', description: 'Nehru Hall vs Patel Hall — come cheer for your hall!', organizer: 'Gymkhana Sports', venue: 'Tata Sports Complex', eventDate: daysAhead(1), eventTime: '5:00 PM', locationName: 'Tata Sports Complex', building: byShort['Tata Sports']?._id, coords: near(byShort['Tata Sports'].location.coordinates), createdBy: club, createdAt: daysAgo(2) },
    { type: 'event', category: 'talk', title: 'Distinguished Lecture: Future of Robotics', description: 'A talk by a leading roboticist, followed by Q&A.', organizer: 'Dept. of Mechanical Engineering', venue: 'Vikramshila Complex', eventDate: daysAhead(6), eventTime: '3:00 PM', locationName: 'Vikramshila', building: byShort['Vikramshila']?._id, coords: near(byShort['Vikramshila'].location.coordinates), createdBy: faculty, createdAt: daysAgo(1) },

    // Notices (published by administration/security)
    { type: 'notice', category: 'power_shutdown', title: 'Scheduled power shutdown: Nehru & LLR Halls', description: 'Maintenance shutdown on Sunday 6 AM – 10 AM. Please plan accordingly.', status: 'open', priority: 'high', validUntil: daysAhead(5), locationName: 'Nehru Hall', building: byShort['Nehru Hall']?._id, coords: near(byShort['Nehru Hall'].location.coordinates), createdBy: admin, createdAt: daysAgo(1) },
    { type: 'notice', category: 'road_closure', title: 'Road closure near Main Building', description: 'The road in front of the Main Building will be closed for resurfacing this week.', status: 'open', priority: 'medium', validUntil: daysAhead(7), locationName: 'Main Building', building: byShort['Main Building']?._id, coords: near(byShort['Main Building'].location.coordinates), createdBy: admin, createdAt: daysAgo(2) },
    { type: 'notice', category: 'internet_maintenance', title: 'Campus network maintenance tonight', description: 'Intermittent connectivity expected 1 AM – 3 AM during a core switch upgrade.', status: 'open', priority: 'low', validUntil: daysAhead(1), locationName: 'Campus-wide', coords: near([87.3091, 22.3190]), createdBy: admin, createdAt: daysAgo(1) },
    { type: 'notice', category: 'emergency_notice', title: 'Heavy rain advisory', description: 'IMD has issued a heavy rainfall warning. Avoid low-lying areas near Vikramshila.', status: 'open', priority: 'critical', validUntil: daysAhead(2), locationName: 'Campus-wide', coords: near([87.3100, 22.3188]), createdBy: security, createdAt: daysAgo(0) },
    { type: 'notice', category: 'academic_notice', title: 'Mid-semester exam schedule released', description: 'The mid-semester examination timetable has been published on the ERP portal.', status: 'open', priority: 'medium', validUntil: daysAhead(14), locationName: 'Central Library', building: byShort['Library']?._id, coords: near(byShort['Library'].location.coordinates), createdBy: admin, createdAt: daysAgo(3) },

    // Lost & Found
    { type: 'lost_found', category: 'lost_found', lostType: 'lost', title: 'Lost: Black JBL headphones', description: 'Left them in Nalanda room NR-121 after the afternoon lecture.', status: 'open', locationName: 'Nalanda Complex', building: byShort['Nalanda']?._id, coords: near(byShort['Nalanda'].location.coordinates), contactInfo: 'aarav@kgpian.iitkgp.ac.in', createdBy: aarav, createdAt: daysAgo(1) },
    { type: 'lost_found', category: 'lost_found', lostType: 'found', title: 'Found: Student ID card (EE dept)', description: 'Found an ID card near the EE department entrance. Collect from the dept office.', status: 'open', locationName: 'EE Department', coords: near([87.3082, 22.3185]), contactInfo: 'Dept office', isAnonymous: true, createdAt: daysAgo(2) },
    { type: 'lost_found', category: 'lost_found', lostType: 'lost', title: 'Lost: Blue water bottle at Tata Sports', description: 'Steel blue bottle with stickers, misplaced during practice.', status: 'resolved', locationName: 'Tata Sports Complex', building: byShort['Tata Sports']?._id, coords: near(byShort['Tata Sports'].location.coordinates), createdBy: priya, createdAt: daysAgo(5) },
    { type: 'lost_found', category: 'lost_found', lostType: 'found', title: 'Found: Set of keys near Central Library', description: 'A bunch of keys with a red keychain found on the library steps.', status: 'open', locationName: 'Central Library', building: byShort['Library']?._id, coords: near(byShort['Library'].location.coordinates), isAnonymous: true, createdAt: daysAgo(1) },
  ];

  const docs = posts.map((p) => {
    const { coords, createdBy, building, ...rest } = p;
    return {
      ...rest,
      building: building || undefined,
      location: coords ? { type: 'Point', coordinates: coords } : undefined,
      createdBy: p.isAnonymous ? null : createdBy?._id,
      createdByName: p.isAnonymous ? 'Anonymous' : createdBy?.name || 'Campus member',
      isAnonymous: !!p.isAnonymous,
      approved: true,
    };
  });

  // Use create() (not insertMany) so the pre-save hook stamps `layer`.
  await CampusPost.create(docs);
  console.log(`Inserted ${docs.length} campus posts.`);

  console.log('\nDemo accounts (password: password123):');
  console.log('  admin@campusguard.in     — Super Admin');
  console.log('  security@campusguard.in  — Security');
  console.log('  aarav@kgpian.iitkgp.ac.in — Student');
  console.log('\nSeed complete.');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
