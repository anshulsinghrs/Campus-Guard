const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const ctrl = require('../controllers/postController');
const upload = require('../middleware/upload');
const { processUploadedImage } = require('../middleware/upload');
const { protect, optionalAuth } = require('../middleware/auth');

const createValidators = [
  body('title').trim().isLength({ min: 3, max: 160 }),
  body('type').optional().isIn(require('../models/CampusPost').POST_TYPES),
];

// ----- Aggregations (declared before :id so they aren't shadowed) -----
router.get('/stats/summary', ctrl.summary);
router.get('/analytics', ctrl.analytics);

// ----- Collection -----
router.get('/', optionalAuth, ctrl.list);
router.post(
  '/',
  upload.single('image'),
  processUploadedImage,
  optionalAuth,
  createValidators,
  ctrl.create
);

// ----- Item -----
router.get('/:id', optionalAuth, ctrl.getOne);
router.put(
  '/:id',
  protect,
  upload.single('image'),
  processUploadedImage,
  ctrl.update
);
router.delete('/:id', protect, ctrl.remove);

// ----- Workflow / engagement -----
router.patch('/:id/status', protect, require('../middleware/auth').requireAdmin, ctrl.updateStatus);
router.post('/:id/comments', protect, ctrl.addComment);
router.post('/:id/bookmark', protect, ctrl.toggleBookmark);
router.post('/:id/upvote', protect, ctrl.toggleUpvote);

module.exports = router;
