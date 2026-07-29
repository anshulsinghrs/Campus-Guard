const express = require('express');
const router = express.Router();

/**
 * Public deployment config. Lets the frontend discover server-side settings
 * (campus name/center) without a rebuild.
 */
router.get('/', (_req, res) => {
  res.json({
    app: 'Campus Guard',
    version: '1.0.0',
    campus: process.env.CAMPUS_NAME || 'IIT Kharagpur',
    center: {
      lat: parseFloat(process.env.CAMPUS_LAT || '22.3190'),
      lng: parseFloat(process.env.CAMPUS_LNG || '87.3091'),
      zoom: parseInt(process.env.CAMPUS_ZOOM || '15', 10),
    },
  });
});

module.exports = router;
