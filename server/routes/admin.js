const express = require('express');
const router = express.Router();

const ctrl = require('../controllers/adminController');
const { protect, requireAdmin, requireRole } = require('../middleware/auth');

// Every admin route requires an authenticated staff user.
router.use(protect, requireAdmin);

router.get('/stats', ctrl.stats);

// Post moderation
router.get('/posts', ctrl.listPosts);
router.patch('/posts/:id/approve', ctrl.approvePost);
router.patch('/posts/:id/status', ctrl.setStatus);
router.delete('/posts/:id', ctrl.deletePost);

// User management (role elevation restricted to admin/superadmin)
router.get('/users', ctrl.listUsers);
router.patch('/users/:id/role', requireRole('admin', 'superadmin'), ctrl.setUserRole);

// Export
router.get('/export', ctrl.exportData);

module.exports = router;
