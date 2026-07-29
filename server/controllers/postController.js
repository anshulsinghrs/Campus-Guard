const { validationResult } = require('express-validator');
const CampusPost = require('../models/CampusPost');

/**
 * Campus Guard — CampusPost controller.
 *
 * One controller backs every feature (reports, events, notices, lost & found,
 * maintenance). Type-specific routes (/events, /notices, /lost-found) reuse
 * these handlers by injecting a default `type` into req.query / req.body.
 */

// Fields a client is allowed to set when creating/updating a post.
const WRITABLE = [
  'type',
  'category',
  'title',
  'description',
  'locationName',
  'building',
  'department',
  'priority',
  'organizer',
  'eventDate',
  'eventTime',
  'venue',
  'registrationLink',
  'validUntil',
  'lostType',
  'contactInfo',
];

function pickWritable(body) {
  const out = {};
  for (const f of WRITABLE) {
    if (body[f] !== undefined && body[f] !== '') out[f] = body[f];
  }
  return out;
}

function coordsFromBody(body) {
  const lat = parseFloat(body.latitude ?? body.lat);
  const lng = parseFloat(body.longitude ?? body.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return { type: 'Point', coordinates: [lng, lat] };
  }
  return undefined;
}

function emit(req, event, payload) {
  try {
    req.app.get('io')?.emit(event, payload);
  } catch (_e) {
    /* socket optional */
  }
}

/**
 * GET /api/posts
 * Query params: type, category, layer, status, q, from, to, building,
 * department, lostType, near=lat,lng & radius, limit.
 */
