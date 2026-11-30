'use strict';

// Source of truth for the original X5 driver-display designs. Run with:
//   node apps/x5_cluster_themes/design/generate.js
// The layouts use the MGU kit's documented read-only cluster renderer API.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { Canvas } = require('../../../kit/runtime/canvas');

const ROOT = path.resolve(__dirname, '..');
const APP_FILE = path.join(ROOT, 'app.json');
const LAYOUT_DIR = path.join(ROOT, 'hud', 'layouts');
const PREVIEW_DIR = path.join(ROOT, 'hud', 'previews');
const designs = [
    { id: 'x5_essence', name: 'Essence', tag: 'Clear · balanced', color: '#64d7ff', kind: 'essence' },
    { id: 'x5_horizon', name: 'Horizon', tag: 'Wide · calm', color: '#d9e8f5', kind: 'horizon' },
    { id: 'x5_pulse', name: 'Pulse', tag: 'Live · compact', color: '#68e0b0', kind: 'pulse' },
    { id: 'x5_split', name: 'Split', tag: 'Dual · modern', color: '#bda7ff', kind: 'split' },
    { id: 'x5_hybrid', name: 'Hybrid Flow', tag: 'EV · battery', color: '#57d6c8', kind: 'hybrid' },
    { id: 'x5_digital', name: 'Digital', tag: 'Large · direct', color: '#f2c875', kind: 'digital' },
    { id: 'x5_touring', name: 'Touring', tag: 'Trip · range', color: '#77afff', kind: 'touring' },
    { id: 'x5_vector', name: 'Vector', tag: 'Angular · clean', color: '#ff9865', kind: 'vector' },
    { id: 'x5_night', name: 'Night', tag: 'Amber · dim', color: '#ffb454', kind: 'night' },
    { id: 'x5_precision', name: 'Precision', tag: 'Fine · focused', color: '#ff5f6d', kind: 'precision' },
];

const base = (name, theme, widgets) => ({
    schemaVersion: 2,
    name,
    theme,
    packWaste: 5,
    _about: 'Original X5 Driver Display layout. Read-only values; the BMW bottom information strip is kept clear by default.',
    widgets: [{ id: 'background', type: 'fill', class: 'content', z: 0, x: 0, y: 0, w: 1920, h: 660, color: 'bg' }].concat(widgets),
});

function text(id, x, y, w, h, value, font, color, align) {
    return { id, type: 'text', z: 5, x, y, w, h, text: value, font, color: color || 'fg', align: align || 'center' };
}
function fill(id, x, y, w, h, color, z) {
    return { id, type: 'fill', class: 'content', z: z === undefined ? 2 : z, x, y, w, h, color };
}
function meter(id, x, y, w, h, signal, max, vertical) {
    return { id, type: 'meter', class: 'content', z: 2, x, y, w, h, signal, min: 0, max, segments: 52, gap: 2,
        colors: ['accent', 'accent', 'hot'], at: [0.72, 0.9], trackColor: 'track', vertical: !!vertical };
}
function box(id, x, y, w, h, accent) {
    return { id, type: 'box', class: 'content', z: 1, x, y, w, h, fill: 'panel', line: accent ? 'accent' : 'line', border: 1.5, radius: 18 };
}
function commonSpeed(x, y, w, h, font) {
    return [text('speed', x, y, w, h, '{{speed}}', font || 'c_speed', 'fg'),
        text('speed_unit', x, y + h + 8, w, 30, '{{u:speedLc}}', 'r_label', 'dim')];
}
function commonGear(x, y, w, h, align) {
    return [text('gear', x, y, w, h, '{{gearnum}}', 'n_gear', 'accent', align || 'center'),
        text('gear_label', x, y + h - 2, w, 24, 'GEAR', 'r_label', 'dim')];
}
function commonMode(x, y, w) { return text('mode', x, y, w, 26, '{{mode}}', 'r_label', 'dim'); }

