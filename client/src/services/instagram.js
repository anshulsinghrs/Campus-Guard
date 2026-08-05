// Campus Guard — TSG Instagram activity feed.
//
// This module turns activity from the Technology Students' Gymkhana (TSG)
// Instagram account into map-ready Campus Guard posts. Each item is placed
// at a *proper campus location* by scanning its caption for known IIT
// Kharagpur venues (see resolveVenue) so it can be shown as a pin on the
// interactive map alongside everything else.
//
// Live data flows from the backend (`GET /api/instagram/feed`, which calls
// the Instagram Graph API when credentials are configured). When there is no
// reachable backend — e.g. the GitHub Pages frontend-only demo — the app
// falls back to the curated sample feed below so the feature is fully
// explorable out of the box.

// ----- The TSG account this feed tracks -----
export const TSG_ACCOUNT = {
  handle: 'tsg.iitkharagpur',
  name: "Technology Students' Gymkhana",
  url: 'https://www.instagram.com/tsg.iitkharagpur',
  // Fallback pin when a caption mentions no recognisable venue: the TSG
  // headquarters (Technology Students' Gymkhana building).
  home: { lat: 22.316, lng: 87.306, locationName: "Technology Students' Gymkhana" },
};

// ----- Campus venue gazetteer (IIT Kharagpur) -----
// Ordered most-specific first: resolveVenue() returns the first venue whose
// any alias appears in the caption. Coordinates mirror the demo gazetteer
// used elsewhere so pins line up across the app.
export const CAMPUS_VENUES = [
  { name: 'Netaji Auditorium', lat: 22.3197, lng: 87.3101, aliases: ['netaji auditorium', 'netaji audi', 'netaji'] },
  { name: 'Kalidas Auditorium', lat: 22.3200, lng: 87.3104, aliases: ['kalidas auditorium', 'kalidas audi', 'kalidas'] },
  { name: 'Tata Sports Complex', lat: 22.315, lng: 87.3035, aliases: ['tata sports', 'tata stadium', 'sports complex'] },
  { name: 'Jnan Ghosh Stadium', lat: 22.3143, lng: 87.3042, aliases: ['jnan ghosh', 'gymkhana stadium', 'athletics'] },
  { name: "Technology Students' Gymkhana", lat: 22.316, lng: 87.306, aliases: ['technology students gymkhana', 'tsg gymkhana', 'gymkhana grounds', 'gymkhana'] },
  { name: 'Nalanda Classroom Complex', lat: 22.3195, lng: 87.3095, aliases: ['nalanda'] },
  { name: 'Vikramshila Classroom Complex', lat: 22.3188, lng: 87.311, aliases: ['vikramshila'] },
  { name: 'Takshashila', lat: 22.3178, lng: 87.3105, aliases: ['takshashila'] },
  { name: 'Central Library', lat: 22.32, lng: 87.3092, aliases: ['central library', 'library'] },
  { name: 'Main Building', lat: 22.3192, lng: 87.3088, aliases: ['main building', 'admin building'] },
  { name: 'Scholars Avenue', lat: 22.321, lng: 87.31, aliases: ['scholars avenue', 'scholars'] },
  { name: 'B. C. Roy Technology Hospital', lat: 22.3178, lng: 87.302, aliases: ['bc roy', 'b.c. roy', 'bc roy hospital', 'technology hospital'] },
  { name: 'Department of Computer Science & Engineering', lat: 22.3192, lng: 87.3106, aliases: ['computer science', 'cse dept', 'cse department', ' cse'] },
  { name: 'Department of Electrical Engineering', lat: 22.3185, lng: 87.3082, aliases: ['electrical engineering', 'ee dept', 'ee department'] },
  { name: 'Nehru Hall of Residence', lat: 22.3205, lng: 87.307, aliases: ['nehru hall', 'nehru'] },
  { name: 'Rajendra Prasad Hall', lat: 22.3193, lng: 87.304, aliases: ['rajendra prasad', 'rp hall'] },
  { name: 'Patel Hall of Residence', lat: 22.3168, lng: 87.3115, aliases: ['patel hall', 'patel'] },
  { name: 'Lala Lajpat Rai Hall', lat: 22.3222, lng: 87.3098, aliases: ['lala lajpat rai', 'llr hall', 'llr'] },
  { name: 'Radha Krishnan Hall', lat: 22.3205, lng: 87.313, aliases: ['radha krishnan', 'rk hall'] },
  { name: 'Sarojini Naidu Hall', lat: 22.3182, lng: 87.3155, aliases: ['sarojini naidu', 'snvh', 'sn hall'] },
  { name: 'Azad Hall of Residence', lat: 22.315, lng: 87.307, aliases: ['azad hall', 'maulana azad', 'azad'] },
  { name: 'Gopali Gate (Puri Gate)', lat: 22.314, lng: 87.316, aliases: ['puri gate', 'gopali gate', 'gopali'] },
];

/**
 * Map a free-text caption to a proper campus location. Returns
 * { lat, lng, locationName }, defaulting to the TSG headquarters when no
 * known venue is mentioned.
 */
export function resolveVenue(caption = '') {
  const hay = ` ${String(caption).toLowerCase()} `;
  for (const v of CAMPUS_VENUES) {
    if (v.aliases.some((a) => hay.includes(a))) {
      return { lat: v.lat, lng: v.lng, locationName: v.name };
    }
  }
  return { ...TSG_ACCOUNT.home };
}

