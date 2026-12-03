'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { Recorder } = require('../kit/runtime/record');
const clusterPicture = require('../kit/runtime/cluster_picture');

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
assert.strictEqual(clusterApp.title, 'X5 Driver Display', 'cluster app has its own driver-display name');
assert.strictEqual(clusterApp.version, '1.8.3', 'cluster app version');
assert.deepStrictEqual(clusterApp.screens[0].buttons, [], 'cluster page keeps its visible controls to the two custom tabs');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'hudLayout').default, 'x5_apex', 'cluster app starts with M Digital');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'byMode').default, false, 'cluster app does not switch themes by drive mode by default');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'units').default, 'metric', 'cluster app defaults to km/h and metric units');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'inHybrid').default, 'x5_vantage', 'hybrid mode defaults to the sport hybrid layout');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'inElectric').default, 'x5_halo', 'electric mode defaults to the engine-free hybrid ring layout');
assert(!clusterApp.settings.some((setting) => setting.key === 'keepStrip'), 'cluster app does not offer a false factory-graphics coverage switch');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'autoStart').default, false, 'cluster overlay is not started automatically');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'demo').default, 'off', 'cluster app does not invent vehicle readings by default');
['hudLayout', 'byMode', 'inComfort', 'inSport', 'inEco', 'inHybrid', 'inElectric', 'autoStart', 'demo'].forEach((key) => {
    assert.strictEqual(clusterApp.settings.find((setting) => setting.key === key).reset, 2, 'migrates saved settings for ' + key);
});
const designOptions = clusterApp.settings.find((setting) => setting.key === 'hudLayout').options.filter((choice) => choice[0] !== 'off');
assert.deepStrictEqual(designOptions.map((choice) => choice[0]), ['x5_apex', 'x5_halo', 'x5_classic', 'x5_vantage'], 'cluster app offers four current designs');
designOptions.forEach(([id]) => {
    const picker = new Recorder(1000, 375);
    clusterPicture.draw(picker, id, 0, 0, 1000, 375);
    assert(picker.n > 0, 'cluster picker has a vector preview: ' + id);
    assert.strictEqual(picker.images.size, 0, 'cluster picker does not depend on unsupported bitmap layers: ' + id);
    const layout = readJson('apps/x5_cluster_themes/hud/layouts/' + id + '.json');
    const end = id === 'x5_halo' ? 720 : id === 'x5_classic' ? 590 : 646;
    const cover = id === 'x5_halo' ? 720 : 646;
    assert.strictEqual(layout.bottomStrip.visibleHeight, end, 'layout uses its comparison boundary: ' + id);
    assert.strictEqual(layout.bottomStrip.coveredHeight, cover, 'background coverage matches the strip strategy: ' + id);
    assert.strictEqual(layout.bottomStrip.overlayVisibleHeight, end, 'shader visuals use their comparison boundary: ' + id);
    assert.strictEqual(layout.bottomStrip.overlayCoveredHeight, cover, 'shader coverage matches the strip strategy: ' + id);
    assert(layout.widgets.every((widget) => widget.type === 'fill' || widget.type === 'sdash' || widget.y + widget.h <= end), 'layout widgets stay within their visible area: ' + id);
    layout.widgets.filter((widget) => widget.font).forEach((widget) => {
        assert(fs.existsSync(path.join(root, 'apps/x5_cluster_themes/hud/fonts', widget.font + '.json')), 'font exists: ' + widget.font);
    });
    layout.widgets.filter((widget) => widget.type === 'atext').forEach((widget) => {
        const font = readJson('apps/x5_cluster_themes/hud/fonts/' + widget.font + '.json');
        const cellWidth = Math.ceil(Math.max(...Object.values(font.glyphs).map((glyph) => glyph.advance))) + 2;
        assert(widget.cells >= 1 && widget.cells <= 32, 'atlas text cell count is valid: ' + id + '/' + widget.id);
        assert.strictEqual(widget.w, cellWidth * widget.cells, 'atlas text width matches glyph cells: ' + id + '/' + widget.id);
        assert.strictEqual(widget.h, font.cellHeight, 'atlas text height matches glyph atlas: ' + id + '/' + widget.id);
    });
    const preview = readJson('apps/x5_cluster_themes/hud/previews/' + id + '.json');
    ['big', 'small'].forEach((size) => {
        assert.strictEqual(zlib.inflateSync(Buffer.from(preview[size].z, 'base64')).length,
            preview[size].w * preview[size].h * 4, 'preview pixels are valid: ' + id + '/' + size);
    });
});
['x5_halo', 'x5_apex', 'x5_classic', 'x5_vantage'].forEach((id) => {
    const layout = readJson('apps/x5_cluster_themes/hud/layouts/' + id + '.json');
    assert(layout.widgets.some((widget) => widget.type === 'text' && widget.text === '{{speed}}'), id + ' has a live speed readout');
});
const digital = readJson('apps/x5_cluster_themes/hud/layouts/x5_apex.json');
const digitalDash = digital.widgets.find((widget) => widget.type === 'sdash');
assert(digitalDash, 'M Digital draws the dashboard scales in one shader layer');
assert.deepStrictEqual(digitalDash.ticks, [26, 20], 'M Digital uses 46 scale intervals');
assert(digital.widgets.some((widget) => widget.type === 'text' && widget.text === '{{speed}}'), 'M Digital has a live speed readout');
const halo = readJson('apps/x5_cluster_themes/hud/layouts/x5_halo.json');
assert(halo.widgets.some((widget) => widget.type === 'arc' && widget.signal === 'rpm'), 'M Track has a live RPM arc');
assert(halo.widgets.some((widget) => widget.type === 'arc' && widget.signal === 'hvSoc'), 'M Track has a hybrid battery arc');
const classic = readJson('apps/x5_cluster_themes/hud/layouts/x5_classic.json');
assert(classic.widgets.some((widget) => widget.type === 'arc' && widget.signal === 'rpm'), 'E46 Classic has a live RPM dial');
const hybrid = readJson('apps/x5_cluster_themes/hud/layouts/x5_vantage.json');
assert(hybrid.widgets.some((widget) => widget.holeWhen === 'mapUp'), 'Hybrid Map has a centred Waze window');
assert(hybrid.widgets.some((widget) => widget.type === 'arc' && widget.signal === 'hvSoc'), 'Hybrid Map has a battery gauge');
const themes = require('../shared/hud_themes').THEMES;
assert(themes.x5_apex.arcTrack[0] >= 80 && themes.x5_apex.arcTrack[3] === 255, 'X5 gauge tracks stay visible while the car is stationary');
clusterApp.shared.forEach((name) => assert(fs.existsSync(path.join(root, 'shared', name)), 'cluster shared module exists: ' + name));
assert(fs.existsSync(path.join(root, 'apps/x5_cluster_themes/NOTICE')), 'cluster app keeps upstream third-party notices');
assert(fs.existsSync(path.join(root, 'apps/x5_cluster_themes/LICENSE')), 'cluster app keeps the upstream MIT license');

console.log('MGU Store catalog checks passed.');
