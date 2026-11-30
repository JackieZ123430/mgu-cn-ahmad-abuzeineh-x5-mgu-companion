'use strict';

const assert = require('assert');
const { formatDistance, formatDuration } = require('../apps/x5_drive/format');

assert.deepStrictEqual(formatDistance(0.0011, false), { value: '1', unit: 'm' });
assert.deepStrictEqual(formatDistance(0, false), { value: '0.00', unit: 'km' });
assert.deepStrictEqual(formatDistance(0.2, false), { value: '0.20', unit: 'km' });
assert.strictEqual(formatDistance(0.001, true).unit, 'ft');
assert.strictEqual(formatDuration(4), '4 s');
assert.strictEqual(formatDuration(59), '59 s');
assert.strictEqual(formatDuration(60), '1 min');
assert.strictEqual(formatDuration(3660), '1h 01m');

console.log('Short distance and duration format checks passed.');
