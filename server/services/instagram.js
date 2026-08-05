/**
 * Campus Guard — TSG Instagram integration.
 *
 * Fetches recent media from the Technology Students' Gymkhana (TSG)
 * Instagram account and normalises each post into the Campus Guard shape,
 * geolocating it to a *proper campus venue* by scanning the caption. The
 * frontend renders the result both as a feed and as pins on the campus map.
 *
 * Live data requires an Instagram Graph API access token. Because Instagram
 * does not permit anonymous scraping of arbitrary accounts, live mode reads
 * the token owner's own media — point it at the TSG account's token (or a
 * token whose linked IG user is the TSG account). Configure via env:
 *
 *   INSTAGRAM_ACCESS_TOKEN   long-lived Graph API token (required for live)
 *   INSTAGRAM_USER_ID        IG user id to read (default: "me")
 *   INSTAGRAM_HANDLE         handle shown in the UI (default tsg.iitkharagpur)
 *   INSTAGRAM_GRAPH_BASE     API base (default https://graph.instagram.com)
 *   INSTAGRAM_LIMIT          number of posts to fetch (default 24)
 *   INSTAGRAM_CACHE_TTL_MS   response cache TTL (default 900000 = 15 min)
 *
 * With no token configured the route reports { configured: false } and the
 * frontend falls back to its curated sample feed.
 */

const HANDLE = process.env.INSTAGRAM_HANDLE || 'tsg.iitkharagpur';
const ACCOUNT = {
  handle: HANDLE,
  name: process.env.INSTAGRAM_NAME || "Technology Students' Gymkhana",
  url: `https://www.instagram.com/${HANDLE}`,
};

// Fallback pin: TSG headquarters (Technology Students' Gymkhana building).
const HOME = { lat: 22.316, lng: 87.306, locationName: "Technology Students' Gymkhana" };

// ----- Campus venue gazetteer (mirrors client/src/services/instagram.js) -----
const CAMPUS_VENUES = [
  { name: 'Netaji Auditorium', lat: 22.3197, lng: 87.3101, aliases: ['netaji auditorium', 'netaji audi', 'netaji'] },
  { name: 'Kalidas Auditorium', lat: 22.32, lng: 87.3104, aliases: ['kalidas auditorium', 'kalidas audi', 'kalidas'] },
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

/** Map a caption to a proper campus location (defaults to TSG HQ). */
function resolveVenue(caption = '') {
  const hay = ` ${String(caption).toLowerCase()} `;
  for (const v of CAMPUS_VENUES) {
    if (v.aliases.some((a) => hay.includes(a))) {
      return { lat: v.lat, lng: v.lng, locationName: v.name };
    }
  }
  return { ...HOME };
}

/** Short card title from the first line of a caption. */
function titleFromCaption(caption = '') {
  const firstLine = String(caption).split('\n').find((l) => l.trim()) || 'TSG update';
  const clean = firstLine.replace(/#[\w.]+/g, '').replace(/\s+/g, ' ').trim();
  return clean.length > 80 ? `${clean.slice(0, 77)}…` : clean || 'TSG update';
}

/** Light hashtag/keyword -> Campus Guard category classifier. */
function categoryFromCaption(caption = '') {
  const c = String(caption).toLowerCase();
  if (/(fest|kshitij|spring ?fest|concert|prom|illumination)/.test(c)) return 'fest';
  if (/(match|tournament|sports|football|cricket|athletic|gc|general championship)/.test(c)) return 'sports';
  if (/(workshop|hackathon|coding|robotics|tech|kdag|kossx?)/.test(c)) return 'technical';
  if (/(talk|lecture|guest|panel|seminar|session)/.test(c)) return 'talk';
  if (/(dance|music|drama|cultural|nite|night)/.test(c)) return 'cultural';
  if (/(election|result|notice|nomination|apply|recruit|hiring|deadline)/.test(c)) return 'announcement';
  return 'club_activity';
}

/** Normalise a raw Graph API media object into a Campus Guard post. */
function normalizeInstagramItem(raw = {}, i = 0) {
  const caption = raw.caption || '';
  const venue = resolveVenue(caption);
  const isVideo = raw.media_type === 'VIDEO';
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
    imageUrl: isVideo ? raw.thumbnail_url || null : raw.media_url || null,
    thumbnailUrl: raw.thumbnail_url || (isVideo ? null : raw.media_url) || null,
    permalink: raw.permalink || ACCOUNT.url,
    mediaType: raw.media_type || 'IMAGE',
    handle: ACCOUNT.handle,
    createdByName: ACCOUNT.name,
    createdAt: raw.timestamp || new Date().toISOString(),
    isAnonymous: false,
    comments: [],
    bookmarkedBy: [],
    upvotedBy: [],
    approved: true,
  };
}

function isConfigured() {
  return Boolean(process.env.INSTAGRAM_ACCESS_TOKEN);
}

// ----- In-memory response cache (avoids hammering the Graph API) -----
let cache = { at: 0, data: null };
const TTL = parseInt(process.env.INSTAGRAM_CACHE_TTL_MS || '900000', 10);

/**
 * Fetch and normalise the TSG feed. Returns
 * { configured, account, count, posts, cached?, error? }. Never throws — on
 * any failure it returns an empty, well-formed payload so the frontend can
 * fall back gracefully.
 */
async function getFeed({ force = false } = {}) {
  if (!isConfigured()) {
    return { configured: false, account: ACCOUNT, count: 0, posts: [] };
  }
  if (!force && cache.data && Date.now() - cache.at < TTL) {
    return { ...cache.data, cached: true };
  }

  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const userId = process.env.INSTAGRAM_USER_ID || 'me';
  const base = (process.env.INSTAGRAM_GRAPH_BASE || 'https://graph.instagram.com').replace(/\/$/, '');
  const limit = parseInt(process.env.INSTAGRAM_LIMIT || '24', 10);
  const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
  const url = `${base}/${encodeURIComponent(userId)}/media?fields=${fields}&limit=${limit}&access_token=${encodeURIComponent(token)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = json?.error?.message || `Instagram API error (${res.status})`;
      return { configured: true, account: ACCOUNT, count: 0, posts: [], error: message };
    }
    const posts = (json.data || []).map((m, i) => normalizeInstagramItem(m, i));
    const data = { configured: true, account: ACCOUNT, count: posts.length, posts };
    cache = { at: Date.now(), data };
    return data;
  } catch (err) {
    const message = err.name === 'AbortError' ? 'Instagram API request timed out' : err.message;
    return { configured: true, account: ACCOUNT, count: 0, posts: [], error: message };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  getFeed,
  isConfigured,
  resolveVenue,
  titleFromCaption,
  categoryFromCaption,
  normalizeInstagramItem,
  ACCOUNT,
  CAMPUS_VENUES,
};
