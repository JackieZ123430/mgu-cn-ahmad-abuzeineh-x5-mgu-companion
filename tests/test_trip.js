'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Journey = require('../apps/x5_drive/trip').Journey;

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'x5-drive-trip-'));
let now = 1700000000000;
const clock = function () { return now; };
const log = { warn: function (message) { throw new Error(message); } };

try {
    const journey = new Journey(root, log, clock);
    journey.setSoc(80, now - 1000);
    journey.sample(36, now, false);
    assert.strictEqual(journey.snapshot(now).current.maxSpeedKmh, 36, 'one confirmed speed sample starts a trip');
    for (let i = 1; i <= 10; i++) journey.sample(36, now + i * 1000, false);

    let view = journey.snapshot(now + 10000);
    assert(view.current, 'a moving vehicle starts a trip');
    assert(Math.abs(view.current.distanceKm - 0.1) < 0.00001, 'distance integrates km/h over elapsed time');
    assert(Math.abs(view.current.movingSec - 10) < 0.001, 'moving time integrates valid samples');
    assert.strictEqual(view.current.socStart, 80, 'the trip keeps its starting battery state');

    const short = new Journey(null, log, clock);
    short.sample(4, now, false);
    assert.strictEqual(short.snapshot(now).current.maxSpeedKmh, 4, 'a deliberate 4 km/h test is retained');
    short.sample(4, now + 1000, false);
    view = short.snapshot(now + 1000);
    assert(view.current.distanceKm > 0 && view.current.movingSec === 1, 'short low-speed movement is measured');

    journey.setSoc(75, now + 11000);
    view = journey.snapshot(now + 11000);
    assert.strictEqual(view.current.socEnd, 75, 'the trip keeps the latest battery state');

    journey.sample(180, now + 20000, false);
    view = journey.snapshot(now + 20000);
    assert(Math.abs(view.current.distanceKm - 0.1) < 0.00001, 'long signal gaps do not create phantom distance');

    journey.sample(120, now + 21000, true);
    assert.strictEqual(journey.snapshot(now + 21000).current.maxSpeedKmh, 180, 'demo samples never enter trip data');

    now += 10 * 60 * 1000 + 22000;
    journey.tick(now);
    view = journey.snapshot(now);
    assert.strictEqual(view.current, null, 'a trip ends after ten minutes parked');
    assert.strictEqual(view.recent.length, 1, 'the completed trip enters history');

    const restored = new Journey(root, log, clock).snapshot(now);
    assert.strictEqual(restored.recent.length, 1, 'trip history survives an app restart');
    assert(Math.abs(restored.recent[0].distanceKm - 0.1) < 0.00001, 'the saved distance remains intact');

    const invalid = new Journey(null, log, clock);
    invalid.sample(401, now, false);
    assert.strictEqual(invalid.snapshot(now).current, null, 'impossible speeds are ignored');

    process.stdout.write('Trip tracker checks passed.\n');
} finally {
    fs.rmSync(root, { recursive: true, force: true });
}
