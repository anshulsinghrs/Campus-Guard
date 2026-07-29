const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const ctrl = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 60 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('role').optional().isIn(['student', 'faculty', 'club']),
    body('hall').optional().trim(),
    body('department').optional().trim(),
  ],
  ctrl.register
);

router.post(
  '/login',
  [body('email').isEmail().normalizeEmail(), body('password').exists()],
  ctrl.login
);

// Email verification — retained for production deployments.
router.get('/verify-email/:token', ctrl.verifyEmail);
router.post('/verify-email', ctrl.verifyEmail);
router.post(
  '/resend-verification',
  [body('email').isEmail().normalizeEmail()],
  ctrl.resendVerification
);

router.get('/me', protect, ctrl.me);
router.patch('/me', protect, ctrl.updateProfile);

module.exports = router;
