const express = require('express');
const router = express.Router();
const instagram = require('../services/instagram');

/**
 * GET /api/instagram/feed
 *
 * Recent TSG Instagram activity, normalised into Campus Guard posts and
 * geolocated to campus venues. Public (read-only). Returns
 * { configured, account, count, posts }.
 *
 * Pass ?refresh=1 to bypass the in-memory cache.
 */
router.get('/feed', async (req, res, next) => {
  try {
    const data = await instagram.getFeed({ force: req.query.refresh === '1' });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
