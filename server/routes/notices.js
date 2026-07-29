const express = require('express');
const router = express.Router();

const ctrl = require('../controllers/postController');
const upload = require('../middleware/upload');
const { processUploadedImage } = require('../middleware/upload');
const { protect, optionalAuth, requireAdmin } = require('../middleware/auth');

const forceNotice = (req, _res, next) => {
  req.query.type = 'notice';
  req.forcedType = 'notice';
  next();
};

router.get('/', forceNotice, optionalAuth, ctrl.list);
// Only administration / security may publish official notices.
router.post(
  '/',
  protect,
  requireAdmin,
  forceNotice,
  upload.single('image'),
  processUploadedImage,
  ctrl.create
);

module.exports = router;
