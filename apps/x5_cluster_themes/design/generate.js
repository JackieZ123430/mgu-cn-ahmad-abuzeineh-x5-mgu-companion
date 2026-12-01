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
    { id: 'x5_halo', name: 'Halo Hybrid', tag: 'Twin rings · hybrid', color: '#69d8ff', kind: 'halo' },
    { id: 'x5_apex', name: 'Apex Sport', tag: 'Sport · focused', color: '#ff6578', kind: 'apex' },
    { id: 'x5_roadline', name: 'Roadline', tag: 'Wide · geometric', color: '#5abaff', kind: 'roadline' },
    { id: 'x5_vantage', name: 'Vantage Hybrid', tag: 'Hybrid · dual scale', color: '#6ad9e8', kind: 'vantage' },
];

const base = (name, theme, widgets) => ({
    schemaVersion: 2,
    name,
    theme,
    packWaste: 5,
    _about: 'Original X5 Driver Display layout. Read-only values; BMW bottom-strip readouts are covered by default, with a clear opening for the seat-belt warning.',
    bottomStrip: { background: 'background', setting: 'keepStrip', visibleHeight: 660, coveredHeight: 720, clear: [587, 663, 39, 37] },
    widgets: [{ id: 'background', type: 'fill', class: 'content', z: 0, x: 0, y: 0, w: 1920, h: 660, color: 'bg' }].concat(widgets),
});

