'use strict';

// Tiny vector previews for the cluster chooser. The Store's native canvas renderer
// accepts vector operations but not the embedded bitmap images used by previews.js.
const ACCENT = {
    x5_essence: '#64d7ff', x5_horizon: '#d9e8f5', x5_pulse: '#68e0b0', x5_split: '#bda7ff',
    x5_hybrid: '#57d6c8', x5_digital: '#f2c875', x5_touring: '#77afff', x5_vector: '#ff9865',
    x5_night: '#ffb454', x5_precision: '#ff5f6d', x5_halo: '#69d8ff', x5_apex: '#ff6578',
    x5_roadline: '#5abaff', x5_vantage: '#6ad9e8',
};
const FG = '#f4f7fb', DIM = '#8493a6', TRACK = '#536273', RED = '#ff5967';

function draw(cv, name, x, y, w, h) {
    const s = Math.min(w / 888, h / 333), ox = x + (w - 888 * s) / 2, oy = y + (h - 333 * s) / 2;
    const X = (v) => ox + v * s, Y = (v) => oy + v * s, A = ACCENT[name] || '#5aa2ff';
    const line = (x1, y1, x2, y2, width, c) => cv.line(X(x1), Y(y1), X(x2), Y(y2), Math.max(1, width * s), c);
    const bar = (bx, by, bw, bh, f, c) => {
        cv.roundRect(X(bx), Y(by), bw * s, bh * s, Math.max(1, bh * s / 2), TRACK);
        if (f > 0) cv.roundRect(X(bx), Y(by), Math.max(bh * s, bw * s * f), bh * s, Math.max(1, bh * s / 2), c || A);
    };
    const text = (str, tx, ty, px, c, align, font) => cv.text(str, X(tx), Y(ty), Math.max(7, px * s), c || FG,
        { align: align || 'center', font: font || 'label', literal: true });
    const arc = (cx, cy, r, start, sweep, lit, c, width) => {
        const r0 = Math.max(0, (r - (width || 8) / 2) * s), r1 = (r + (width || 8) / 2) * s;
        cv.arc(X(cx), Y(cy), r0, r1, start, start + sweep, TRACK, { round: true });
        if (lit > 0) cv.arc(X(cx), Y(cy), r0, r1, start, start + sweep * Math.min(1, lit), c || A, { round: true });
    };
    const speed = (cx, cy, px) => { text('128', cx, cy, px, FG, 'center', 'bold'); text('km/h', cx, cy + px * 0.38, Math.max(12, px * 0.19), A); };
    const gear = (cx, cy, str, px) => text(str || 'D', cx, cy, px, A, 'center', 'bold');

    // Header line and tiny LEDs make the preview read as a cluster, even in the small cards.
    cv.fillRect(X(40), Y(32), 3 * s, 20 * s, A);
    line(58, 50, 830, 50, 1.4, '#ffffff30');
    for (let i = 0; i < 9; i++) cv.circle(X(686 + i * 15), Y(40), Math.max(1, 2.5 * s), i > 6 ? RED : A);

    switch (name) {
    case 'x5_essence':
        text('BATTERY', 185, 137, 15, DIM); text('72%', 185, 188, 32, FG, 'center', 'bold');
        speed(444, 164, 79); gear(638, 169, 'D', 54); text('GEAR', 638, 198, 14, DIM);
        line(280, 238, 610, 238, 2, TRACK); line(280, 238, 500, 238, 3, A); text('HYBRID', 444, 276, 16, DIM);
        break;
    case 'x5_horizon':
        line(493, 87, 493, 245, 3, A); speed(360, 165, 76); gear(636, 160, 'D', 58);
        text('RANGE', 636, 205, 15, DIM); text('330 km', 636, 232, 21, FG, 'center', 'bold');
        break;
    case 'x5_pulse':
        cv.strokeRoundRect(X(170), Y(78), 548 * s, 165 * s, 18 * s, Math.max(1, 2 * s), '#364453');
        bar(198, 220, 45, 6, 0.72); bar(645, 220, 45, 6, 0.52); speed(444, 158, 74);
        text('SPEED', 218, 254, 14, DIM); text('ENGINE', 668, 254, 14, DIM); gear(444, 278, 'D', 28);
        break;
    case 'x5_split':
        line(474, 88, 474, 247, 2, TRACK); line(202, 92, 716, 92, 3, A);
        text('VEHICLE SPEED', 338, 126, 14, DIM); speed(338, 178, 68); text('GEAR', 604, 145, 14, DIM); gear(604, 201, 'D', 64);
        break;
    case 'x5_hybrid':
        text('PLUG-IN HYBRID', 444, 90, 15, A, 'center', 'bold'); speed(365, 166, 72);
        arc(638, 174, 64, 0, 360, 0.72, A, 10); text('72%', 638, 184, 28, FG, 'center', 'bold');
        bar(250, 244, 388, 6, 0.70, A); text('BATTERY', 444, 278, 14, DIM);
        break;
    case 'x5_digital':
        text('128', 444, 184, 112, FG, 'center', 'bold'); text('km/h', 444, 218, 22, A);
        gear(444, 267, 'D', 34); bar(250, 296, 388, 5, 0.56, A);
        break;
    case 'x5_touring':
        text('TOTAL RANGE', 276, 126, 15, DIM); text('330', 276, 190, 68, FG, 'center', 'bold'); text('km', 276, 218, 17, DIM);
        speed(560, 165, 64); text('BATTERY 72%', 560, 250, 18, A);
        break;
    case 'x5_vector':
        cv.polyline([[180, 215], [250, 100], [405, 100], [444, 74], [483, 100], [638, 100], [708, 215]], Math.max(2, 4 * s), A);
        line(250, 215, 638, 215, 2, TRACK); speed(444, 158, 67); gear(444, 263, 'D', 30);
        break;
    case 'x5_night':
        arc(444, 203, 126, 225, 270, 0.65, A, 7); speed(444, 174, 65); gear(444, 247, 'D', 30);
        text('AMBER', 444, 283, 14, A);
        break;
    case 'x5_precision':
        arc(444, 184, 110, 220, 280, 0.54, A, 2); arc(444, 184, 82, 220, 280, 0.45, TRACK, 1.5);
        speed(444, 167, 58); text('PRECISE', 444, 263, 13, A);
        break;
    case 'x5_halo':
        arc(310, 170, 77, 0, 360, 0.7, A, 8); arc(578, 170, 77, 0, 360, 0.55, '#9ab7ff', 8);
        text('72%', 310, 180, 33, FG, 'center', 'bold'); speed(444, 166, 54); text('330 km', 578, 180, 25, FG, 'center', 'bold');
        break;
    case 'x5_apex':
        arc(370, 180, 104, 210, 280, 0.76, RED, 12); arc(518, 180, 104, 50, 280, 0.58, A, 12);
        speed(444, 165, 55); gear(444, 235, 'D', 32); text('SPORT', 444, 276, 14, RED);
        break;
    case 'x5_roadline':
        line(196, 91, 692, 91, 4, A); line(196, 91, 196, 226, 3, A); line(692, 91, 692, 226, 3, TRACK);
        for (let i = 0; i < 16; i++) cv.fillRect(X(236 + i * 25), Y(111), 16 * s, Math.max(2, 4 * s), i < 9 ? A : TRACK);
        speed(444, 166, 61); gear(444, 230, 'D', 31); text('RANGE 330 km', 444, 274, 15, DIM);
        break;
    case 'x5_vantage':
        arc(388, 163, 102, 90, 180, 0.64, RED, 10); arc(500, 163, 102, 270, 180, 0.5, A, 10);
        text('RPM', 235, 205, 14, DIM); text('SPEED', 653, 205, 14, DIM);
        gear(444, 144, 'D', 36); speed(444, 196, 50); text('BAT 72%  ·  RANGE 330 km', 444, 280, 15, DIM);
        break;
    default:
        speed(444, 160, 64); gear(444, 230, 'D', 32);
        break;
    }
    return true;
}

module.exports = { draw };