exports.list = async (req, res, next) => {
  try {
    const q = req.query;
    const filter = {};

    if (q.type) filter.type = { $in: String(q.type).split(',') };
    if (q.category) filter.category = { $in: String(q.category).split(',') };
    if (q.layer) filter.layer = { $in: String(q.layer).split(',') };
    if (q.status) filter.status = { $in: String(q.status).split(',') };
    if (q.lostType) filter.lostType = q.lostType;
    if (q.building) filter.building = q.building;
    if (q.department) filter.department = q.department;
    if (q.mine && req.user) filter.createdBy = req.user.id;
    if (q.bookmarked && req.user) filter.bookmarkedBy = req.user.id;

    // Only show approved posts to the public; staff see everything.
    if (!req.user?.isAdmin && !q.includeUnapproved) filter.approved = true;

    if (q.from || q.to) {
      filter.createdAt = {};
      if (q.from) filter.createdAt.$gte = new Date(q.from);
      if (q.to) filter.createdAt.$lte = new Date(q.to);
    }

    if (q.q) {
      const rx = new RegExp(String(q.q).trim(), 'i');
      filter.$or = [
        { title: rx },
        { description: rx },
        { locationName: rx },
        { organizer: rx },
        { venue: rx },
      ];
    }

    if (q.near) {
      const [lat, lng] = String(q.near).split(',').map(Number);
      const radius = Number(q.radius) || 1000;
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        filter.location = {
          $near: {
            $geometry: { type: 'Point', coordinates: [lng, lat] },
            $maxDistance: radius,
          },
        };
      }
    }

    const limit = Math.min(Number(q.limit) || 1000, 2000);
    const posts = await CampusPost.find(filter)
      .sort(q.near ? {} : { createdAt: -1 })
      .limit(limit)
      .lean({ virtuals: true });

    res.json({ count: posts.length, posts });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/posts/:id
 */
exports.getOne = async (req, res, next) => {
  try {
    const post = await CampusPost.findById(req.params.id)
      .populate('building', 'name shortName kind')
      .populate('department', 'name shortName')
      .lean({ virtuals: true });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json(post);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/posts
 * Accepts multipart/form-data (optional image) or JSON. Anonymous posting
 * is allowed for reports and lost & found.
 */
exports.create = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const data = pickWritable(req.body);
    if (!data.type) data.type = req.forcedType || 'incident';

    const location = coordsFromBody(req.body);
    if (location) {
      data.location = location;
    } else if (['incident', 'maintenance', 'lost_found'].includes(data.type)) {
      return res.status(400).json({ error: 'A map location is required for this post.' });
    }

    const isAnonymous =
      String(req.body.isAnonymous).toLowerCase() === 'true' || !req.user;
    data.isAnonymous = isAnonymous && data.type !== 'notice';

    if (!data.isAnonymous && req.user) {
      data.createdBy = req.user.id;
      data.createdByName = req.user.name || 'Campus member';
    } else {
      data.createdByName = 'Anonymous';
    }

    // Image (processed + EXIF-stripped by the upload middleware).
    if (req.file) {
      data.imageUrl = `/uploads/${req.file.filename}`;
      if (req.fileThumbnail) data.thumbnailUrl = req.fileThumbnail;
    }

    // Notices published by staff are auto-approved; anonymous public reports
    // are also visible immediately (moderation is post-hoc via the admin UI).
    const post = await CampusPost.create(data);
    emit(req, 'post:new', { id: post._id, type: post.type, layer: post.layer });

    res.status(201).json(post.toObject({ virtuals: true }));
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/posts/:id — owner or staff.
 */
exports.update = async (req, res, next) => {
  try {
    const post = await CampusPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const isOwner =
      req.user && post.createdBy && String(post.createdBy) === req.user.id;
    if (!isOwner && !req.user?.isAdmin) {
      return res.status(403).json({ error: 'Not allowed to edit this post' });
    }

    const data = pickWritable(req.body);
    Object.assign(post, data);
    const location = coordsFromBody(req.body);
    if (location) post.location = location;
    if (req.file) {
      post.imageUrl = `/uploads/${req.file.filename}`;
      if (req.fileThumbnail) post.thumbnailUrl = req.fileThumbnail;
    }
    await post.save();
    emit(req, 'post:update', { id: post._id });
    res.json(post.toObject({ virtuals: true }));
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/posts/:id — owner or staff.
 */
exports.remove = async (req, res, next) => {
  try {
    const post = await CampusPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const isOwner =
      req.user && post.createdBy && String(post.createdBy) === req.user.id;
    if (!isOwner && !req.user?.isAdmin) {
      return res.status(403).json({ error: 'Not allowed to delete this post' });
    }
    await post.deleteOne();
    emit(req, 'post:update', { id: post._id, deleted: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/posts/:id/status — staff only. Updates workflow status.
 */
exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!CampusPost.STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const post = await CampusPost.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!post) return res.status(404).json({ error: 'Post not found' });
    emit(req, 'post:update', { id: post._id, status });
    res.json(post.toObject({ virtuals: true }));
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/posts/:id/comments — authenticated users.
 */
exports.addComment = async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Comment text required' });
    const post = await CampusPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    post.comments.push({
      author: req.user.id,
      authorName: req.user.name || 'Campus member',
      text,
    });
    await post.save();
    emit(req, 'post:update', { id: post._id });
    res.status(201).json(post.comments[post.comments.length - 1]);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/posts/:id/bookmark — toggle bookmark for the current user.
 */
exports.toggleBookmark = async (req, res, next) => {
  try {
    const post = await CampusPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const uid = req.user.id;
    const idx = post.bookmarkedBy.findIndex((b) => String(b) === uid);
    if (idx >= 0) post.bookmarkedBy.splice(idx, 1);
    else post.bookmarkedBy.push(uid);
    await post.save();
    res.json({ bookmarked: idx < 0, bookmarkCount: post.bookmarkedBy.length });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/posts/:id/upvote — toggle upvote for the current user.
 */
exports.toggleUpvote = async (req, res, next) => {
  try {
    const post = await CampusPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const uid = req.user.id;
    const idx = post.upvotedBy.findIndex((b) => String(b) === uid);
    if (idx >= 0) post.upvotedBy.splice(idx, 1);
    else post.upvotedBy.push(uid);
    await post.save();
    res.json({ upvoted: idx < 0, upvoteCount: post.upvotedBy.length });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/posts/stats/summary — dashboard cards.
 */
exports.summary = async (req, res, next) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [
      openReports,
      resolvedReports,
      todaysEvents,
      activeNotices,
      lostItems,
      recent,
    ] = await Promise.all([
      CampusPost.countDocuments({
        type: { $in: ['incident', 'maintenance'] },
        status: { $in: ['open', 'acknowledged', 'in_progress'] },
      }),
      CampusPost.countDocuments({
        type: { $in: ['incident', 'maintenance'] },
        status: 'resolved',
      }),
      CampusPost.countDocuments({
        type: 'event',
        eventDate: { $gte: startOfDay },
      }),
      CampusPost.countDocuments({ type: 'notice' }),
      CampusPost.countDocuments({ type: 'lost_found', status: { $ne: 'resolved' } }),
      CampusPost.find({})
        .sort({ createdAt: -1 })
        .limit(8)
        .select('type category title status createdAt layer createdByName')
        .lean(),
    ]);

    res.json({
      openReports,
      resolvedReports,
      todaysEvents,
      activeNotices,
      lostItems,
      recent,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/posts/analytics — chart-ready aggregations.
 */
exports.analytics = async (req, res, next) => {
  try {
    const [byCategory, byStatus, byLayer, monthly, topLocations, topUsers] =
      await Promise.all([
        CampusPost.aggregate([
          { $match: { type: { $in: ['incident', 'maintenance'] } } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 15 },
        ]),
        CampusPost.aggregate([
          { $match: { type: { $in: ['incident', 'maintenance'] } } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        CampusPost.aggregate([
          { $group: { _id: '$layer', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        CampusPost.aggregate([
          {
            $group: {
              _id: {
                y: { $year: '$createdAt' },
                m: { $month: '$createdAt' },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { '_id.y': 1, '_id.m': 1 } },
          { $limit: 12 },
        ]),
        CampusPost.aggregate([
          { $match: { locationName: { $nin: [null, ''] } } },
          { $group: { _id: '$locationName', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 8 },
        ]),
        CampusPost.aggregate([
          { $match: { isAnonymous: false, createdByName: { $nin: [null, 'Anonymous'] } } },
          { $group: { _id: '$createdByName', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 8 },
        ]),
      ]);

    res.json({
      byCategory: byCategory.map((r) => ({ label: r._id, count: r.count })),
      byStatus: byStatus.map((r) => ({ label: r._id, count: r.count })),
      byLayer: byLayer.map((r) => ({ label: r._id, count: r.count })),
      monthly: monthly.map((r) => ({
        label: `${r._id.y}-${String(r._id.m).padStart(2, '0')}`,
        count: r.count,
      })),
      topLocations: topLocations.map((r) => ({ label: r._id, count: r.count })),
      topUsers: topUsers.map((r) => ({ label: r._id, count: r.count })),
    });
  } catch (err) {
    next(err);
  }
};
