const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { ROLES, ADMIN_ROLES } = require('../models/User');

/**
 * Campus Guard auth controller.
 *
 * Reuses the Urban Mobility JWT flow. For a smooth demonstration, email
 * verification is disabled by default: registration logs the user straight
 * in. The verify/resend endpoints remain available for production
 * deployments that want to re-enable the gate (set REQUIRE_EMAIL_VERIFY=true).
 */

const REQUIRE_EMAIL_VERIFY =
  String(process.env.REQUIRE_EMAIL_VERIFY || 'false').toLowerCase() === 'true';
const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 h

// Roles a user may self-assign at signup. Elevated roles are granted by an
// existing admin, never claimed during registration.
const SELF_ASSIGNABLE_ROLES = ['student', 'faculty', 'club'];

const AVATAR_COLORS = [
  '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c',
  '#16a34a', '#0891b2', '#ca8a04', '#4f46e5', '#0d9488',
];

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const newVerificationToken = () => crypto.randomBytes(32).toString('hex');

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  hall: u.hall,
  department: u.department,
  rollNumber: u.rollNumber,
  avatarColor: u.avatarColor,
  locale: u.locale,
  isAdmin: u.isAdmin || ADMIN_ROLES.includes(u.role),
  emailVerified: u.emailVerified,
});

/**
 * POST /api/auth/register
 * Creates the account and (unless email verification is required) returns a
 * JWT so the user is signed in immediately.
 */
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, password, hall, department, rollNumber } = req.body;
    let { role } = req.body;
    if (!SELF_ASSIGNABLE_ROLES.includes(role)) role = 'student';

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const avatarColor =
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const doc = {
      name,
      email,
      password,
      role,
      hall,
      department,
      rollNumber,
      avatarColor,
      emailVerified: !REQUIRE_EMAIL_VERIFY,
    };

    if (REQUIRE_EMAIL_VERIFY) {
      doc.emailVerificationToken = newVerificationToken();
      doc.emailVerificationExpires = new Date(Date.now() + VERIFICATION_TTL_MS);
    }

    const user = await User.create(doc);

    if (REQUIRE_EMAIL_VERIFY) {
      try {
        const emailService = require('../services/email');
        await emailService.sendVerificationEmail({
          to: user.email,
          name: user.name,
          token: user.emailVerificationToken,
        });
      } catch (mailErr) {
        console.error('[auth.register] email send failed:', mailErr.message);
      }
      return res.status(201).json({
        message: 'Account created. Check your email to verify your address.',
        email: user.email,
      });
    }

    const token = signToken(user._id);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 */
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    if (REQUIRE_EMAIL_VERIFY && !user.emailVerified) {
      return res.status(403).json({
        error: 'Please verify your email before signing in.',
        code: 'email_unverified',
        email: user.email,
      });
    }

    const token = signToken(user._id);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

/**
 * GET/POST /api/auth/verify-email — retained for production deployments.
 */
exports.verifyEmail = async (req, res, next) => {
  try {
    const token = req.params.token || req.body?.token;
    if (!token) return res.status(400).json({ error: 'Missing verification token' });

    const user = await User.findOne({ emailVerificationToken: token }).select(
      '+emailVerificationToken +emailVerificationExpires'
    );
    if (!user) return res.status(400).json({ error: 'Invalid or expired verification link' });
    if (user.emailVerificationExpires && user.emailVerificationExpires < new Date()) {
      return res.status(400).json({ error: 'Verification link has expired' });
    }

    user.emailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    const jwtToken = signToken(user._id);
    res.json({ token: jwtToken, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Missing email' });
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    const generic = { message: 'If that account exists and is unverified, a new link has been sent.' };
    if (!user || user.emailVerified) return res.json(generic);

    user.emailVerificationToken = newVerificationToken();
    user.emailVerificationExpires = new Date(Date.now() + VERIFICATION_TTL_MS);
    await user.save();
    try {
      const emailService = require('../services/email');
      await emailService.sendVerificationEmail({
        to: user.email,
        name: user.name,
        token: user.emailVerificationToken,
      });
    } catch (mailErr) {
      console.error('[auth.resendVerification] email send failed:', mailErr.message);
      return res.status(502).json({ error: 'Could not send email. Please try again later.' });
    }
    res.json(generic);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 */
exports.me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/auth/me — update campus profile.
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const fields = ['name', 'hall', 'department', 'rollNumber', 'locale'];
    for (const f of fields) {
      if (req.body[f] !== undefined) user[f] = req.body[f];
    }
    // Role changes are only allowed within the self-assignable set here;
    // elevation to security/admin is performed by an admin via /api/admin.
    if (req.body.role && SELF_ASSIGNABLE_ROLES.includes(req.body.role)) {
      user.role = req.body.role;
    }
    await user.save();
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
};

exports.ROLES = ROLES;
