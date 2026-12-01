'use strict';

// Source of truth for the X5 driver's new cluster designs. Run with:
//   node apps/x5_cluster_themes/design/generate.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { Canvas } = require('../../../kit/runtime/canvas');

const ROOT = path.resolve(__dirname, '..');
const APP_FILE = path.join(ROOT, 'app.json');
const LAYOUT_DIR = path.join(ROOT, 'hud', 'layouts');
const PREVIEW_DIR = path.join(ROOT, 'hud', 'previews');
const designs = [
    { id: 'x5_apex', name: 'M Sport', tag: 'Sport · circular', color: '#ff4e72', kind: 'sport' },
    { id: 'x5_halo', name: 'Neo Twin', tag: 'Modern · twin dials', color: '#40dcff', kind: 'twin' },
    { id: 'x5_vantage', name: 'Hybrid Map', tag: 'Hybrid · centred map', color: '#a4fa65', kind: 'map' },
];

const text = (id, x, y, w, h, value, font, color, align, toggle) => {
    const out = { id, type: 'text', z: 5, x, y, w, h, text: value, font, color: color || 'fg', align: align || 'center' };
    if (toggle) out.toggle = toggle;
    return out;
};
const arc = (id, x, y, size, signal, max, color, width, toggle) => {
    const out = { id, type: 'arc', class: 'content', z: 2, x, y, w: size, h: size, signal, min: 0, max, color,
        start: 225, sweep: 270, width: width || 9, trackColor: 'arcTrack' };
    if (toggle) out.toggle = toggle;
    return out;
};

function base(name, theme, widgets, mapHole) {
    const background = { id: 'background', type: 'fill', class: 'content', z: 0, x: 0, y: 0, w: 1920, h: 720, color: 'bg' };
    if (mapHole) {
        background.holeWhen = 'mapUp';
        background.hole = mapHole;
        background.holeInset = 8;
        background.holeRadius = 28;
    }
    return {
        schemaVersion: 2,
        name,
        theme,
        packWaste: 12,
        _about: 'Redesigned X5 read-only dashboard. High contrast, separated gauges, optional readings, and a centred Waze map window.',
        bottomStrip: { background: 'background', setting: 'keepStrip', visibleHeight: 660, coveredHeight: 720, clear: [587, 663, 39, 37] },
        widgets: [background].concat(widgets),
    };
}

function batteryDial(x, y, size, prefix) {
    const cx = x + size / 2;
    return [
        arc(prefix + '_ring', x, y, size, 'hvSoc', 100, 'accent', 9, 'showBattery'),
        text(prefix + '_label', x, y + size * 0.39, size, 28, 'BATTERY', 'r_label', 'dim', 'center', 'showBattery'),
        text(prefix + '_value', x, y + size * 0.49, size, 48, '{{hvSoc}}%', 'c_val', 'fg', 'center', 'showBattery'),
    ];
}

function rangeDial(x, y, size, prefix) {
    return [
        arc(prefix + '_ring', x, y, size, 'range', 600, 'accent', 8),
        text(prefix + '_label', x, y + size * 0.39, size, 28, 'RANGE', 'r_label', 'dim'),
        text(prefix + '_value', x, y + size * 0.49, size, 48, '{{range}}', 'c_val', 'fg'),
        text(prefix + '_unit', x, y + size * 0.68, size, 24, '{{u:distLc}}', 'r_label', 'dim'),
    ];
}

function infoWidgets() {
    return [
        // The instrument hood drops over the far-right edge. Keep the clock below that contour.
        text('clock', 1510, 145, 270, 38, '{{time}} {{ampm}}', 'c_val', 'fg', 'right', 'showClock'),
        text('coolant', 600, 580, 330, 34, 'ENGINE  {{coolant}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'),
        text('oil', 990, 580, 330, 34, 'OIL  {{oil}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'),
    ];
}

