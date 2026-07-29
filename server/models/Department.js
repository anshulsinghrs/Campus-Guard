const mongoose = require('mongoose');

/**
 * Campus Guard — Department / academic-unit model.
 *
 * Kept as its own collection (per the project data model) so posts can be
 * attributed to an academic department and analytics can group by unit.
 */
const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    shortName: { type: String, trim: true },
    // Optional map anchor for the department's main building.
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: { type: [Number] }, // [lng, lat]
    },
  },
  { timestamps: true }
);

departmentSchema.virtual('lat').get(function () {
  return this.location?.coordinates?.[1];
});
departmentSchema.virtual('lng').get(function () {
  return this.location?.coordinates?.[0];
});
departmentSchema.set('toJSON', { virtuals: true });
departmentSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Department', departmentSchema);
