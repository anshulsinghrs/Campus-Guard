const mongoose = require('mongoose');

/**
 * Campus Guard — unified CampusPost model.
 *
 * A single collection backs every feature on the platform. Records are
 * discriminated by `type`, and further classified by `category`. This
 * "one generalized model" approach (see the project brief) means the
 * interactive campus map, dashboards and analytics can query one place
 * and render every kind of post with a shared shape.
 *
 *   type          category examples
 *   ------------  -------------------------------------------------------
 *   incident      accident, theft, medical_emergency, broken_streetlight…
 *   event         cultural, technical, sports, workshop, talk…
 *   notice        road_closure, power_shutdown, emergency_notice…
 *   lost_found    lost / found items
 *   maintenance   construction, general maintenance work
 *
 * Location is stored as a GeoJSON Point ([lng, lat]) so MongoDB's
 * 2dsphere index powers "near me" queries, exactly as the original
 * Urban Mobility incident model did.
 */

// ---- Post types (top-level discriminator) ----
const POST_TYPES = ['incident', 'event', 'notice', 'lost_found', 'maintenance'];

// ---- Report categories, grouped (mirrors client/src/config/campus.js) ----
// Safety
const SAFETY_CATEGORIES = [
  'accident',
  'theft',
  'medical_emergency',
  'fire',
  'suspicious_activity',
];
// Infrastructure
const INFRASTRUCTURE_CATEGORIES = [
  'broken_streetlight',
  'damaged_road',
  'broken_footpath',
  'waterlogging',
  'electricity',
  'internet',
  'hostel_issue',
];
// Campus
const CAMPUS_CATEGORIES = ['construction', 'garbage', 'traffic', 'animal_sighting'];
// Community
const COMMUNITY_CATEGORIES = ['lost_found', 'book_exchange', 'study_group'];
// Other
const OTHER_CATEGORIES = ['miscellaneous'];

// Event categories
const EVENT_CATEGORIES = [
  'cultural',
  'technical',
  'sports',
  'workshop',
  'talk',
  'fest',
  'club_activity',
  'academic',
  'other',
];

// Notice categories (administration-published)
const NOTICE_CATEGORIES = [
  'road_closure',
  'maintenance',
  'power_shutdown',
  'internet_maintenance',
  'emergency_notice',
  'hostel_notice',
  'academic_notice',
];

const ALL_CATEGORIES = [
  ...SAFETY_CATEGORIES,
  ...INFRASTRUCTURE_CATEGORIES,
  ...CAMPUS_CATEGORIES,
  ...COMMUNITY_CATEGORIES,
  ...OTHER_CATEGORIES,
  ...EVENT_CATEGORIES,
  ...NOTICE_CATEGORIES,
];

// ---- Status lifecycle ----
// Reports/maintenance move open -> acknowledged -> in_progress -> resolved.
// Lost & found use open (unresolved) -> resolved (claimed/returned).
// Notices/events default to open and are governed by their date window.
const STATUSES = [
  'open',
  'acknowledged',
  'in_progress',
  'resolved',
  'closed',
  'rejected',
];

const PRIORITIES = ['low', 'medium', 'high', 'critical'];

// Layer keys drive map toggles + marker colours. Derived from type/category.
const LAYERS = [
  'safety',
  'infrastructure',
  'events',
  'notices',
  'lost_found',
  'construction',
  'community',
  'instagram',
];

/**
 * Derive the map layer (and therefore marker colour) for a post from its
 * type + category. Kept in the model so the API can stamp `layer` on every
 * record and the client never has to re-derive it.
 */
function deriveLayer({ type, category }) {
  if (type === 'event') return 'events';
  if (type === 'notice') return 'notices';
  if (type === 'lost_found') return 'lost_found';
  if (type === 'maintenance' || category === 'construction') return 'construction';
  if (SAFETY_CATEGORIES.includes(category)) return 'safety';
  if (INFRASTRUCTURE_CATEGORIES.includes(category)) return 'infrastructure';
  if (CAMPUS_CATEGORIES.includes(category)) return 'safety';
  if (COMMUNITY_CATEGORIES.includes(category)) return 'community';
  return 'community';
}

// ---- Embedded comment sub-document ----
const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, trim: true, default: 'Anonymous' },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

