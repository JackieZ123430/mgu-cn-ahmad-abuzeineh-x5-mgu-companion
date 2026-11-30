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
    for (let i = 1; i <= 10; i++) journey.sample(36, now + i * 1000, false);

    let view = journey.snapshot(now + 10000);
    assert(view.current, 'a moving vehicle starts a trip');
    assert(Math.abs(view.current.distanceKm - 0.1) < 0.00001, 'distance integrates km/h over elapsed time');
    assert(Math.abs(view.current.movingSec - 10) < 0.001, 'moving time integrates valid samples');
    assert.strictEqual(view.current.socStart, 80, 'the trip keeps its starting battery state');

    const noise = new Journey(null, log, clock);
    noise.sample(4, now, false);
    noise.sample(0, now + 1000, false);
    assert.strictEqual(noise.snapshot(now + 1000).current, null, 'one brief low-speed spike does not start a trip');
    noise.sample(4, now + 2000, false);
    noise.sample(5, now + 3000, false);
    view = noise.snapshot(now + 3000);
    assert(view.current, 'two consecutive moving samples confirm a trip');
    assert.strictEqual(view.current.maxSpeedKmh, 5, 'top speed is set after movement is confirmed');
    assert(view.current.distanceKm > 0 && view.current.movingSec > 0, 'confirmed trips have real movement');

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

    const legacy = path.join(root, 'legacy');
    fs.mkdirSync(legacy);
    fs.writeFileSync(path.join(legacy, 'journey.json'), JSON.stringify({
        schema: 1,
        current: { startedAt: now, lastMoveAt: now, distanceKm: 0, movingSec: 0, maxSpeedKmh: 4 },
        recent: [], soc: null, socAt: 0
    }));
    assert.strictEqual(new Journey(legacy, log, clock).snapshot(now).current, null,
        'unconfirmed zero-distance trips from earlier versions are discarded');

    const invalid = new Journey(null, log, clock);
    invalid.sample(401, now, false);
    assert.strictEqual(invalid.snapshot(now).current, null, 'impossible speeds are ignored');

    process.stdout.write('Trip tracker checks passed.\n');
} finally {
    fs.rmSync(root, { recursive: true, force: true });
}
