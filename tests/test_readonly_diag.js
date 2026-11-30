'use strict';

const assert = require('assert');
const { ReadOnlyDiag, check } = require('../kit/runtime/readonly-diag');
const { ALL } = require('../kit/runtime/diag');

async function main() {
    assert.doesNotThrow(() => check(7, 0x22, [0xDD, 0xBC], false));
    assert.doesNotThrow(() => check(ALL, 0x22, [0xF1, 0x50], true));
    assert.throws(() => check(7, 0x2E, [0xDD, 0xBC, 0x00, 0x01], false), /not allowed/);
    assert.throws(() => check(ALL, 0x22, [0xDD, 0xBC], true), /only 22 F1 50/);
    assert.throws(() => check(ALL, 0x22, [0xF1, 0x50], false), /0xDF only as a functional request/);
    assert.throws(() => check(7, 0x22, [0xDD], false), /takes 1 to 8 identifiers/);

    const calls = [];
    const proxy = {};
    const signals = {
        proxy: async () => proxy,
        on: async () => {},
        onAvailable: async (_proxy, callback) => callback(true),
        call: async (_proxy, method, payload) => {
            calls.push({ method: method, payload: payload });
            return 'NO_ERROR';
        }
    };
    const log = { info: function () {}, warn: function () {}, error: function () {} };
    const link = new ReadOnlyDiag(signals, log);
    await link.init();

    await assert.rejects(link.physical(7, 0x2E, [0xDD, 0xBC, 0x00, 0x01]), /not allowed/);
    assert.strictEqual(calls.length, 0, 'a write must be rejected before transport');
    assert.strictEqual(link.stats.blocked, 1);

    const reply = await link.read(7, 0xDDBC, 5);
    assert.strictEqual(reply, null, 'a valid read without a response remains unavailable');
    assert.strictEqual(calls.length, 1);
    assert.strictEqual(calls[0].method, 'sendTasuRequest');
    assert.strictEqual(calls[0].payload.targetAddress, 7);
    assert.strictEqual(calls[0].payload.serviceID, 0x22);
    assert.deepStrictEqual(Array.from(calls[0].payload.udsData), [0xDD, 0xBC]);
    assert.strictEqual(link.stats.sent, 1);

    console.log('Read-only diagnostic checks passed.');
}

main().catch(function (error) {
    console.error(error);
    process.exitCode = 1;
});