function widgetsFor(d) {
    const w = [];
    if (d.kind === 'sport') {
        w.push(arc('speed_ring', 700, 72, 520, 'speed', 260, 'accent', 14, '!mapUp'));
        w.push(...batteryDial(350, 220, 230, 'sport_battery'));
        w.push(...rangeDial(1340, 220, 230, 'sport_range'));
        w.push(text('speed', 790, 230, 340, 126, '{{speed}}', 'n_speed', 'fg', 'center', '!mapUp'));
        w.push(text('speed_unit', 815, 354, 290, 30, '{{u:speedLc}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('gear', 840, 386, 240, 84, '{{gearnum}}', 'n_gear', 'accent', 'center', '!mapUp'));
        w.push(text('mode', 760, 482, 400, 30, '{{mode}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(...infoWidgets());
    } else if (d.kind === 'twin') {
        w.push(arc('speed_ring', 350, 160, 350, 'speed', 260, 'accent', 12, '!mapUp'));
        w.push(arc('rpm_ring', 1220, 160, 350, 'rpm', 7000, 'hot', 12, '!mapUp'));
        w.push(...batteryDial(150, 275, 170, 'twin_battery'));
        w.push(...rangeDial(1600, 275, 170, 'twin_range'));
        w.push(text('speed_label', 375, 270, 300, 28, 'SPEED', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('speed', 375, 302, 300, 84, '{{speed}}', 'n_speed', 'fg', 'center', '!mapUp'));
        w.push(text('speed_unit', 390, 382, 270, 26, '{{u:speedLc}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('rpm_label', 1245, 270, 300, 28, 'ENGINE RPM', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('rpm', 1245, 302, 300, 84, '{{rpm}}', 'c_val', 'fg', 'center', '!mapUp'));
        w.push(text('rpm_unit', 1260, 382, 270, 26, 'RPM', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('gear', 850, 290, 220, 98, '{{gearnum}}', 'n_gear', 'accent', 'center', '!mapUp'));
        w.push(text('mode', 790, 410, 340, 30, '{{mode}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(...infoWidgets());
    } else {
        // The map has its own reserved centre opening; side dials and speed below it never obscure the route.
        w.push(...batteryDial(270, 215, 220, 'map_battery'));
        w.push(...rangeDial(1430, 215, 220, 'map_range'));
        w.push(text('speed', 770, 475, 380, 112, '{{speed}}', 'n_speed', 'fg'));
        w.push(text('speed_unit', 810, 575, 300, 28, '{{u:speedLc}}', 'r_label', 'dim'));
        w.push(text('gear', 820, 608, 130, 48, '{{gearnum}}', 'n_gear', 'accent'));
        w.push(text('mode', 970, 625, 260, 26, '{{mode}}', 'r_label', 'dim'));
        w.push(text('clock', 1510, 145, 270, 38, '{{time}} {{ampm}}', 'c_val', 'fg', 'right', 'showClock'));
        w.push(text('coolant', 250, 515, 320, 34, 'ENGINE  {{coolant}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
        w.push(text('oil', 1350, 515, 320, 34, 'OIL  {{oil}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
    }
    return w;
}

function preview(d, width, height) {
    const cv = new Canvas(width, height), s = width / 888, accent = d.color;
    const fg = '#f5f7fb', dim = '#9aa8bb', track = '#303b49';
    const t = (str, x, y, size, color, align, font) => cv.text(str, x * s, y * s, size * s, color || fg,
        { align: align || 'center', font: font || 'label', literal: true });
    const r = (x, y, w, h, rad, color, sw) => cv.strokeRoundRect(x * s, y * s, w * s, h * s, rad * s, (sw || 2) * s, color);
    const f = (x, y, w, h, color) => cv.fillRect(x * s, y * s, w * s, h * s, color);
    const ring = (cx, cy, rad, start, end, color, width) => {
        cv.arc(cx * s, cy * s, (rad - width / 2) * s, (rad + width / 2) * s, start, end, color, { round: true });
    };
    const dial = (cx, cy, rad, label, value, color) => {
        ring(cx, cy, rad, 0, 360, track, 4);
        ring(cx, cy, rad, 225, 465, color, 5);
        t(label, cx, cy - 12, 10, dim, 'center', 'bold');
        t(value, cx, cy + 12, 20, fg, 'center', 'num');
    };
    cv.clear('#000000');
    f(38, 30, 3, 250, accent);
    f(75, 63, 738, 2, '#29333f');
    t(d.name.toUpperCase(), 74, 54, 17, '#c4cfdd', 'left', 'bold');
    t('X5 DRIVER DISPLAY', 810, 54, 11, accent, 'right', 'label');
    t('5:34 PM', 810, 88, 17, fg, 'right', 'bold');
    if (d.kind === 'sport') {
        ring(444, 175, 108, 0, 360, track, 9); ring(444, 175, 108, 225, 450, accent, 9);
        dial(180, 180, 43, 'BATTERY', '72%', accent);
        dial(708, 180, 43, 'RANGE', '330', accent);
        t('128', 444, 177, 67, fg, 'center', 'num'); t('km/h', 444, 200, 15, dim);
        t('D', 444, 232, 27, accent, 'center', 'num'); t('COMFORT', 444, 258, 12, dim);
        t('ENGINE  92°', 300, 292, 13, fg); t('OIL  88°', 588, 292, 13, fg);
    } else if (d.kind === 'twin') {
        dial(300, 174, 81, 'SPEED', '128', accent);
        ring(588, 174, 81, 0, 360, track, 9); ring(588, 174, 81, 225, 440, '#ff4e72', 9);
        t('ENGINE RPM', 588, 163, 10, dim); t('4200', 588, 191, 20, fg, 'center', 'num');
        dial(110, 183, 38, 'BATTERY', '72%', accent); dial(778, 183, 38, 'RANGE', '330', accent);
        t('D', 444, 179, 35, accent, 'center', 'num'); t('COMFORT', 444, 204, 11, dim);
        t('ENGINE  92°', 320, 292, 12, fg); t('OIL  88°', 565, 292, 12, fg);
    } else {
        dial(163, 178, 48, 'BATTERY', '72%', accent); dial(725, 178, 48, 'RANGE', '330', accent);
        r(300, 93, 288, 114, 18, '#526072', 1);
        f(310, 103, 268, 94, '#070b10');
        const road = '#7192a6';
        cv.polyline([[335 * s, 179 * s], [375 * s, 154 * s], [409 * s, 162 * s], [450 * s, 127 * s], [492 * s, 139 * s], [550 * s, 111 * s]], 5 * s, road);
        cv.polyline([[355 * s, 108 * s], [389 * s, 137 * s], [382 * s, 165 * s], [411 * s, 196 * s]], 3 * s, '#546e82');
        t('WAZE MAP WINDOW', 444, 153, 12, '#d4e1e9', 'center', 'bold');
        t('128', 444, 245, 49, fg, 'center', 'num'); t('km/h', 444, 266, 13, dim);
        t('D', 444, 290, 24, accent, 'center', 'num');
    }
    const png = zlib.deflateSync(Buffer.from(cv.d));
    return { w: width, h: height, z: png.toString('base64') };
}

function writeJson(file, value) { fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n'); }

const mapHole = [700, 180, 520, 300];
for (const d of designs) {
    writeJson(path.join(LAYOUT_DIR, d.id + '.json'), base(d.name, d.id, widgetsFor(d), mapHole));
    writeJson(path.join(PREVIEW_DIR, d.id + '.json'), { big: preview(d, 888, 333), small: preview(d, 280, 105) });
}
for (const dir of [LAYOUT_DIR, PREVIEW_DIR]) {
    const keep = new Set(designs.map((d) => d.id + '.json'));
    for (const file of fs.readdirSync(dir)) {
        if (/\.json$/i.test(file) && !keep.has(file)) fs.unlinkSync(path.join(dir, file));
    }
}

const app = JSON.parse(fs.readFileSync(APP_FILE, 'utf8'));
app.title = 'X5 Driver Display';
app.description = 'Three redesigned, read-only cluster dashboards with optional hybrid readings and centred Waze map';
app.version = '1.4.0';
app.screens[0].title = 'X5 Driver Display';
app.screens[0].buttons = [];
const extras = [
    { key: 'showClock', label: 'Show clock on the cluster', type: 'bool', default: true },
    { key: 'showBattery', label: 'Show hybrid battery gauge', type: 'bool', default: true },
    { key: 'showTemps', label: 'Show engine and oil temperature', type: 'bool', default: true },
];
app.settings = app.settings.filter((s) => !extras.some((x) => x.key === s.key));
const mapIndex = app.settings.findIndex((s) => s.key === 'mapInTheme');
app.settings.splice.apply(app.settings, [mapIndex < 0 ? app.settings.length : mapIndex + 1, 0].concat(extras));
const layouts = [['off', "BMW's original display"], ...designs.map((d) => [d.id, d.name])];
const migrateDefaults = new Set(['hudLayout', 'byMode', 'inComfort', 'inSport', 'inEco', 'inHybrid', 'inElectric', 'keepStrip', 'autoStart', 'demo']);
for (const setting of app.settings) {
    if (migrateDefaults.has(setting.key)) setting.reset = 2;
    if (['hudLayout', 'inComfort', 'inSport', 'inEco', 'inHybrid', 'inElectric'].includes(setting.key)) {
        setting.options = ['inHybrid', 'inElectric'].includes(setting.key)
            ? [['same', 'Same as the drive-mode design'], ...layouts]
            : layouts;
    }
    if (setting.key === 'hudLayout') { setting.label = 'Driver display design'; setting.default = 'x5_apex'; }
    if (setting.key === 'inComfort') setting.default = 'x5_halo';
    if (setting.key === 'inSport') setting.default = 'x5_apex';
    if (setting.key === 'inEco') setting.default = 'x5_halo';
    if (setting.key === 'inHybrid') setting.default = 'x5_vantage';
    if (setting.key === 'inElectric') setting.default = 'x5_halo';
    if (setting.key === 'autoStart') setting.default = false;
    if (setting.key === 'keepStrip') setting.default = false;
    if (setting.key === 'demo') { setting.default = 'off'; setting.label = 'Demo data (preview only)'; }
}
fs.writeFileSync(APP_FILE, JSON.stringify(app, null, 2) + '\n');

console.log('Generated ' + designs.length + ' redesigned X5 dashboards and previews.');
