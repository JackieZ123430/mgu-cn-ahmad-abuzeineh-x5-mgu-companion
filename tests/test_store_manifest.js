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
const arcTracks = require('../kit/runtime/arc_tracks');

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
assert.strictEqual(clusterApp.version, '1.3.7', 'cluster app version');
assert.deepStrictEqual(clusterApp.screens[0].buttons, [], 'cluster page keeps its visible controls to the two custom tabs');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'hudLayout').default, 'x5_vantage', 'cluster app starts with its dual-arc hybrid design');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'byMode').default, false, 'cluster app does not switch themes by drive mode by default');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'units').default, 'metric', 'cluster app defaults to km/h and metric units');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'inHybrid').default, 'x5_vantage', 'hybrid mode defaults to the sport hybrid layout');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'inElectric').default, 'x5_halo', 'electric mode defaults to the engine-free hybrid ring layout');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'keepStrip').default, true, 'cluster app keeps BMW bottom strip clear by default');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'autoStart').default, false, 'cluster overlay is not started automatically');
assert.strictEqual(clusterApp.settings.find((setting) => setting.key === 'demo').default, 'off', 'cluster app does not invent vehicle readings by default');
['hudLayout', 'byMode', 'inComfort', 'inSport', 'inEco', 'inHybrid', 'inElectric', 'autoStart', 'demo'].forEach((key) => {
    assert.strictEqual(clusterApp.settings.find((setting) => setting.key === key).reset, 1, 'migrates saved settings for ' + key);
});
const designOptions = clusterApp.settings.find((setting) => setting.key === 'hudLayout').options.filter((choice) => choice[0] !== 'off');
assert.strictEqual(designOptions.length, 14, 'cluster app offers fourteen original designs');
designOptions.forEach(([id]) => {
    const picker = new Recorder(1000, 375);
    clusterPicture.draw(picker, id, 0, 0, 1000, 375);
    assert(picker.n > 0, 'cluster picker has a vector preview: ' + id);
    assert.strictEqual(picker.images.size, 0, 'cluster picker does not depend on unsupported bitmap layers: ' + id);
    const layout = readJson('apps/x5_cluster_themes/hud/layouts/' + id + '.json');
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
['x5_halo', 'x5_apex', 'x5_roadline'].forEach((id) => {
    const layout = readJson('apps/x5_cluster_themes/hud/layouts/' + id + '.json');
    assert(layout.widgets.some((widget) => widget.type === 'text' && widget.text === '{{speed}}'), id + ' has a live speed readout');
});
const halo = readJson('apps/x5_cluster_themes/hud/layouts/x5_halo.json');
assert(halo.widgets.some((widget) => widget.type === 'arc' && widget.signal === 'speed'), 'Halo Hybrid has a live speed arc');
assert(halo.widgets.some((widget) => widget.type === 'arc' && widget.signal === 'hvSoc'), 'Halo Hybrid has an optional hybrid battery arc');
const vantage = readJson('apps/x5_cluster_themes/hud/layouts/x5_vantage.json');
assert(vantage.widgets.some((widget) => widget.type === 'arc' && widget.signal === 'rpm'), 'Vantage Hybrid has a live engine RPM arc');
assert(vantage.widgets.some((widget) => widget.type === 'arc' && widget.signal === 'speed'), 'Vantage Hybrid has a live speed arc');
const vantageTracks = vantage.widgets.find((widget) => widget.type === 'arcTrack');
assert(vantageTracks, 'Vantage Hybrid has a static gauge-track fallback');
assert.strictEqual(vantageTracks.conn, 1, 'Vantage gauge tracks stay within the renderer layer budget');
assert.strictEqual(vantageTracks.arcs.length, 2, 'Vantage shows separate RPM and speed tracks');
vantage.widgets.filter((widget) => widget.type === 'arc').forEach((widget) => {
    assert.deepStrictEqual(widget.trackColor, [0, 0, 0, 0], widget.id + ' leaves the static segmented track visible');
});
const trackPixels = arcTracks.paint(vantageTracks, [139, 158, 179, 255]);
assert(trackPixels.some((value, index) => index % 4 === 3 && value > 0), 'static gauge tracks paint visible pixels');
assert.strictEqual(trackPixels[(220 * vantageTracks.w + 480) * 4 + 3], 0, 'the centre stays clear between the tracks');
const pixelAt = (x, y) => Array.from(trackPixels.subarray((y * vantageTracks.w + x) * 4, (y * vantageTracks.w + x) * 4 + 4));
const rpmTrackPixel = pixelAt(9, 220), speedTrackPixel = pixelAt(951, 220);
assert(rpmTrackPixel[3] > 0, 'the RPM track follows the left semicircle, aligned to the live shader');
assert(speedTrackPixel[3] > 0, 'the speed track follows the right semicircle, aligned to the live shader');
assert(rpmTrackPixel[0] > rpmTrackPixel[2], 'the RPM track retains its warm color');
assert(speedTrackPixel[2] > speedTrackPixel[0], 'the speed track retains its cool color');
assert.deepStrictEqual(vantageTracks.arcs.map((item) => item.start), [180, 0], 'track arcs keep the shader clock angles without rotation');
assert.deepStrictEqual(vantageTracks.arcs.map((item) => item.r), [211, 211], 'static track radii match the shader centerline');
assert(vantage.widgets.some((widget) => widget.type === 'atext' && widget.text === '{{speed}}'), 'Vantage Hybrid uses atlas text for its live speed readout');
['vantage_arc_tracks', 'vantage_battery_value', 'vantage_range_value'].forEach((id) => {
    assert.strictEqual(vantage.widgets.find((widget) => widget.id === id).conn, 1, id + ' stays within the cluster renderer layer budget');
});
const roadline = readJson('apps/x5_cluster_themes/hud/layouts/x5_roadline.json');
assert(roadline.widgets.filter((widget) => widget.type === 'text').every((widget) => widget.conn === 1), 'Roadline text sheets use the second renderer connection');
const themes = require('../shared/hud_themes').THEMES;
assert(themes.x5_apex.arcTrack[0] >= 80 && themes.x5_apex.arcTrack[3] === 255, 'X5 gauge tracks stay visible while the car is stationary');
clusterApp.shared.forEach((name) => assert(fs.existsSync(path.join(root, 'shared', name)), 'cluster shared module exists: ' + name));
assert(fs.existsSync(path.join(root, 'apps/x5_cluster_themes/NOTICE')), 'cluster app keeps upstream third-party notices');
assert(fs.existsSync(path.join(root, 'apps/x5_cluster_themes/LICENSE')), 'cluster app keeps the upstream MIT license');

console.log('MGU Store catalog checks passed.');