function widgetsFor(d) {
    const w = [];
    switch (d.kind) {
    case 'essence':
        w.push(meter('speed_line', 530, 157, 860, 7, 'speed', 240));
        w.push(...commonSpeed(700, 212, 520, 144, 'n_speed'));
        w.push(...commonGear(1450, 292, 180, 82));
        w.push(commonMode(620, 416, 680));
        w.push(fill('rule_left', 510, 510, 290, 2, 'line'));
        w.push(fill('rule_right', 1120, 510, 290, 2, 'line'));
        w.push(text('range_label', 520, 540, 250, 26, 'RANGE', 'r_label', 'dim'));
        w.push(text('range_value', 520, 573, 250, 44, '{{range}} {{u:dist}}', 'c_val', 'fg'));
        w.push(text('temp_label', 1150, 540, 250, 26, 'OUTSIDE', 'r_label', 'dim'));
        w.push(text('temp_value', 1150, 573, 250, 44, '{{ambient}}°', 'c_val', 'fg'));
        break;
    case 'horizon':
        w.push(fill('left_rail', 508, 125, 3, 440, 'accent'));
        w.push(text('speed', 570, 208, 590, 160, '{{speed}}', 'n_speed', 'fg', 'left'));
        w.push(text('speed_unit', 585, 370, 250, 30, '{{u:speedLc}}', 'r_label', 'dim', 'left'));
        w.push(...commonGear(1260, 250, 170, 92));
        w.push(commonMode(1235, 375, 230));
        w.push(meter('speed_line', 580, 454, 800, 6, 'speed', 240));
        w.push(text('range', 580, 510, 330, 38, 'RANGE  {{range}} {{u:dist}}', 'r_label', 'fg', 'left'));
        w.push(text('ambient', 1010, 510, 320, 38, 'OUT  {{ambient}}°', 'r_label', 'dim', 'right'));
        break;
    case 'pulse':
        w.push(box('left_card', 470, 138, 240, 438, false));
        w.push(box('right_card', 1210, 138, 240, 438, false));
        w.push(meter('left_speed_bar', 555, 210, 44, 270, 'speed', 240, true));
        w.push(meter('right_rpm_bar', 1320, 210, 44, 270, 'rpm', 7000, true));
        w.push(...commonSpeed(730, 230, 460, 128, 'n_speed'));
        w.push(...commonGear(870, 405, 180, 74));
        w.push(text('speed_rail', 500, 515, 180, 25, 'SPEED', 'r_label', 'dim'));
        w.push(text('rpm_rail', 1240, 515, 180, 25, 'ENGINE', 'r_label', 'dim'));
        w.push(commonMode(760, 535, 400));
        break;
    case 'split':
        w.push(fill('divider', 954, 128, 2, 420, 'line'));
        w.push(fill('top_accent', 540, 146, 840, 3, 'accent'));
        w.push(text('speed_label', 575, 204, 700, 25, 'VEHICLE SPEED', 'r_label', 'dim'));
        w.push(...commonSpeed(550, 240, 780, 140, 'n_speed'));
        w.push(...commonGear(1325, 276, 250, 110));
        w.push(text('gear_mode', 1260, 425, 380, 30, '{{mode}}', 'r_label', 'dim'));
        w.push(meter('speed_line', 550, 477, 815, 8, 'speed', 260));
        w.push(text('range', 700, 535, 520, 34, 'RANGE  {{range}} {{u:dist}}', 'r_label', 'dim'));
        break;
    case 'hybrid':
        w.push(text('hybrid_label', 600, 120, 720, 32, 'PLUG-IN HYBRID', 'r_label', 'accent'));
        w.push(...commonSpeed(660, 194, 560, 140, 'n_speed'));
        w.push(...commonGear(1385, 263, 180, 90));
        w.push(meter('speed_line', 590, 365, 740, 7, 'speed', 240));
        w.push(fill('battery_track', 660, 470, 600, 4, 'track'));
        w.push(meter('battery', 660, 470, 600, 4, 'hvSoc', 100));
        w.push(text('battery_label', 660, 496, 280, 28, 'HIGH-VOLTAGE BATTERY', 'r_label', 'dim', 'left'));
        w.push(text('battery_value', 1015, 488, 245, 44, '{{hvSoc}}%', 'c_val', 'accent', 'right'));
        w.push(commonMode(730, 566, 460));
        break;
    case 'digital':
        w.push(fill('frame_top', 520, 160, 880, 2, 'line'));
        w.push(fill('frame_bottom', 520, 515, 880, 2, 'line'));
        w.push(text('display_label', 650, 185, 620, 26, 'SPEED', 'r_label', 'accent'));
        w.push(...commonSpeed(600, 220, 720, 155, 'n_speed'));
        w.push(text('gear_caption', 760, 420, 200, 24, 'SELECTOR', 'r_label', 'dim'));
        w.push(...commonGear(760, 438, 200, 72));
        w.push(text('time', 530, 559, 240, 26, '{{time}}', 'r_label', 'dim', 'left'));
        w.push(text('mode', 850, 565, 300, 25, '{{mode}}', 'r_label', 'dim'));
        w.push(text('ambient', 1150, 559, 240, 26, '{{ambient}}°', 'r_label', 'dim', 'right'));
        break;
    case 'touring':
        w.push(box('speed_well', 500, 145, 600, 390, true));
        w.push(text('speed_label', 560, 195, 480, 26, 'CURRENT SPEED', 'r_label', 'dim'));
        w.push(...commonSpeed(545, 235, 510, 145, 'n_speed'));
        w.push(...commonGear(1190, 220, 200, 90));
        w.push(commonMode(1150, 350, 280));
        w.push(fill('trip_line', 1150, 415, 290, 2, 'line'));
        w.push(text('range_label', 1160, 450, 270, 24, 'ESTIMATED RANGE', 'r_label', 'dim'));
        w.push(text('range', 1160, 482, 270, 44, '{{range}} {{u:dist}}', 'c_val', 'fg'));
        w.push(text('outside', 600, 573, 720, 30, 'OUTSIDE  {{ambient}}°', 'r_label', 'dim'));
        break;
    case 'vector':
        w.push(fill('vector_a', 520, 172, 5, 310, 'accent'));
        w.push(fill('vector_b', 1395, 212, 5, 270, 'accent'));
        w.push(fill('vector_top', 540, 150, 835, 2, 'line'));
        w.push(text('gear', 580, 205, 200, 90, '{{gearnum}}', 'n_gear', 'accent', 'left'));
        w.push(text('gear_label', 590, 293, 170, 24, 'GEAR', 'r_label', 'dim', 'left'));
        w.push(...commonSpeed(780, 220, 560, 135, 'c_speed'));
        w.push(commonMode(800, 370, 520));
        w.push(meter('speed_line', 625, 450, 670, 7, 'speed', 240));
        w.push(text('range', 590, 523, 400, 30, '{{range}} {{u:dist}} RANGE', 'r_label', 'dim', 'left'));
        w.push(text('ambient', 1030, 523, 340, 30, '{{ambient}}° OUTSIDE', 'r_label', 'dim', 'right'));
        break;
    case 'night':
        w.push(meter('speed_line', 610, 178, 700, 4, 'speed', 260));
        w.push(text('speed', 610, 240, 700, 155, '{{speed}}', 'n_speed', 'fg'));
        w.push(text('speed_unit', 840, 395, 240, 28, '{{u:speedLc}}', 'r_label', 'accent'));
        w.push(fill('left_rule', 610, 475, 240, 2, 'line'));
        w.push(fill('right_rule', 1070, 475, 240, 2, 'line'));
        w.push(...commonGear(860, 462, 160, 68));
        w.push(text('mode', 700, 568, 520, 27, '{{mode}}', 'r_label', 'dim'));
        break;
    case 'precision':
        w.push(box('left_panel', 500, 145, 340, 400, false));
        w.push(box('right_panel', 1080, 145, 340, 400, false));
        w.push(text('speed_label', 540, 188, 260, 24, 'SPEED', 'r_label', 'dim'));
        w.push(text('speed', 530, 235, 280, 110, '{{speed}}', 'c_speed', 'fg'));
        w.push(text('speed_unit', 545, 352, 260, 24, '{{u:speedLc}}', 'r_label', 'dim'));
        w.push(meter('speed_line', 555, 407, 230, 7, 'speed', 240));
        w.push(text('engine_label', 1110, 188, 280, 24, 'ENGINE SPEED', 'r_label', 'dim'));
        w.push(text('rpm', 1110, 250, 280, 85, '{{rpm}}', 'c_val', 'accent'));
        w.push(text('rpm_unit', 1120, 341, 260, 24, 'RPM', 'r_label', 'dim'));
        w.push(meter('rpm_line', 1135, 407, 230, 7, 'rpm', 7000));
        w.push(...commonGear(850, 280, 210, 82));
        w.push(text('mode', 780, 493, 360, 26, '{{mode}}', 'r_label', 'dim'));
        break;
    }
    return w;
}

