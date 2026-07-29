const express = require('express');
const router = express.Router();

const ctrl = require('../controllers/postController');
const upload = require('../middleware/upload');
const { processUploadedImage } = require('../middleware/upload');
const { protect, optionalAuth } = require('../middleware/auth');

// Force the CampusPost type so /events is a thin view over /posts.
const forceEvent = (req, _res, next) => {
  req.query.type = 'event';
  req.forcedType = 'event';
  next();
};

router.get('/', forceEvent, optionalAuth, ctrl.list);
router.post(
  '/',
  protect, // must be signed in to publish an event
  forceEvent,
  upload.single('image'),
  processUploadedImage,
  ctrl.create
);

module.exports = router;
