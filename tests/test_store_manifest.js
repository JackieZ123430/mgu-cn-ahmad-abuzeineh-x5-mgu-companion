'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const catalog = readJson('mgu-repo.json');
const app = readJson('apps/x5_drive/app.json');
const clusterApp = readJson('apps/x5_cluster_themes/app.json');

assert.strictEqual(catalog.schema, 1, 'MGU Store catalog schema');
assert.strictEqual(catalog.apps.path, 'apps/*', 'catalog app path');
assert.strictEqual(catalog.apps.manifest, 'app.json', 'catalog app manifest');
assert(catalog.apps.mguHmi.includes('ID7'), 'catalog must include iDrive 7');
assert.strictEqual(catalog.apps.build.python, 'kit/tools/build.py', 'catalog build script');
assert(fs.existsSync(path.join(root, catalog.apps.build.python)), 'catalog build script exists');
assert(catalog.apps.build.args.includes('{id}'), 'catalog passes the app id to the builder');
assert(catalog.apps.build.output.includes('{id}') && catalog.apps.build.output.includes('{version}'), 'catalog output includes app id and version');
assert(catalog.apps.build.output.endsWith('.tgz'), 'catalog output uses the MGU Store package format');
assert.strictEqual(catalog.apps.build.sdk, 'oap-sdk', 'catalog uses the local SDK donor');
catalog.apps.build.shared.forEach((name) => assert(fs.existsSync(path.join(root, name)), 'shared build path exists: ' + name));
assert.strictEqual(app.id, 'x5_drive', 'app id');
assert.strictEqual(app.mguHmi[0], 'ID7', 'app supports ID7');
assert(app.version, 'app version is set');
assert(!app.requires || Object.keys(app.requires).length === 0, 'the app should not force-install optional system components');
assert(app.config.battery.soc.some((entry) => entry.did === 'DDBC'), 'hybrid battery candidate is present');
const source = fs.readFileSync(path.join(root, 'apps/x5_drive/main.js'), 'utf8');
assert(source.includes("require('./kit/readonly-diag')"), 'app uses the read-only diagnostic wrapper');
assert(!source.includes("require('./kit/diag')"), 'app does not import unrestricted diagnostics');

assert.strictEqual(clusterApp.id, 'x5_cluster_themes', 'cluster app id');
assert.strictEqual(clusterApp.mguHmi[0], 'ID7', 'cluster app supports ID7');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'hudLayout').default, 'minimal', 'cluster app starts with the low-clutter Minimal theme');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'byMode').default, false, 'cluster app does not switch themes by drive mode by default');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'units').default, 'metric', 'cluster app defaults to km/h and metric units');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'keepStrip').default, true, 'cluster app keeps BMW bottom strip clear by default');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'hudLayout').options.filter((choice) => !['off', 'grid', 'mapcal'].includes(choice[0])).length, 13, 'cluster app offers thirteen usable themes');
clusterApp.shared.forEach((name) => assert(fs.existsSync(path.join(root, 'shared', name)), 'cluster shared module exists: ' + name));
assert(fs.existsSync(path.join(root, 'apps/x5_cluster_themes/NOTICE')), 'cluster app keeps upstream third-party notices');
assert(fs.existsSync(path.join(root, 'apps/x5_cluster_themes/LICENSE')), 'cluster app keeps the upstream MIT license');

console.log('MGU Store catalog checks passed.');