const campusPostSchema = new mongoose.Schema(
  {
    // ----- Discriminators -----
    type: { type: String, enum: POST_TYPES, required: true, index: true },
    category: { type: String, enum: ALL_CATEGORIES, index: true },
    // Cached map layer — derived on save from type/category.
    layer: { type: String, enum: LAYERS, index: true },

    // ----- Core content -----
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 4000 },

    // ----- Location -----
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        validate: {
          validator: (v) =>
            !v ||
            (Array.isArray(v) &&
              v.length === 2 &&
              v[0] >= -180 &&
              v[0] <= 180 &&
              v[1] >= -90 &&
              v[1] <= 90),
          message: 'coordinates must be [lng, lat] within valid ranges',
        },
      },
    },
    // Human-readable place: "Nehru Hall of Residence", "Nalanda Complex" …
    locationName: { type: String, trim: true },
    building: { type: mongoose.Schema.Types.ObjectId, ref: 'Building', default: null },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },

    // ----- Media -----
    imageUrl: { type: String, trim: true },
    thumbnailUrl: { type: String, trim: true },

    // ----- Workflow -----
    status: { type: String, enum: STATUSES, default: 'open', index: true },
    priority: { type: String, enum: PRIORITIES, default: 'medium', index: true },

    // ----- Event-specific -----
    organizer: { type: String, trim: true },
    eventDate: { type: Date },
    eventTime: { type: String, trim: true }, // free-text, e.g. "18:00 – 21:00"
    venue: { type: String, trim: true },
    registrationLink: { type: String, trim: true },

    // ----- Notice-specific -----
    validUntil: { type: Date }, // notice / event auto-expiry window

    // ----- Lost & Found-specific -----
    lostType: { type: String, enum: ['lost', 'found'], default: undefined },
    contactInfo: { type: String, trim: true },

    // ----- Reporter identity & consent -----
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdByName: { type: String, trim: true, default: 'Anonymous' },
    isAnonymous: { type: Boolean, default: false },

    // ----- Community engagement -----
    comments: { type: [commentSchema], default: [] },
    bookmarkedBy: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    upvotedBy: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },

    // ----- Moderation -----
    approved: { type: Boolean, default: true, index: true },
    approvedAt: { type: Date, default: null },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    adminNote: { type: String, default: null },

    schemaVersion: { type: String, default: '1.0', index: true },
  },
  { timestamps: true }
);

// Keep the derived layer in sync on every write.
campusPostSchema.pre('save', function (next) {
  this.layer = deriveLayer({ type: this.type, category: this.category });
  if (this.isAnonymous) {
    this.createdBy = null;
    this.createdByName = 'Anonymous';
  }
  next();
});

// Geospatial + common query indexes.
campusPostSchema.index({ location: '2dsphere' });
campusPostSchema.index({ type: 1, createdAt: -1 });
campusPostSchema.index({ layer: 1, status: 1 });

// Convenience virtuals so the client can read post.lat / post.lng directly.
campusPostSchema.virtual('lat').get(function () {
  return this.location?.coordinates?.[1];
});
campusPostSchema.virtual('lng').get(function () {
  return this.location?.coordinates?.[0];
});
campusPostSchema.virtual('commentCount').get(function () {
  return this.comments?.length || 0;
});
campusPostSchema.virtual('bookmarkCount').get(function () {
  return this.bookmarkedBy?.length || 0;
});

campusPostSchema.set('toJSON', { virtuals: true });
campusPostSchema.set('toObject', { virtuals: true });

const CampusPost = mongoose.model('CampusPost', campusPostSchema);

module.exports = CampusPost;
module.exports.POST_TYPES = POST_TYPES;
module.exports.SAFETY_CATEGORIES = SAFETY_CATEGORIES;
module.exports.INFRASTRUCTURE_CATEGORIES = INFRASTRUCTURE_CATEGORIES;
module.exports.CAMPUS_CATEGORIES = CAMPUS_CATEGORIES;
module.exports.COMMUNITY_CATEGORIES = COMMUNITY_CATEGORIES;
module.exports.OTHER_CATEGORIES = OTHER_CATEGORIES;
module.exports.EVENT_CATEGORIES = EVENT_CATEGORIES;
module.exports.NOTICE_CATEGORIES = NOTICE_CATEGORIES;
module.exports.ALL_CATEGORIES = ALL_CATEGORIES;
module.exports.STATUSES = STATUSES;
module.exports.PRIORITIES = PRIORITIES;
module.exports.LAYERS = LAYERS;
module.exports.deriveLayer = deriveLayer;
