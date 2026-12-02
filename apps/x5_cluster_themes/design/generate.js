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
    { id: 'x5_apex', name: 'M Digital', tag: 'M · angular display', color: '#4fb4ff', kind: 'digital' },
    { id: 'x5_halo', name: 'M Track', tag: 'M · twin gauges', color: '#377dff', kind: 'twin' },
    { id: 'x5_classic', name: 'E46 Classic', tag: 'Classic · twin dials', color: '#a9d7ff', kind: 'classic' },
    { id: 'x5_vantage', name: 'Hybrid Map', tag: 'M · centred map', color: '#e82e38', kind: 'map' },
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
    const result = {
        schemaVersion: 2,
        name,
        theme,
        // Keep the left, centre and right readouts in separate compact image sheets.
        // A single transparent sheet spanning most of the cluster wastes pixel memory
        // and can be refused when another cluster app is active.
        imageConnections: 3,
        packWaste: 12,
        _about: 'Sport-inspired BMW M read-only dashboard, with separated gauges and a centred Waze map window.',
        bottomStrip: { background: 'background', setting: 'keepStrip', visibleHeight: 660, coveredHeight: 720, clear: [587, 663, 39, 37] },
        widgets: [background].concat(widgets),
    };
    if (widgets.some((w) => w.id === 'digital_dash')) result.bottomStrip.overlay = 'digital_dash';
    return result;
}

function batteryDial(x, y, size, prefix) {
    const cx = x + size / 2;
    return [
        arc(prefix + '_ring', x, y, size, 'hvSoc', 100, 'accent', 9, 'showBattery'),
        text(prefix + '_label', x, y + size * 0.19, size, 30, 'BATTERY', 'r_label', 'dim', 'center', 'showBattery'),
        text(prefix + '_value', x, y + size * 0.40, size, 55, '{{hvSoc}}%', 'c_val', 'fg', 'center', 'showBattery'),
    ];
}