function rgb(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha === undefined ? 255 : alpha];
}
function preview(d, width, height) {
    const cv = new Canvas(width, height);
    const s = width / 888;
    const accent = d.color;
    cv.clear('#000000');
    const fg = '#f4f7fb', dim = '#8794a5', line = '#29333f';
    cv.fillRect(38 * s, 30 * s, 3 * s, 250 * s, accent);
    cv.fillRect(75 * s, 63 * s, 738 * s, 2 * s, line);
    cv.text(d.name.toUpperCase(), 74 * s, 54 * s, 17 * s, '#9eacbd', { font: 'bold' });
    cv.text('PREVIEW', 810 * s, 54 * s, 12 * s, accent, { align: 'right', font: 'label' });
    const t = (str, x, y, size, color, align, font) => cv.text(str, x * s, y * s, size * s, color || fg,
        { align: align || 'center', font: font || 'label' });
    const r = (x, y, w, h, rad, color, width) => cv.strokeRoundRect(x * s, y * s, w * s, h * s, rad * s, (width || 2) * s, color);
    const f = (x, y, w, h, color) => cv.fillRect(x * s, y * s, w * s, h * s, color);
    const speed = (x, y, size, align) => { t('128', x, y, size, fg, align, 'num'); t('km/h', x, y + 26, 18, accent, align, 'label'); };
    switch (d.kind) {
    case 'essence':
        speed(324, 195, 100, 'center');
        t('D', 598, 175, 56, accent, 'center', 'num'); t('GEAR', 598, 194, 12, dim);
        f(262, 245, 300, 4, line); f(262, 245, 210, 4, accent); t('HYBRID', 443, 276, 15, dim);
        break;
    case 'horizon':
        f(493, 90, 3, 150, accent); speed(370, 183, 84, 'left');
        t('D', 630, 169, 64, accent, 'center', 'num'); t('RANGE  330 km', 630, 218, 18, dim);
        break;
    case 'pulse':
        r(170, 88, 548, 156, 18, '#303b49');
        f(198, 211, 34, 6, line); f(198, 211, 22, 6, accent); f(652, 211, 34, 6, line); f(652, 211, 18, 6, accent);
        speed(444, 178, 76, 'center'); t('SPEED', 215, 235, 12, dim); t('ENGINE', 668, 235, 12, dim);
        break;
    case 'split':
        f(475, 94, 2, 145, line); f(203, 98, 514, 3, accent);
        t('VEHICLE SPEED', 339, 132, 13, dim); speed(339, 195, 72, 'center');
        t('D', 601, 186, 78, accent, 'center', 'num'); t('GEAR', 601, 218, 12, dim);
        break;
    case 'hybrid':
        t('PLUG-IN HYBRID', 444, 94, 14, accent, 'center', 'bold'); speed(380, 180, 75, 'center');
        r(551, 114, 174, 122, 16, accent); t('D', 638, 178, 55, accent, 'center', 'num');
        f(250, 245, 388, 5, line); f(250, 245, 270, 5, accent); t('BATTERY  70%', 444, 277, 14, dim);
        break;
    case 'digital':
        f(196, 94, 520, 2, line); f(196, 234, 520, 2, line);
        for (let i = 0; i < 15; i++) f(240 + i * 30, 109, 18, 3, i < 9 ? accent : line);
        t('SPEED', 456, 144, 13, dim); speed(456, 203, 70, 'center'); t('D', 456, 225, 23, accent, 'center', 'num');
        break;
    case 'touring':
        r(176, 93, 354, 150, 16, accent); t('CURRENT SPEED', 353, 125, 13, dim); speed(353, 197, 66, 'center');
        r(556, 111, 155, 116, 13, '#455363'); t('330', 634, 178, 45, fg, 'center', 'num'); t('km RANGE', 634, 202, 14, dim);
        break;
    case 'vector':
        f(203, 110, 4, 125, accent); f(683, 129, 4, 106, accent); t('D', 260, 165, 55, accent, 'left', 'num');
        speed(486, 191, 66, 'center'); f(317, 235, 260, 3, line); f(317, 235, 182, 3, accent);
        break;
    case 'night':
        f(245, 103, 398, 4, accent); speed(444, 194, 88, 'center');
        f(245, 235, 145, 2, line); f(499, 235, 145, 2, line); t('D', 444, 267, 32, accent, 'center', 'num');
        break;
    case 'precision':
        r(172, 94, 230, 142, 14, '#526072'); r(486, 94, 230, 142, 14, '#526072');
        t('SPEED', 287, 125, 12, dim); t('128', 287, 190, 47, fg, 'center', 'num'); t('km/h', 287, 211, 12, dim);
        t('ENGINE', 601, 125, 12, dim); t('4500', 601, 190, 43, accent, 'center', 'num'); t('RPM', 601, 211, 12, dim);
        t('D', 444, 210, 30, fg, 'center', 'num');
        break;
    }
    return { w: width, h: height, z: zlib.deflateSync(Buffer.from(cv.d)).toString('base64') };
}

