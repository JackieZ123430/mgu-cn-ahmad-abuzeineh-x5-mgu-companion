'use strict';

const assert = require('assert');
const { batteryView } = require('../apps/x5_drive/battery-view');

assert.deepStrictEqual(batteryView({ soc: null, socAgeSec: null }), {
    soc: null, ageSec: null, status: 'Waiting for battery data'
});
assert.deepStrictEqual(batteryView({ soc: 74.6, socAgeSec: 119 }), {
    soc: 74.6, ageSec: 119, status: 'Battery data live'
});
assert.deepStrictEqual(batteryView({ soc: 74.6, socAgeSec: 120 }), {
    soc: null, ageSec: 120, status: 'Battery data is stale'
});
assert.deepStrictEqual(batteryView({ soc: 101, socAgeSec: 5 }), {
    soc: null, ageSec: 5, status: 'Battery data unavailable'
});

console.log('Battery freshness checks passed.');
