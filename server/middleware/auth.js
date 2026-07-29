const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ADMIN_ROLES } = require('../models/User');

/**
 * Campus Guard auth middleware.
 *
 * Reuses the original JWT machinery. The admin gate now understands campus
 * roles (security / admin / superadmin) in addition to the legacy isAdmin
 * flag and the ADMIN_EMAILS allow-list.
 */

async function loadReqUser(decoded) {
  const user = await User.findById(decoded.id).select('name email isAdmin role');
  return {
    id: decoded.id,
    name: user?.name,
    email: user?.email,
    role: user?.role || 'student',
    isAdmin: isAdminUser(user),
  };
}

/**
 * Required auth — rejects with 401 if no/invalid token.
 */
const protect = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await loadReqUser(decoded);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

/**
 * Optional auth — populates req.user if a valid token is present,
 * but never blocks the request.
 */
const optionalAuth = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
      req.user = await loadReqUser(decoded);
    } catch {
      /* ignore — treat as anonymous */
    }
  }
  next();
};

/**
 * Admin gate.
 *
 * A user is staff if their role is security/admin/superadmin, OR their
 * legacy isAdmin flag is set, OR their email is in ADMIN_EMAILS.
 */
function isAdminUser(user) {
  if (!user) return false;
  if (user.isAdmin) return true;
  if (ADMIN_ROLES.includes(user.role)) return true;
  const list = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(String(user.email || '').toLowerCase());
}

const requireAdmin = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: 'admin_required' });
  }
  next();
};

/**
 * Generic role gate. Usage: requireRole('admin', 'superadmin').
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
  if (req.user.isAdmin || roles.includes(req.user.role)) return next();
  return res.status(403).json({ error: 'insufficient_role' });
};

module.exports = { protect, optionalAuth, requireAdmin, requireRole, isAdminUser };