function rangeDial(x, y, size, prefix) {
    return [
        arc(prefix + '_ring', x, y, size, 'range', 600, 'accent', 8),
        text(prefix + '_label', x, y + size * 0.19, size, 30, 'RANGE', 'r_label', 'dim'),
        text(prefix + '_value', x, y + size * 0.40, size, 55, '{{range}}', 'c_val', 'fg'),
        text(prefix + '_unit', x, y + size * 0.73, size, 30, '{{u:distLc}}', 'r_label', 'dim'),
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

function mPowerWidgets() {
    return [
        text('m_power_wordmark', 220, 75, 210, 55, 'M POWER', 'c_val', 'fg', 'left'),
        { id: 'm_power_stripe', type: 'stripe', class: 'content', z: 4, x: 222, y: 132, w: 100, h: 10 },
    ];
}

function widgetsFor(d) {
    const w = [];
    w.push(...mPowerWidgets());
    if (d.kind === 'digital') {
        // One compositor effect draws the angular blue/red instrument frame and its 46 scale intervals.
        // Dynamic text and the two side gauges are packed separately by the renderer.
        w.push({
            id: 'digital_dash', type: 'sdash', class: 'content', z: 1, x: 0, y: 0, w: 1920, h: 720,
            geo: [108, 230, 560, 445], k: [0.1, -0.12, 22], band: 44, inner: 128,
            scale: [545, 125], ticks: [26, 20], rpmMax: 8000,
            fuelSeg: [390, 602, 320, 612], oilSeg: [1530, 602, 1600, 612],
            strip: [182, 650, 30, 24], topEnd: 790,
            holeWhen: 'mapUp', hole: [700, 160, 520, 290], holeInset: 8, holeRadius: 28,
            clear: [587, 663, 39, 37],
        });
        w.push(...batteryDial(95, 215, 188, 'digital_battery'));
        w.push(...rangeDial(1637, 215, 188, 'digital_range'));
        w.push(text('m_digital_title', 820, 68, 280, 38, 'M DIGITAL', 'c_val', 'fg', 'center'));
        w.push(text('clock', 1480, 48, 300, 38, '{{time}} {{ampm}}', 'c_val', 'fg', 'right', 'showClock'));
        w.push(text('speed', 780, 232, 360, 115, '{{speed}}', 'n_speed', 'fg', 'center', '!mapUp'));
        w.push(text('speed_unit', 810, 347, 300, 30, '{{u:speedLc}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('gear', 840, 382, 240, 76, '{{gearnum}}', 'n_gear', 'accent', 'center', '!mapUp'));
        w.push(text('mode', 780, 462, 360, 28, '{{mode}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('map_speed', 800, 458, 320, 74, '{{speed}}', 'c_speed', 'fg', 'center', 'mapUp'));
        w.push(text('map_speed_unit', 820, 532, 280, 26, '{{u:speedLc}}', 'r_label', 'dim', 'center', 'mapUp'));
        w.push(text('map_gear', 850, 558, 220, 60, '{{gearnum}}', 'n_gear', 'accent', 'center', 'mapUp'));
        w.push(text('coolant', 80, 482, 300, 34, 'ENGINE  {{coolant}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
        w.push(text('oil', 1540, 482, 300, 34, 'OIL  {{oil}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
        w.push(text('fuel_label', 302, 613, 130, 24, 'FUEL', 'r_label', 'dim', 'center'));
        w.push(text('oil_label', 1488, 613, 120, 24, 'OIL', 'r_label', 'dim', 'center'));
    } else if (d.kind === 'twin') {
        // M Track: a rev arc around a large central speed. With Waze open, the arc and
        // primary readout yield the centre to the map; compact speed/gear return below it.
        w.push(arc('rev_ring', 700, 48, 520, 'rpm', 7000, 'accent', 15, '!mapUp'));
        w.push(...batteryDial(335, 238, 220, 'sport_battery'));
        w.push(...rangeDial(1365, 238, 220, 'sport_range'));
        w.push(text('rpm_label', 820, 105, 280, 30, 'ENGINE RPM', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('rpm_value', 820, 136, 280, 55, '{{rpm}}', 'c_val', 'fg', 'center', '!mapUp'));
        w.push(text('speed', 790, 220, 340, 192, '{{speed}}', 'n_speed', 'fg', 'center', '!mapUp'));
        w.push(text('speed_unit', 815, 414, 290, 30, '{{u:speedLc}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('gear', 840, 446, 240, 83, '{{gearnum}}', 'n_gear', 'accent', 'center', '!mapUp'));
        w.push(text('mode', 760, 532, 400, 30, '{{mode}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('map_speed', 800, 453, 320, 112, '{{speed}}', 'c_speed', 'fg', 'center', 'mapUp'));
        w.push(text('map_speed_unit', 825, 565, 270, 30, '{{u:speedLc}}', 'r_label', 'dim', 'center', 'mapUp'));
        w.push(text('map_gear', 850, 597, 220, 83, '{{gearnum}}', 'n_gear', 'accent', 'center', 'mapUp'));
        w.push(text('map_mode', 790, 683, 340, 30, '{{mode}}', 'r_label', 'dim', 'center', 'mapUp'));
        w.push(text('clock', 1510, 105, 270, 55, '{{time}} {{ampm}}', 'c_val', 'fg', 'right', 'showClock'));
        w.push(text('coolant', 350, 610, 390, 34, 'ENGINE  {{coolant}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
        w.push(text('oil', 1180, 610, 390, 34, 'OIL  {{oil}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
    } else if (d.kind === 'twin') {
        // Keep both large dials in the wings, visible beside (not under) the Waze window.
        w.push(arc('speed_ring', 350, 145, 350, 'speed', 260, 'accent', 13));
        w.push(arc('rpm_ring', 1220, 145, 350, 'rpm', 7000, 'hot', 13));
        w.push(...batteryDial(145, 285, 170, 'twin_battery'));
        w.push(...rangeDial(1605, 285, 170, 'twin_range'));
        w.push(text('speed_label', 375, 252, 300, 30, 'SPEED', 'r_label', 'dim'));
        w.push(text('speed', 375, 282, 300, 112, '{{speed}}', 'c_speed', 'fg'));
        w.push(text('speed_unit', 390, 396, 270, 30, '{{u:speedLc}}', 'r_label', 'dim'));
        w.push(text('rpm_label', 1245, 252, 300, 30, 'ENGINE RPM', 'r_label', 'dim'));
        w.push(text('rpm', 1245, 282, 300, 55, '{{rpm}}', 'c_val', 'fg'));
        w.push(text('rpm_unit', 1260, 339, 270, 30, 'RPM', 'r_label', 'dim'));
        w.push(text('gear', 850, 466, 220, 83, '{{gearnum}}', 'n_gear', 'accent', 'center', 'mapUp'));
        w.push(text('mode', 790, 551, 340, 30, '{{mode}}', 'r_label', 'dim', 'center', 'mapUp'));
        w.push(text('gear_clear', 850, 485, 220, 83, '{{gearnum}}', 'n_gear', 'accent', 'center', '!mapUp'));
        w.push(text('mode_clear', 790, 570, 340, 30, '{{mode}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('clock', 1510, 88, 270, 55, '{{time}} {{ampm}}', 'c_val', 'fg', 'right', 'showClock'));
        w.push(text('coolant', 250, 615, 390, 34, 'ENGINE  {{coolant}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
        w.push(text('oil', 1280, 615, 390, 34, 'OIL  {{oil}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
    } else if (d.kind === 'classic') {
        // E46-inspired twin instruments, leaving the centre clear for the map or the gear readout.
        w.push(arc('classic_speed_ring', 225, 135, 390, 'speed', 260, 'accent', 11));
        w.push(arc('classic_rpm_ring', 1305, 135, 390, 'rpm', 8000, 'hot', 11));
        w.push(text('classic_speed_label', 270, 244, 300, 28, 'SPEED', 'r_label', 'dim'));
        w.push(text('classic_speed', 270, 274, 300, 95, '{{speed}}', 'c_speed', 'fg'));
        w.push(text('classic_speed_unit', 285, 368, 270, 26, '{{u:speedLc}}', 'r_label', 'dim'));
        w.push(text('classic_rpm_label', 1350, 244, 300, 28, 'ENGINE RPM', 'r_label', 'dim'));
        w.push(text('classic_rpm', 1350, 274, 300, 70, '{{rpm}}', 'c_val', 'fg'));
        w.push(text('classic_rpm_unit', 1365, 344, 270, 26, 'RPM', 'r_label', 'dim'));
        w.push(text('classic_gear', 840, 292, 240, 78, '{{gearnum}}', 'n_gear', 'accent', 'center', '!mapUp'));
        w.push(text('classic_mode', 770, 372, 380, 28, '{{mode}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('classic_map_speed', 800, 450, 320, 82, '{{speed}}', 'c_speed', 'fg', 'center', 'mapUp'));
        w.push(text('classic_map_unit', 820, 532, 280, 26, '{{u:speedLc}}', 'r_label', 'dim', 'center', 'mapUp'));
        w.push(...batteryDial(95, 430, 145, 'classic_battery'));
        w.push(...rangeDial(1680, 430, 145, 'classic_range'));
        w.push(text('clock', 1480, 78, 300, 42, '{{time}} {{ampm}}', 'c_val', 'fg', 'right', 'showClock'));
        w.push(text('coolant', 300, 605, 360, 30, 'ENGINE  {{coolant}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
        w.push(text('oil', 1260, 605, 360, 30, 'OIL  {{oil}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
    } else {
        // Map first: its own window, twin hybrid gauges at the sides, and speed/gear below the map.
        w.push(...batteryDial(265, 220, 220, 'map_battery'));
        w.push(...rangeDial(1435, 220, 220, 'map_range'));
        w.push(arc('speed_ring', 700, 42, 520, 'speed', 260, 'accent', 13, '!mapUp'));
        w.push(text('speed', 790, 220, 340, 192, '{{speed}}', 'n_speed', 'fg', 'center', '!mapUp'));
        w.push(text('speed_unit', 815, 414, 290, 30, '{{u:speedLc}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('gear', 840, 446, 240, 83, '{{gearnum}}', 'n_gear', 'accent', 'center', '!mapUp'));
        w.push(text('mode', 760, 532, 400, 30, '{{mode}}', 'r_label', 'dim', 'center', '!mapUp'));
        w.push(text('map_speed', 800, 453, 320, 112, '{{speed}}', 'c_speed', 'fg', 'center', 'mapUp'));
        w.push(text('map_speed_unit', 825, 565, 270, 30, '{{u:speedLc}}', 'r_label', 'dim', 'center', 'mapUp'));
        w.push(text('map_gear', 850, 597, 220, 83, '{{gearnum}}', 'n_gear', 'accent', 'center', 'mapUp'));
        w.push(text('map_mode', 790, 683, 340, 30, '{{mode}}', 'r_label', 'dim', 'center', 'mapUp'));
        w.push(text('clock', 1510, 105, 270, 55, '{{time}} {{ampm}}', 'c_val', 'fg', 'right', 'showClock'));
        w.push(text('coolant', 270, 570, 350, 34, 'ENGINE  {{coolant}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
        w.push(text('oil', 1300, 570, 350, 34, 'OIL  {{oil}}°{{u:temp}}', 'r_label', 'fg', 'center', 'showTemps'));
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
    const line = (x1, y1, x2, y2, width, color) => cv.line(x1 * s, y1 * s, x2 * s, y2 * s, width * s, color);
    const ring = (cx, cy, rad, start, end, color, width) => {
        cv.arc(cx * s, cy * s, (rad - width / 2) * s, (rad + width / 2) * s, start, end, color, { round: true });
    };
    const dial = (cx, cy, rad, label, value, color) => {
        ring(cx, cy, rad, 0, 360, track, 4);
        ring(cx, cy, rad, 225, 465, color, 5);
        t(label, cx, cy - 25, 10, dim, 'center', 'bold');
        t(value, cx, cy + 12, 18, fg, 'center', 'num');
    };
    cv.clear('#000000');
    f(38, 30, 3, 250, accent);
    f(75, 63, 738, 2, '#29333f');
    t('M POWER', 74, 54, 17, '#c4cfdd', 'left', 'bold');
    t('X5 DRIVER DISPLAY', 810, 54, 11, accent, 'right', 'label');
    t('5:34 PM', 810, 88, 17, fg, 'right', 'bold');
    const mstripe = (x, y, ww) => {
        f(x, y, ww / 3, 7, '#4fb4ff'); f(x + ww / 3, y, ww / 3, 7, '#3057c9'); f(x + 2 * ww / 3, y, ww / 3, 7, '#e82e38');
    };
    mstripe(78, 70, 90);
    if (d.kind === 'digital') {
        const blue = '#4b8fff', red = '#e82e38';
        cv.polyline([[260, 94], [214, 124], [214, 247], [284, 286], [345, 286]].map((p) => [p[0] * s, p[1] * s]), Math.max(2, 5 * s), blue);
        cv.polyline([[628, 94], [674, 124], [674, 247], [604, 286], [543, 286]].map((p) => [p[0] * s, p[1] * s]), Math.max(2, 5 * s), red);
        line(262, 106, 350, 106, 2, blue); line(626, 106, 538, 106, 2, red);
        line(280, 281, 380, 281, 2, blue); line(608, 281, 508, 281, 2, red);
        for (let i = 0; i < 26; i++) {
            const yy = 124 + i * 4.7, xx = 222 + Math.abs(yy - 220) * 0.22;
            f(xx, yy, 3, 2, i > 22 ? red : blue); f(888 - xx - 3, yy, 3, 2, i > 22 ? red : blue);
        }
        dial(140, 200, 39, 'BATTERY', '72%', blue); dial(748, 200, 39, 'RANGE', '330', blue);
        t('M DIGITAL', 444, 80, 16, fg, 'center', 'bold');
        t('128', 444, 176, 70, fg, 'center', 'num'); t('km/h', 444, 202, 14, dim);
        t('D3', 444, 236, 30, blue, 'center', 'bold'); t('COMFORT', 444, 260, 11, dim);
        t('FUEL  72%', 244, 302, 11, fg); t('OIL  88°', 644, 302, 11, fg);
    } else if (d.kind === 'twin') {
        dial(300, 174, 81, 'SPEED', '128', accent);
        ring(588, 174, 81, 225, 270, track, 9); ring(588, 174, 81, 225, 390, '#e82e38', 9);
        t('ENGINE RPM', 588, 163, 10, dim); t('4200', 588, 191, 20, fg, 'center', 'num');
        dial(110, 183, 38, 'BATTERY', '72%', accent); dial(778, 183, 38, 'RANGE', '330', accent);
        t('M POWER', 444, 93, 14, fg, 'center', 'bold');
        t('D', 444, 239, 31, accent, 'center', 'num'); t('COMFORT', 444, 266, 11, dim);
        t('ENGINE  92°', 302, 306, 12, fg); t('OIL  88°', 586, 306, 12, fg);
    } else if (d.kind === 'classic') {
        dial(260, 184, 94, 'SPEED', '128', '#dce7f3', 0.7);
        dial(628, 184, 94, 'RPM x1000', '4.2', '#e82e38', 0.56);
        dial(115, 185, 35, 'BATTERY', '72%', '#77ccff'); dial(773, 185, 35, 'RANGE', '330', '#77ccff');
        t('E46  M3', 444, 100, 16, fg, 'center', 'bold'); t('D3', 444, 206, 36, '#e82e38', 'center', 'bold');
        t('COMFORT', 444, 236, 11, dim); t('ENGINE  92°  ·  OIL  88°', 444, 303, 11, fg);
    } else {
        dial(163, 178, 48, 'BATTERY', '72%', accent); dial(725, 178, 48, 'RANGE', '330', accent);
        r(300, 83, 288, 112, 18, '#526072', 1);
        f(310, 93, 268, 92, '#070b10');
        const road = '#7192a6';
        cv.polyline([[335 * s, 164 * s], [375 * s, 139 * s], [409 * s, 149 * s], [450 * s, 116 * s], [492 * s, 132 * s], [550 * s, 101 * s]], 5 * s, road);
        cv.polyline([[355 * s, 98 * s], [389 * s, 127 * s], [382 * s, 155 * s], [411 * s, 180 * s]], 3 * s, '#546e82');
        t('M POWER', 444, 64, 14, fg, 'center', 'bold');
        t('128', 444, 234, 47, fg, 'center', 'num'); t('km/h', 444, 254, 13, dim);
        t('D', 444, 281, 23, accent, 'center', 'num'); t('ENGINE  92°   ·   OIL  88°', 444, 312, 11, fg);
    }
    const png = zlib.deflateSync(Buffer.from(cv.d));
    return { w: width, h: height, z: png.toString('base64') };
}

function writeJson(file, value) { fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n'); }

const mapHole = [700, 160, 520, 290];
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
app.description = 'Four sporty BMW-inspired cluster designs with hybrid readings and a centred Waze map';
app.version = '1.6.1';
app.screens[0].title = 'X5 Driver Display';
app.screens[0].buttons = [];
const extras = [
    { key: 'showClock', label: 'Show clock on the cluster', type: 'bool', default: true },
    { key: 'showBattery', label: 'Show hybrid battery gauge', type: 'bool', default: true },
    { key: 'showTemps', label: 'Show engine and oil temperature', type: 'bool', default: true },
];
app.settings = app.settings.filter((s) => !extras.some((x) => x.key === s.key));
// This app intentionally has no holiday option: seasonal bulb strings looked decorative rather than sporty.
app.settings = app.settings.filter((s) => s.key !== 'holiday');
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