// Derive a short card title from the first line / sentence of a caption.
export function titleFromCaption(caption = '') {
  const firstLine = String(caption).split('\n').find((l) => l.trim()) || 'TSG update';
  const clean = firstLine.replace(/#[\w.]+/g, '').replace(/\s+/g, ' ').trim();
  return clean.length > 80 ? `${clean.slice(0, 77)}…` : clean || 'TSG update';
}

// Very light hashtag/keyword -> Campus Guard category classifier, so the
// card icon and the map marker read sensibly.
export function categoryFromCaption(caption = '') {
  const c = String(caption).toLowerCase();
  if (/(fest|kshitij|spring ?fest|concert|prom|illumination)/.test(c)) return 'fest';
  if (/(match|tournament|sports|football|cricket|athletic|gc|general championship)/.test(c)) return 'sports';
  if (/(workshop|hackathon|coding|robotics|tech|kdag|kossx?)/.test(c)) return 'technical';
  if (/(talk|lecture|guest|panel|seminar|session)/.test(c)) return 'talk';
  if (/(dance|music|drama|cultural|nite|night)/.test(c)) return 'cultural';
  if (/(election|result|notice|nomination|apply|recruit|hiring|deadline)/.test(c)) return 'announcement';
  return 'club_activity';
}

/**
 * Normalise a raw Instagram Graph API media object into a Campus Guard
 * post-shaped item that the map, cards and detail view can all render.
 * Kept in sync with the server-side normaliser.
 */
export function normalizeInstagramItem(raw, i = 0) {
  const caption = raw.caption || '';
  const venue = resolveVenue(caption);
  return {
    _id: `ig-${raw.id || i}`,
    _source: 'instagram',
    type: 'social',
    category: categoryFromCaption(caption),
    layer: 'instagram',
    title: titleFromCaption(caption),
    description: caption,
    caption,
    status: 'open',
    priority: 'low',
    locationName: venue.locationName,
    location: { type: 'Point', coordinates: [venue.lng, venue.lat] },
    lat: venue.lat,
    lng: venue.lng,
    imageUrl: raw.media_type === 'VIDEO' ? raw.thumbnail_url || null : raw.media_url || null,
    thumbnailUrl: raw.thumbnail_url || (raw.media_type === 'VIDEO' ? null : raw.media_url) || null,
    permalink: raw.permalink || TSG_ACCOUNT.url,
    mediaType: raw.media_type || 'IMAGE',
    handle: TSG_ACCOUNT.handle,
    createdByName: TSG_ACCOUNT.name,
    createdAt: raw.timestamp || new Date().toISOString(),
    isAnonymous: false,
    comments: [],
    bookmarkedBy: [],
    upvotedBy: [],
    approved: true,
  };
}

// ---------------------------------------------------------------------------
// Curated sample feed (demo fallback).
//
// Illustrative TSG-style activity, written to exercise the caption -> venue
// geocoder above. Every caption names a real campus venue so each item lands
// on a proper map location. Replace with live data by configuring the
// backend Instagram integration (see server/services/instagram.js).
// ---------------------------------------------------------------------------
const now = Date.now();
const hoursAgo = (h) => new Date(now - h * 3600000).toISOString();

const SAMPLE_MEDIA = [
  {
    caption:
      "🎪 Spring Fest is BACK! The main stage at Gymkhana Grounds comes alive tonight with the celebrity concert. Gates open at 6 PM — bring your ID cards! #SpringFest #TSG #IITKGP",
    days: 6,
  },
  {
    caption:
      '🤖 Kshitij — Asia\'s largest techno-management fest — kicks off at Netaji Auditorium. Guest lectures, robotics showdowns and workshops all week. See you there! #Kshitij #TSG',
    days: 18,
  },
  {
    caption:
      '⚽ Inter-Hall General Championship: the football finals are at the Tata Sports Complex this evening, 5 PM. Come cheer for your hall! #GC #TSGSports',
    days: 4,
  },
  {
    caption:
      '🗳️ TSG Elections 2026 — results will be announced at the Main Building at 8 PM today. Thank you to everyone who voted. #TSGElections #IITKGP',
    days: 9,
  },
  {
    caption:
      '🎭 Rendezvous Cultural Night lights up Kalidas Auditorium this Saturday — dance, drama and live music by campus societies. Free entry! #CultanTSG',
    days: 12,
  },
  {
    caption:
      '💻 Hack@KGP 24-hour hackathon at the Nalanda Complex this weekend. Registrations close Friday — build something amazing! #KOSS #TSGTech',
    days: 2,
  },
  {
    caption:
      '🎤 Distinguished Alumni Talk Series at Vikramshila this Friday, 3 PM. An evening of stories from KGP graduates who changed the world. #TSGTalks',
    days: 7,
  },
  {
    caption:
      '🩸 Blood donation camp organised with B. C. Roy Technology Hospital — donate at the Gymkhana this Thursday, 10 AM to 4 PM. Every drop counts. #TSGCares',
    days: 3,
  },
  {
    caption:
      '📣 Applications are OPEN for the TSG core team! Head to the Technology Students\' Gymkhana office or apply online by Sunday. #JoinTSG',
    days: 1,
  },
  {
    caption:
      '🏆 Illumination & Rangoli returns to Patel Hall this Diwali — witness the diyas light up the halls of residence. #IllumiTSG #IITKGP',
    days: 15,
  },
];

export function buildInstagramDemoFeed() {
  const posts = SAMPLE_MEDIA.map((m, i) =>
    normalizeInstagramItem(
      {
        id: `demo-${i + 1}`,
        caption: m.caption,
        media_type: 'IMAGE',
        media_url: null,
        permalink: TSG_ACCOUNT.url,
        timestamp: hoursAgo(m.days * 24 + (i % 12)),
      },
      i
    )
  );
  return {
    configured: false,
    demo: true,
    account: { handle: TSG_ACCOUNT.handle, name: TSG_ACCOUNT.name, url: TSG_ACCOUNT.url },
    count: posts.length,
    posts,
  };
}
