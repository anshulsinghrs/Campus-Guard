const { test } = require('node:test');
const assert = require('node:assert');
const {
  resolveVenue,
  titleFromCaption,
  categoryFromCaption,
  normalizeInstagramItem,
  ACCOUNT,
} = require('../services/instagram');

test('resolveVenue maps caption keywords to proper campus coordinates', () => {
  const netaji = resolveVenue('Kshitij kicks off at Netaji Auditorium tonight!');
  assert.strictEqual(netaji.locationName, 'Netaji Auditorium');
  assert.ok(Math.abs(netaji.lat - 22.3197) < 1e-6);
  assert.ok(Math.abs(netaji.lng - 87.3101) < 1e-6);

  const tata = resolveVenue('Football finals at the Tata Sports Complex, 5 PM');
  assert.strictEqual(tata.locationName, 'Tata Sports Complex');
});

test('resolveVenue falls back to TSG HQ when no venue is mentioned', () => {
  const v = resolveVenue('Wishing everyone a happy new year from the TSG family!');
  assert.strictEqual(v.locationName, "Technology Students' Gymkhana");
  assert.strictEqual(v.lat, 22.316);
  assert.strictEqual(v.lng, 87.306);
});

test('titleFromCaption strips hashtags and truncates', () => {
  assert.strictEqual(titleFromCaption('Spring Fest is back! #SpringFest #TSG'), 'Spring Fest is back!');
  const long = 'a'.repeat(120);
  assert.ok(titleFromCaption(long).length <= 80);
  assert.strictEqual(titleFromCaption(''), 'TSG update');
});

test('categoryFromCaption classifies common TSG activity', () => {
  assert.strictEqual(categoryFromCaption('Kshitij techno-management fest'), 'fest');
  assert.strictEqual(categoryFromCaption('Inter-hall football match'), 'sports');
  assert.strictEqual(categoryFromCaption('24-hour hackathon this weekend'), 'technical');
  assert.strictEqual(categoryFromCaption('TSG election results announced'), 'announcement');
});

test('normalizeInstagramItem produces a map-ready Campus Guard post', () => {
  const item = normalizeInstagramItem(
    {
      id: 'abc123',
      caption: 'Cultural Night at Kalidas Auditorium 🎭 #CultanTSG',
      media_type: 'IMAGE',
      media_url: 'https://example.com/pic.jpg',
      permalink: 'https://instagram.com/p/abc123',
      timestamp: '2026-01-01T10:00:00Z',
    },
    0
  );

  assert.strictEqual(item._id, 'ig-abc123');
  assert.strictEqual(item._source, 'instagram');
  assert.strictEqual(item.type, 'social');
  assert.strictEqual(item.layer, 'instagram');
  assert.strictEqual(item.category, 'cultural');
  assert.strictEqual(item.locationName, 'Kalidas Auditorium');
  assert.strictEqual(item.imageUrl, 'https://example.com/pic.jpg');
  assert.strictEqual(item.permalink, 'https://instagram.com/p/abc123');
  assert.strictEqual(item.handle, ACCOUNT.handle);
  // GeoJSON is [lng, lat] and must mirror the lat/lng convenience fields.
  assert.deepStrictEqual(item.location.coordinates, [item.lng, item.lat]);
});

test('normalizeInstagramItem uses the video thumbnail for the image', () => {
  const item = normalizeInstagramItem(
    {
      id: 'vid1',
      caption: 'Highlights from the GC at Jnan Ghosh Stadium',
      media_type: 'VIDEO',
      media_url: 'https://example.com/video.mp4',
      thumbnail_url: 'https://example.com/thumb.jpg',
    },
    1
  );
  assert.strictEqual(item.mediaType, 'VIDEO');
  assert.strictEqual(item.imageUrl, 'https://example.com/thumb.jpg');
  assert.strictEqual(item.locationName, 'Jnan Ghosh Stadium');
});
