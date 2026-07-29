const express = require('express');
const router = express.Router();

const ctrl = require('../controllers/postController');
const upload = require('../middleware/upload');
const { processUploadedImage } = require('../middleware/upload');
const { optionalAuth } = require('../middleware/auth');

const forceLostFound = (req, _res, next) => {
  req.query.type = 'lost_found';
  req.forcedType = 'lost_found';
  next();
};

router.get('/', forceLostFound, optionalAuth, ctrl.list);
// Anyone (including anonymous) may report a lost or found item.
router.post(
  '/',
  forceLostFound,
  upload.single('image'),
  processUploadedImage,
  optionalAuth,
  ctrl.create
);

module.exports = router;
