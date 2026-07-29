const CampusPost = require('../models/CampusPost');
const User = require('../models/User');
const { ROLES } = require('../models/User');

/**
 * Campus Guard — admin controller.
 *
 * Moderation + management surface for security / administration roles:
 * approve/resolve reports, manage users, and export the dataset.
 */

// GET /api/admin/stats — richer counts for the admin dashboard.
exports.stats = async (_req, res, next) => {
  try {
    const [total, byType, byStatus, pending, users] = await Promise.all([
      CampusPost.countDocuments({}),
      CampusPost.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
      CampusPost.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      CampusPost.countDocuments({ approved: false }),
      User.countDocuments({}),
    ]);
    res.json({
      total,
      users,
      pending,
      byType: byType.map((r) => ({ label: r._id, count: r.count })),
      byStatus: byStatus.map((r) => ({ label: r._id, count: r.count })),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/posts — every post (including unapproved).
exports.listPosts = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.approved === 'false') filter.approved = false;
    const posts = await CampusPost.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(req.query.limit) || 500)
      .lean({ virtuals: true });
    res.json({ count: posts.length, posts });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/posts/:id/approve
exports.approvePost = async (req, res, next) => {
  try {
    const post = await CampusPost.findByIdAndUpdate(
      req.params.id,
      { approved: true, approvedAt: new Date(), approvedBy: req.user.id },
      { new: true }
    );
    if (!post) return res.status(404).json({ error: 'Post not found' });
    req.app.get('io')?.emit('post:update', { id: post._id });
    res.json(post);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/posts/:id/status
exports.setStatus = async (req, res, next) => {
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
    req.app.get('io')?.emit('post:update', { id: post._id, status });
    res.json(post);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/posts/:id
exports.deletePost = async (req, res, next) => {
  try {
    const post = await CampusPost.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    req.app.get('io')?.emit('post:update', { id: post._id, deleted: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/users
exports.listUsers = async (_req, res, next) => {
  try {
    const users = await User.find({})
      .select('name email role hall department createdAt isAdmin')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();
    res.json({ count: users.length, users });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/users/:id/role — superadmin/admin may change roles.
exports.setUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role' });
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role, isAdmin: ['admin', 'superadmin', 'security'].includes(role) },
      { new: true }
    ).select('name email role');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/export?format=json|geojson|csv
exports.exportData = async (req, res, next) => {
  try {
    const format = String(req.query.format || 'json').toLowerCase();
    const posts = await CampusPost.find({}).lean({ virtuals: true });

    if (format === 'geojson') {
      const features = posts
        .filter((p) => p.location?.coordinates?.length === 2)
        .map((p) => ({
          type: 'Feature',
          geometry: p.location,
          properties: {
            id: String(p._id),
            type: p.type,
            category: p.category,
            title: p.title,
            status: p.status,
            layer: p.layer,
            createdAt: p.createdAt,
          },
        }));
      res.setHeader('Content-Type', 'application/geo+json');
      res.setHeader('Content-Disposition', 'attachment; filename="campus-guard.geojson"');
      return res.json({ type: 'FeatureCollection', features });
    }

    if (format === 'csv') {
      const cols = ['id', 'type', 'category', 'title', 'status', 'lat', 'lng', 'createdAt'];
      const rows = posts.map((p) =>
        [
          p._id,
          p.type,
          p.category || '',
          `"${String(p.title || '').replace(/"/g, '""')}"`,
          p.status,
          p.lat ?? '',
          p.lng ?? '',
          p.createdAt?.toISOString?.() || p.createdAt,
        ].join(',')
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="campus-guard.csv"');
      return res.send([cols.join(','), ...rows].join('\n'));
    }

    res.setHeader('Content-Disposition', 'attachment; filename="campus-guard.json"');
    res.json(posts);
  } catch (err) {
    next(err);
  }
};
