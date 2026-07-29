const mongoose = require('mongoose');

/**
 * Campus Guard — Building / place-of-interest model.
 *
 * Buildings, hostels, departments, libraries, labs, gates and sports
 * complexes on the IIT Kharagpur campus. Used to power search
 * ("find Nehru Hall"), the location picker, and future campus overlays.
 * Stored as GeoJSON points so they share the same 2dsphere machinery as
 * CampusPost.
 */

const BUILDING_KINDS = [
  'hostel',
  'department',
  'academic',
  'library',
  'lab',
  'gate',
  'sports',
  'medical',
  'dining',
  'admin',
  'landmark',
  'other',
];

const buildingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    shortName: { type: String, trim: true },
    kind: { type: String, enum: BUILDING_KINDS, default: 'other', index: true },
    description: { type: String, trim: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
  },
  { timestamps: true }
);

buildingSchema.index({ location: '2dsphere' });
buildingSchema.index({ name: 'text', shortName: 'text', description: 'text' });

buildingSchema.virtual('lat').get(function () {
  return this.location?.coordinates?.[1];
});
buildingSchema.virtual('lng').get(function () {
  return this.location?.coordinates?.[0];
});
buildingSchema.set('toJSON', { virtuals: true });
buildingSchema.set('toObject', { virtuals: true });

const Building = mongoose.model('Building', buildingSchema);

module.exports = Building;
module.exports.BUILDING_KINDS = BUILDING_KINDS;
