const express = require('express');
const router = express.Router();
const Building = require('../models/Building');
const Department = require('../models/Department');

/**
 * Campus Guard — campus reference data (buildings, hostels, departments).
 * Powers search, the location picker and future campus overlays.
 */

// GET /api/campus/buildings?kind=hostel&q=nehru
router.get('/buildings', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.kind) filter.kind = { $in: String(req.query.kind).split(',') };
    if (req.query.q) {
      const rx = new RegExp(String(req.query.q).trim(), 'i');
      filter.$or = [{ name: rx }, { shortName: rx }, { description: rx }];
    }
    const items = await Building.find(filter)
      .sort({ name: 1 })
      .limit(500)
      .lean({ virtuals: true });
    res.json({ count: items.length, buildings: items });
  } catch (err) {
    next(err);
  }
});

// GET /api/campus/departments
router.get('/departments', async (_req, res, next) => {
  try {
    const items = await Department.find({})
      .sort({ name: 1 })
      .lean({ virtuals: true });
    res.json({ count: items.length, departments: items });
  } catch (err) {
    next(err);
  }
});

// GET /api/campus/search?q=... — unified search over buildings + departments.
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ results: [] });
    const rx = new RegExp(q, 'i');
    const [buildings, departments] = await Promise.all([
      Building.find({ $or: [{ name: rx }, { shortName: rx }] })
        .limit(8)
        .lean({ virtuals: true }),
      Department.find({ $or: [{ name: rx }, { shortName: rx }] })
        .limit(6)
        .lean({ virtuals: true }),
    ]);
    const results = [
      ...buildings.map((b) => ({
        id: b._id,
        label: b.name,
        sub: b.kind,
        lat: b.lat,
        lng: b.lng,
        kind: 'building',
      })),
      ...departments.map((d) => ({
        id: d._id,
        label: d.name,
        sub: 'department',
        lat: d.lat,
        lng: d.lng,
        kind: 'department',
      })),
    ].filter((r) => r.lat != null && r.lng != null);
    res.json({ results });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
