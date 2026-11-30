'use strict';

const assert = require('assert');
const manifest = require('../apps/x5_drive/app.json');

const setting = manifest.settings.find((item) => item.key === 'speedStyle');
assert(setting, 'the speed display setting exists');
const styles = setting.options.map((option) => option[0]);
const source = require('fs').readFileSync(require.resolve('../apps/x5_drive/main.js'), 'utf8');
assert(styles.length >= 10, 'at least ten speed display choices are available');
assert.strictEqual(new Set(styles).size, styles.length, 'speed display identifiers are unique');
styles.forEach((style) => assert(source.includes("style === '" + style + "'"), style + ' has a matching renderer'));
assert.strictEqual(setting.default, 'horizon', 'the clean horizontal dashboard is the default');

console.log('Speed display choices check passed (' + styles.length + ' styles).');