function text(id, x, y, w, h, value, font, color, align) {
    return { id, type: 'text', z: 5, x, y, w, h, text: value, font, color: color || 'fg', align: align || 'center' };
}
function atlasText(id, cx, cy, value, fontName, color, cells) {
    const font = JSON.parse(fs.readFileSync(path.join(ROOT, 'hud', 'fonts', fontName + '.json'), 'utf8'));
    const maxAdvance = Math.max.apply(null, Object.keys(font.glyphs).map((ch) => font.glyphs[ch].advance));
    const cellW = Math.ceil(maxAdvance) + 2;
    const w = cellW * cells, h = font.cellHeight;
    return { id, type: 'atext', class: 'content', z: 6, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h,
        cells, text: value, font: fontName, color: color || 'fg', align: 'center' };
}
function fill(id, x, y, w, h, color, z) {
    return { id, type: 'fill', class: 'content', z: z === undefined ? 2 : z, x, y, w, h, color };
}
function meter(id, x, y, w, h, signal, max, vertical) {
    return { id, type: 'meter', class: 'content', z: 2, x, y, w, h, signal, min: 0, max, segments: 52, gap: 2,
        colors: ['accent', 'accent', 'hot'], at: [0.72, 0.9], trackColor: 'track', vertical: !!vertical };
}
function arc(id, x, y, size, signal, max, color, start, sweep, width) {
    return { id, type: 'arc', class: 'content', z: 2, x, y, w: size, h: size, signal, min: 0, max, color,
        start: start === undefined ? 225 : start, sweep: sweep === undefined ? 270 : sweep, width: width || 8 };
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
        text('gear_label', x, y + h + 10, w, 24, 'GEAR', 'r_label', 'dim')];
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
        w.push(commonMode(1235, 392, 230));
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
        w.push(...commonSpeed(600, 240, 680, 140, 'n_speed'));
        w.push(...commonGear(1325, 276, 250, 110));
        w.push(text('gear_mode', 1260, 435, 380, 30, '{{mode}}', 'r_label', 'dim'));
        w.push(meter('speed_line', 550, 477, 815, 8, 'speed', 260));
        w.push(text('range', 700, 535, 520, 34, 'RANGE  {{range}} {{u:dist}}', 'r_label', 'dim'));
        break;
    case 'hybrid':
        w.push(text('hybrid_label', 600, 120, 720, 32, 'PLUG-IN HYBRID', 'r_label', 'accent'));
        w.push(...commonSpeed(660, 194, 560, 140, 'n_speed'));
        w.push(...commonGear(1385, 263, 180, 90));
        w.push(meter('speed_line', 590, 395, 740, 7, 'speed', 240));
        w.push(fill('battery_track', 660, 470, 600, 4, 'track'));
        w.push(meter('battery', 660, 470, 600, 4, 'hvSoc', 100));
        w.push(text('battery_label', 660, 496, 280, 28, 'HIGH-VOLTAGE BATTERY', 'r_label', 'dim', 'left'));
        w.push(text('battery_value', 1015, 488, 245, 44, '{{hvSoc}}%', 'c_val', 'accent', 'right'));
        w.push(commonMode(730, 566, 460));
        break;
    case 'digital':
        w.push(fill('frame_top', 520, 160, 880, 2, 'line'));
        w.push(fill('frame_bottom', 520, 560, 880, 2, 'line'));
        w.push(text('display_label', 650, 185, 620, 26, 'SPEED', 'r_label', 'accent'));
        w.push(...commonSpeed(600, 220, 720, 155, 'n_speed'));
        w.push(text('gear_caption', 760, 420, 200, 24, 'SELECTOR', 'r_label', 'dim'));
        w.push(...commonGear(760, 450, 200, 72));
        w.push(text('time', 530, 580, 240, 26, '{{time}}', 'r_label', 'dim', 'left'));
        w.push(text('mode', 850, 580, 300, 25, '{{mode}}', 'r_label', 'dim'));
        w.push(text('ambient', 1150, 580, 240, 26, '{{ambient}}°', 'r_label', 'dim', 'right'));
        break;
    case 'touring':
        w.push(box('speed_well', 500, 145, 600, 390, true));
        w.push(text('speed_label', 560, 195, 480, 26, 'CURRENT SPEED', 'r_label', 'dim'));
        w.push(...commonSpeed(545, 235, 510, 145, 'n_speed'));
        w.push(...commonGear(1190, 220, 200, 90));
        w.push(commonMode(1150, 360, 280));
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
        w.push(text('gear_label', 590, 305, 170, 24, 'GEAR', 'r_label', 'dim', 'left'));
        w.push(...commonSpeed(780, 220, 560, 135, 'c_speed'));
        w.push(commonMode(800, 405, 520));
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
        w.push(text('mode', 700, 574, 520, 27, '{{mode}}', 'r_label', 'dim'));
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
    case 'halo':
        // Original three-zone hybrid composition: the large speed ring is the visual anchor;
        // the two smaller rings show optional battery charge and estimated driving range.
        w.push(arc('speed_ring', 680, 62, 560, 'speed', 260, 'accent', 225, 270, 10));
        w.push(arc('battery_ring', 432, 240, 192, 'hvSoc', 100, 'accent', 225, 270, 7));
        w.push(arc('range_ring', 1296, 240, 192, 'range', 600, 'accent', 225, 270, 7));
        w.push(...commonSpeed(765, 235, 390, 132, 'n_speed'));
        w.push(...commonGear(850, 405, 220, 80));
        w.push(text('speed_zero', 751, 428, 65, 26, '0', 'r_label', 'dim'));
        w.push(text('speed_60', 780, 187, 65, 26, '60', 'r_label', 'dim'));
        w.push(text('speed_120', 927, 124, 72, 26, '120', 'r_label', 'dim'));
        w.push(text('speed_180', 1075, 187, 72, 26, '180', 'r_label', 'dim'));
        w.push(text('speed_240', 1104, 428, 72, 26, '240', 'r_label', 'dim'));
        w.push(text('battery_label', 442, 300, 172, 24, 'BATTERY', 'r_label', 'dim'));
        w.push(text('battery_value', 442, 328, 172, 54, '{{hvSoc}}%', 'c_val', 'fg'));
        w.push(text('range_label', 1306, 300, 172, 24, 'RANGE', 'r_label', 'dim'));
        w.push(text('range_value', 1306, 328, 172, 54, '{{range}}', 'c_val', 'fg'));
        w.push(text('range_unit', 1306, 392, 172, 22, '{{u:dist}}', 'r_label', 'dim'));
        w.push(commonMode(785, 548, 350));
        break;
    case 'apex':
        // Sport look: a wide, open speed arc around the central speed and selector, with restrained side readouts.
        w.push(arc('speed_arc_outer', 650, 45, 620, 'speed', 260, 'accent', 220, 280, 11));
        w.push(arc('speed_arc_inner', 682, 77, 556, 'speed', 260, 'line', 220, 280, 2));
        w.push(...commonSpeed(770, 220, 380, 128, 'n_speed'));
        w.push(text('sport_gear', 855, 400, 210, 82, '{{gearnum}}', 'n_gear', 'accent'));
        w.push(text('sport_mode', 800, 500, 320, 28, '{{mode}}', 'r_label', 'dim'));
        w.push(text('sport_left_label', 390, 270, 250, 26, 'TOTAL RANGE', 'r_label', 'dim', 'right'));
        w.push(text('sport_left_value', 390, 303, 250, 48, '{{range}} {{u:dist}}', 'c_val', 'fg', 'right'));
        w.push(text('sport_right_label', 1280, 270, 250, 26, 'BATTERY', 'r_label', 'dim', 'left'));
        w.push(text('sport_right_value', 1280, 303, 250, 48, '{{hvSoc}}%', 'c_val', 'fg', 'left'));
        w.push(meter('sport_battery', 1285, 374, 220, 8, 'hvSoc', 100));
        break;
    case 'roadline':
        // Wide geometric face: separate the primary speed lane from optional trip/energy details.
        w.push(fill('roadline_top', 470, 132, 980, 3, 'accent'));
        w.push(fill('roadline_left_edge', 470, 132, 3, 392, 'line'));
        w.push(fill('roadline_right_edge', 1447, 132, 3, 392, 'line'));
        w.push(fill('roadline_lower_left', 470, 520, 305, 3, 'line'));
        w.push(fill('roadline_lower_right', 1145, 520, 305, 3, 'line'));
        w.push(meter('roadline_speed', 560, 174, 800, 8, 'speed', 260));
        w.push(text('roadline_label', 575, 210, 770, 24, 'X5  ·  DRIVER DISPLAY', 'r_label', 'dim'));
        w.push(...commonSpeed(610, 242, 700, 140, 'n_speed'));
        w.push(...commonGear(835, 432, 250, 86));
        w.push(text('roadline_range_label', 515, 548, 250, 22, 'RANGE', 'r_label', 'dim', 'left'));
        w.push(text('roadline_range', 515, 577, 250, 40, '{{range}} {{u:dist}}', 'c_val', 'fg', 'left'));
        w.push(text('roadline_battery_label', 1165, 548, 250, 22, 'BATTERY', 'r_label', 'dim', 'right'));
        w.push(text('roadline_battery', 1165, 577, 250, 40, '{{hvSoc}}%', 'c_val', 'fg', 'right'));
        w.push(meter('roadline_battery_bar', 1165, 622, 250, 6, 'hvSoc', 100));
        break;
    case 'vantage':
        // A plug-in hybrid sport face: opposed RPM and speed arcs frame the live gear and speed.
        // Static segmented tracks use the image path; the shaders above them only paint live values.
        // This keeps the dials visible at zero and if an effect layer is unavailable on a given MGU build.
        w.push({ id: 'vantage_arc_tracks', type: 'arcTrack', class: 'content', z: 1, x: 480, y: 105, w: 960, h: 440,
            color: 'arcTrack', arcs: [
                { cx: 220, cy: 220, r: 211, width: 16, start: 180, sweep: 180, segments: 40, gap: 1, color: '#a33655' },
                { cx: 740, cy: 220, r: 211, width: 16, start: 0, sweep: 180, segments: 40, gap: 1, color: '#157a9d' },
            ], conn: 1 });
        // Dynamic values use atlas text, avoiding dependence on image text layers on the cluster.
        w.push(Object.assign(arc('vantage_rpm', 480, 105, 440, 'rpm', 7000, 'hot', 180, 180, 16), { trackColor: [0, 0, 0, 0] }));
        w.push(Object.assign(arc('vantage_speed', 1000, 105, 440, 'speed', 260, 'accent', 0, 180, 16), { trackColor: [0, 0, 0, 0] }));
        w.push(meter('vantage_battery_bar', 225, 408, 180, 7, 'hvSoc', 100));
        w.push(text('vantage_rpm_title', 405, 350, 145, 28, 'RPM x1000', 'r_label', 'dim', 'right'));
        w.push(text('vantage_rpm_2', 556, 416, 50, 26, '2', 'r_label', 'dim'));
        w.push(text('vantage_rpm_4', 525, 311, 50, 26, '4', 'r_label', 'dim'));
        w.push(text('vantage_rpm_6', 554, 223, 50, 26, '6', 'r_label', 'dim'));
        w.push(text('vantage_rpm_7', 678, 162, 50, 26, '7', 'r_label', 'dim'));
        w.push(text('vantage_speed_0', 1207, 163, 64, 26, '0', 'r_label', 'dim'));
        w.push(text('vantage_speed_60', 1315, 231, 64, 26, '60', 'r_label', 'dim'));
        w.push(text('vantage_speed_120', 1334, 311, 72, 26, '120', 'r_label', 'dim'));
        w.push(text('vantage_speed_180', 1300, 407, 72, 26, '180', 'r_label', 'dim'));
        w.push(text('vantage_speed_240', 1204, 461, 72, 26, '240', 'r_label', 'dim'));
        w.push(text('vantage_battery_label', 225, 265, 180, 25, 'BATTERY', 'r_label', 'dim'));
        w.push(atlasText('vantage_battery_value', 315, 325, '{{hvSoc}}', 'c_val', 'fg', 4));
        w.push(text('vantage_battery_unit', 315, 362, 50, 25, '%', 'r_label', 'dim'));
        w.push(text('vantage_range_label', 1490, 265, 240, 25, 'TOTAL RANGE', 'r_label', 'dim'));
        w.push(atlasText('vantage_range_value', 1610, 325, '{{range}}', 'c_val', 'fg', 5));
        w.push(text('vantage_range_unit', 1610, 362, 75, 25, '{{u:distLc}}', 'r_label', 'dim'));
        w.push(atlasText('vantage_gear', 960, 286, '{{gear}}', 'n_gear', 'accent', 4));
        w.push(atlasText('vantage_speed_value', 960, 389, '{{speed}}', 'c_speed', 'fg', 3));
        w.push(text('vantage_speed_unit', 835, 454, 250, 28, '{{u:speedLc}}', 'r_label', 'dim'));
        w.push(atlasText('vantage_mode', 960, 525, '{{mode}}', 'r_label', 'accent', 18));
        break;
    }
    // cluster-render caps each client connection at eight layers. Keep the two
    // isolated side readouts on a second socket so the Vantage centre stays whole.
    if (d.kind === 'vantage') {
        const tracks = w.find((item) => item.id === 'vantage_arc_tracks');
        if (tracks) tracks.conn = 1;
        for (const id of ['vantage_battery_value', 'vantage_range_value']) {
            const widget = w.find((item) => item.id === id);
            if (widget) widget.conn = 1;
        }
    }
    // Roadline's text sheets sit above its frame and speed bar. A second socket
    // keeps those sheets together while the eight effect layers stay on socket 1.
    if (d.kind === 'roadline') w.filter((item) => item.type === 'text').forEach((item) => { item.conn = 1; });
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
    case 'halo':
        cv.arc(444, 177, 98, 107, 225, 495, '#29333f'); cv.arc(444, 177, 98, 107, 225, 423, accent);
        cv.arc(239, 177, 35, 42, 225, 495, '#29333f'); cv.arc(239, 177, 35, 42, 225, 448, accent);
        cv.arc(649, 177, 35, 42, 225, 495, '#29333f'); cv.arc(649, 177, 35, 42, 225, 405, accent);
        t('128', 444, 177, 62, fg, 'center', 'num'); t('km/h', 444, 199, 15, accent);
        t('D', 444, 231, 28, accent, 'center', 'num'); t('BATTERY', 239, 171, 10, dim); t('72%', 239, 190, 15, fg, 'center', 'num');
        t('RANGE', 649, 171, 10, dim); t('330', 649, 190, 15, fg, 'center', 'num');
        break;
    case 'apex':
        cv.arc(444, 174, 112, 122, 220, 500, '#26313d'); cv.arc(444, 174, 112, 122, 220, 430, accent);
        cv.arc(444, 174, 98, 100, 220, 500, '#29333f'); cv.arc(444, 174, 98, 100, 220, 420, '#68788c');
        t('128', 444, 164, 65, fg, 'center', 'num'); t('km/h', 444, 185, 15, accent); t('D', 444, 223, 27, accent, 'center', 'num');
        t('TOTAL RANGE', 232, 180, 11, dim); t('330 km', 232, 200, 16, fg, 'center', 'num');
        t('BATTERY', 657, 180, 11, dim); t('72%', 657, 200, 16, fg, 'center', 'num');
        break;
    case 'roadline':
        f(195, 91, 498, 3, accent); f(195, 91, 3, 134, line); f(693, 91, 3, 134, line);
        for (let i = 0; i < 16; i++) f(240 + i * 25, 111, 16, 4, i < 10 ? accent : line);
        t('128', 444, 175, 73, fg, 'center', 'num'); t('km/h', 444, 197, 15, accent); t('D', 444, 227, 28, fg, 'center', 'num');
        f(195, 251, 190, 2, line); f(503, 251, 190, 2, line);
        t('RANGE 330 km', 290, 270, 15, dim); t('BATTERY 72%', 598, 270, 15, dim);
        break;
    case 'vantage':
        for (const [cx, start, track] of [[340, 180, '#a33655'], [548, 0, '#157a9d']]) {
            for (let i = 0; i < 28; i++) {
                const step = 180 / 28, gap = 1.2;
                cv.arc(cx, 163, 93, 101, start + i * step + gap / 2, start + (i + 1) * step - gap / 2, track, { round: true });
            }
        }
        cv.arc(340, 163, 93, 101, 180, 290, '#ff6578');
        cv.arc(548, 163, 93, 101, 0, 90, accent);
        f(104, 247, 112, 4, line); f(104, 247, 86, 4, accent);
        t('BATTERY', 160, 188, 11, dim); t('72%', 160, 219, 27, fg, 'center', 'num');
        t('TOTAL RANGE', 728, 188, 11, dim); t('330 km', 728, 219, 22, fg, 'center', 'num');
        t('2', 275, 200, 12, dim); t('4', 265, 159, 12, dim); t('6', 325, 122, 12, dim); t('7', 340, 88, 12, dim);
        t('0', 548, 88, 12, dim); t('60', 609, 119, 12, dim); t('120', 623, 159, 12, dim); t('180', 611, 203, 12, dim); t('240', 548, 238, 12, dim);
        t('D3', 444, 151, 42, accent, 'center', 'num'); t('128', 444, 203, 55, fg, 'center', 'num'); t('km/h', 444, 228, 14, dim);
        t('HYBRID SPORT', 444, 271, 13, accent);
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
app.version = '1.3.8';
app.screens[0].title = 'X5 Driver Display';
app.screens[0].buttons = [];
const layouts = [['off', "BMW's original display"], ...designs.map((d) => [d.id, d.name])];
const migrateDefaults = new Set(['hudLayout', 'byMode', 'inComfort', 'inSport', 'inEco', 'inHybrid', 'inElectric', 'keepStrip', 'autoStart', 'demo']);
for (const setting of app.settings) {
    if (migrateDefaults.has(setting.key)) setting.reset = 1;
    if (['hudLayout', 'inComfort', 'inSport', 'inEco', 'inHybrid', 'inElectric'].includes(setting.key)) {
        setting.options = ['inHybrid', 'inElectric'].includes(setting.key)
            ? [['same', 'Same as the drive-mode design'], ...layouts]
            : layouts;
    }
    if (setting.key === 'hudLayout') { setting.label = 'Driver display design'; setting.default = 'x5_vantage'; }
    if (setting.key === 'inComfort') setting.default = 'x5_roadline';
    if (setting.key === 'inSport') setting.default = 'x5_apex';
    if (setting.key === 'inEco') setting.default = 'x5_touring';
    if (setting.key === 'inHybrid') setting.default = 'x5_vantage';
    if (setting.key === 'inElectric') setting.default = 'x5_halo';
    if (setting.key === 'autoStart') setting.default = false;
    if (setting.key === 'keepStrip') setting.default = false;
    if (setting.key === 'demo') { setting.default = 'off'; setting.label = 'Demo data (preview only)'; }
}
fs.writeFileSync(APP_FILE, JSON.stringify(app, null, 2) + '\n');

console.log('Generated ' + designs.length + ' original X5 dashboard layouts and previews.');
