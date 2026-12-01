'use strict';

// Compact vector previews for the three current X5 cluster layouts. Keep these
// aligned with apps/x5_cluster_themes/design/generate.js: the MGU Store canvas
// cannot draw the embedded bitmap previews used by the HUD preview path.
const ACCENT = {
    x5_apex: '#ff4e72',
    x5_halo: '#40dcff',
    x5_vantage: '#a4fa65',
};
const FG = '#f4f7fb', DIM = '#8493a6', TRACK = '#536273', HOT = '#ff4e72';

function draw(cv, name, x, y, w, h) {
    const s = Math.min(w / 888, h / 333), ox = x + (w - 888 * s) / 2, oy = y + (h - 333 * s) / 2;
    const X = (v) => ox + v * s, Y = (v) => oy + v * s, A = ACCENT[name] || '#5aa2ff';
    const text = (str, tx, ty, px, c, align, font) => cv.text(str, X(tx), Y(ty), Math.max(7, px * s), c || FG,
        { align: align || 'center', font: font || 'label', literal: true });
    const line = (x1, y1, x2, y2, width, c) => cv.line(X(x1), Y(y1), X(x2), Y(y2), Math.max(1, width * s), c);
    const arc = (cx, cy, r, start, sweep, lit, c, width) => {
        const px = width || 8, r0 = Math.max(0, (r - px / 2) * s), r1 = (r + px / 2) * s;
        cv.arc(X(cx), Y(cy), r0, r1, start, start + sweep, TRACK, { round: true });
        if (lit > 0) cv.arc(X(cx), Y(cy), r0, r1, start, start + sweep * Math.min(1, lit), c || A, { round: true });
    };
    const dial = (cx, cy, r, label, value, c, progress) => {
        arc(cx, cy, r, 225, 270, progress == null ? 0.68 : progress, c || A, Math.max(5, r * 0.1));
        text(label, cx, cy - 8, Math.max(10, r * 0.25), DIM, 'center', 'bold');
        text(value, cx, cy + 14, Math.max(17, r * 0.46), FG, 'center', 'bold');
    };
    const speed = (cx, cy, px) => {
        text('128', cx, cy, px, FG, 'center', 'bold');
        text('km/h', cx, cy + px * 0.38, Math.max(12, px * 0.19), DIM);
    };

    // Small cluster header, separate from the actual gauges.
    cv.fillRect(X(40), Y(32), Math.max(2, 3 * s), Math.max(10, 20 * s), A);
    line(58, 50, 830, 50, 1.4, '#ffffff30');
    text('X5 DRIVER DISPLAY', 810, 43, 11, A, 'right');
    text('5:34 PM', 810, 82, 17, FG, 'right', 'bold');

    if (name === 'x5_apex') {
        // One speed dial in the centre, with two smaller information dials in the wings.
        arc(444, 175, 108, 225, 270, 0.72, A, 9);
        dial(180, 180, 43, 'BATTERY', '72%', A);
        dial(708, 180, 43, 'RANGE', '330', A);
        speed(444, 170, 58);
        text('D', 444, 232, 27, A, 'center', 'bold');
        text('COMFORT', 444, 258, 12, DIM);
        text('ENGINE  92°', 300, 300, 13, FG);
        text('OIL  88°', 588, 300, 13, FG);
    } else if (name === 'x5_halo') {
        // Two clear, independent circles: speed on the left and engine RPM on the right.
        dial(300, 174, 81, 'SPEED', '128', A, 0.7);
        arc(588, 174, 81, 225, 270, 0.62, HOT, 9);
        text('ENGINE RPM', 588, 164, 10, DIM, 'center', 'bold');
        text('4200', 588, 193, 22, FG, 'center', 'bold');
        dial(110, 183, 38, 'BATTERY', '72%', A);
        dial(778, 183, 38, 'RANGE', '330', A);
        text('D', 444, 179, 35, A, 'center', 'bold');
        text('COMFORT', 444, 204, 11, DIM);
        text('ENGINE  92°', 320, 300, 12, FG);
        text('OIL  88°', 565, 300, 12, FG);
    } else if (name === 'x5_vantage') {
        // The middle is reserved for navigation, with the speed display underneath it.
        dial(163, 178, 48, 'BATTERY', '72%', A);
        dial(725, 178, 48, 'RANGE', '330', A);
        cv.strokeRoundRect(X(300), Y(80), 288 * s, 137 * s, 16 * s, Math.max(1, 2 * s), '#526072');
        cv.fillRect(X(310), Y(90), 268 * s, 117 * s, '#070b10');
        cv.polyline([[335, 185], [375, 158], [412, 168], [450, 130], [490, 144], [550, 111]].map((p) => [X(p[0]), Y(p[1])]), Math.max(2, 5 * s), '#82c9f3');
        cv.polyline([[355, 96], [390, 134], [382, 167], [411, 199]].map((p) => [X(p[0]), Y(p[1])]), Math.max(1, 3 * s), '#4e7187');
        text('WAZE MAP WINDOW', 444, 155, 12, '#d4e1e9', 'center', 'bold');
        speed(444, 253, 48);
        text('D', 444, 297, 22, A, 'center', 'bold');
        text('ENGINE  92°', 190, 238, 12, FG);
        text('OIL  88°', 700, 238, 12, FG);
    } else {
        speed(444, 160, 64);
        text('D', 444, 230, 32, A, 'center', 'bold');
    }
    return true;
}

module.exports = { draw };
