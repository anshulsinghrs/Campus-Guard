const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * Campus Guard — User model.
 *
 * Refactored from the Urban Mobility reporter profile. The mobility-mode
 * fields are replaced by campus roles and affiliation (hall / department),
 * while the JWT + bcrypt + email-verification machinery is reused as-is.
 */

// Campus roles, from least to most privileged. `guest` is never persisted
// (it represents an unauthenticated visitor) but is listed for parity with
// the frontend role model.
const ROLES = [
  'student',
  'faculty',
  'club',
  'security',
  'admin',
  'superadmin',
];

// Roles that grant moderation / administration powers.
const ADMIN_ROLES = ['security', 'admin', 'superadmin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please use a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },

    // ----- Campus profile -----
    role: { type: String, enum: ROLES, default: 'student', index: true },
    // Free-text affiliation shown on the profile, e.g. "Nehru Hall" or
    // "Dept. of Computer Science & Engineering".
    hall: { type: String, trim: true },
    department: { type: String, trim: true },
    rollNumber: { type: String, trim: true },
    avatarColor: { type: String, trim: true }, // seed a deterministic avatar

    locale: { type: String, default: 'en' },

    // Legacy admin flag — retained for backwards compatibility with the
    // ADMIN_EMAILS gate. `role` is the primary signal going forward.
    isAdmin: { type: Boolean, default: false },

    // Email verification — reused from the original platform. Campus Guard
    // ships with verification disabled by default (accounts are usable
    // immediately) but the machinery stays in place for production use.
    emailVerified: { type: Boolean, default: true },
    emailVerificationToken: { type: String, index: true, select: false },
    emailVerificationExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// True when the user has moderation/administration powers.
userSchema.virtual('isStaff').get(function () {
  return this.isAdmin || ADMIN_ROLES.includes(this.role);
});

userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

const User = mongoose.model('User', userSchema);
module.exports = User;
module.exports.ROLES = ROLES;
module.exports.ADMIN_ROLES = ADMIN_ROLES;
