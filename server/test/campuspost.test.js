const { test } = require('node:test');
const assert = require('node:assert');
const { deriveLayer, LAYERS, POST_TYPES } = require('../models/CampusPost');

test('deriveLayer maps report categories to the safety layer', () => {
  assert.strictEqual(deriveLayer({ type: 'incident', category: 'theft' }), 'safety');
  assert.strictEqual(deriveLayer({ type: 'incident', category: 'fire' }), 'safety');
});

test('deriveLayer maps infrastructure categories to the infrastructure layer', () => {
  assert.strictEqual(
    deriveLayer({ type: 'incident', category: 'broken_streetlight' }),
    'infrastructure'
  );
  assert.strictEqual(
    deriveLayer({ type: 'incident', category: 'waterlogging' }),
    'infrastructure'
  );
});

test('deriveLayer routes events, notices and lost & found to their own layers', () => {
  assert.strictEqual(deriveLayer({ type: 'event' }), 'events');
  assert.strictEqual(deriveLayer({ type: 'notice' }), 'notices');
  assert.strictEqual(deriveLayer({ type: 'lost_found' }), 'lost_found');
});

test('deriveLayer routes construction/maintenance to the construction layer', () => {
  assert.strictEqual(deriveLayer({ type: 'maintenance' }), 'construction');
  assert.strictEqual(
    deriveLayer({ type: 'incident', category: 'construction' }),
    'construction'
  );
});

test('every derived layer is a known layer key', () => {
  for (const type of POST_TYPES) {
    const layer = deriveLayer({ type, category: 'miscellaneous' });
    assert.ok(LAYERS.includes(layer), `${layer} should be a known layer`);
  }
});