function writeJson(file, value) { fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n'); }

for (const d of designs) {
    writeJson(path.join(LAYOUT_DIR, d.id + '.json'), base(d.name, d.id, widgetsFor(d)));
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
app.description = 'Original, read-only driver display designs for BMW X5 iDrive 7 MGU';
app.version = '1.1.0';
app.screens[0].title = 'X5 Driver Display';
app.screens[0].buttons = [];
const layouts = [['off', "BMW's original display"], ...designs.map((d) => [d.id, d.name])];
const migrateDefaults = new Set(['hudLayout', 'byMode', 'inComfort', 'inSport', 'inEco', 'inHybrid', 'inElectric', 'autoStart', 'demo']);
for (const setting of app.settings) {
    if (migrateDefaults.has(setting.key)) setting.reset = 1;
    if (['hudLayout', 'inComfort', 'inSport', 'inEco', 'inHybrid', 'inElectric'].includes(setting.key)) {
        setting.options = ['inHybrid', 'inElectric'].includes(setting.key)
            ? [['same', 'Same as the drive-mode design'], ...layouts]
            : layouts;
    }
    if (setting.key === 'hudLayout') { setting.label = 'Driver display design'; setting.default = 'x5_essence'; }
    if (setting.key === 'inComfort') setting.default = 'x5_horizon';
    if (setting.key === 'inSport') setting.default = 'x5_pulse';
    if (setting.key === 'inEco') setting.default = 'x5_touring';
    if (setting.key === 'inHybrid' || setting.key === 'inElectric') setting.default = 'x5_hybrid';
    if (setting.key === 'autoStart') setting.default = false;
    if (setting.key === 'demo') { setting.default = 'off'; setting.label = 'Demo data (preview only)'; }
}
fs.writeFileSync(APP_FILE, JSON.stringify(app, null, 2) + '\n');

console.log('Generated ' + designs.length + ' original X5 dashboard layouts and previews.');
