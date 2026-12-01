'use strict';

// Compact vector previews for the three BMW M-inspired X5 cluster layouts.
const ACCENT = {
    x5_apex: '#4fb4ff',
    x5_halo: '#377dff',
    x5_vantage: '#0099e0',
};
const FG = '#f4f7fb', DIM = '#9aa8bb', TRACK = '#455161', RED = '#e82e38';
const MSTRIPE = ['#4fb4ff', '#3057c9', RED];

function draw(cv, name, x, y, w, h) {
    const s = Math.min(w / 888, h / 333), ox = x + (w - 888 * s) / 2, oy = y + (h - 333 * s) / 2;
    const X = (v) => ox + v * s, Y = (v) => oy + v * s, A = ACCENT[name] || '#4fb4ff';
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
        text(label, cx, cy - 29, Math.max(10, r * 0.22), DIM, 'center', 'bold');
        text(value, cx, cy + 12, Math.max(17, r * 0.40), FG, 'center', 'bold');
    };
    const speed = (cx, cy, px) => {
        text('128', cx, cy, px, FG, 'center', 'bold');
        text('km/h', cx, cy + px * 0.38, Math.max(12, px * 0.19), DIM);
    };
    const logo = (tx, ty) => {
        MSTRIPE.forEach((c, i) => line(tx + i * 8, ty + 10, tx + i * 8 + 7, ty - 2, 5, c));
        text('M POWER', tx + 42, ty + 7, 14, FG, 'left', 'bold');
    };

    // A clean black instrument field with a restrained M tricolour wordmark.
    cv.fillRect(X(40), Y(32), Math.max(2, 3 * s), Math.max(10, 20 * s), A);
    line(58, 50, 830, 50, 1.4, '#ffffff30');
    text('X5 DRIVER DISPLAY', 810, 43, 11, A, 'right');
    text('5:34 PM', 810, 82, 17, FG, 'right', 'bold');
    logo(78, 70);

    if (name === 'x5_apex') {
        // M Power: speed at centre, rev arc around it, compact hybrid dials on the wings.
        arc(444, 188, 111, 225, 270, 0.83, A, 11);
        cv.arc(X(444), Y(188), 105.5 * s, 116.5 * s, 430, 495, RED, { round: true });
        dial(180, 195, 43, 'BATTERY', '72%', A);
        dial(708, 195, 43, 'RANGE', '330', A);
        text('ENGINE RPM', 444, 111, 11, DIM, 'center', 'bold');
        text('4200', 444, 135, 17, FG, 'center', 'bold');
        speed(444, 193, 55);
        text('D', 444, 239, 27, A, 'center', 'bold');
        text('COMFORT', 444, 264, 11, DIM);
        text('ENGINE  92°', 300, 306, 12, FG); text('OIL  88°', 588, 306, 12, FG);
    } else if (name === 'x5_halo') {
        // M Track: two clear, independent gauges; the center remains reserved for Waze.
        dial(300, 174, 81, 'SPEED', '128', A, 0.7);
        arc(588, 174, 81, 225, 270, 0.67, RED, 10);
        text('ENGINE RPM', 588, 163, 10, DIM, 'center', 'bold');
        text('4200', 588, 191, 22, FG, 'center', 'bold');
        dial(110, 183, 38, 'BATTERY', '72%', A); dial(778, 183, 38, 'RANGE', '330', A);
        text('D', 444, 244, 31, A, 'center', 'bold'); text('COMFORT', 444, 270, 11, DIM);
        text('ENGINE  92°', 300, 306, 12, FG); text('OIL  88°', 588, 306, 12, FG);
    } else if (name === 'x5_vantage') {
        // M Hybrid: Waze has a reserved central window; speed and gear sit below it.
        dial(163, 178, 48, 'BATTERY', '72%', A); dial(725, 178, 48, 'RANGE', '330', A);
        cv.strokeRoundRect(X(300), Y(80), 288 * s, 116 * s, 16 * s, Math.max(1, 2 * s), '#657488');
        cv.fillRect(X(310), Y(90), 268 * s, 96 * s, '#070b10');
        cv.polyline([[335, 164], [375, 139], [409, 149], [450, 116], [492, 132], [550, 101]].map((p) => [X(p[0]), Y(p[1])]), Math.max(2, 5 * s), '#82c9f3');
        cv.polyline([[355, 98], [390, 127], [382, 155], [411, 180]].map((p) => [X(p[0]), Y(p[1])]), Math.max(1, 3 * s), '#4e7187');
        speed(444, 232, 48); text('D', 444, 282, 23, A, 'center', 'bold');
        text('ENGINE  92°  ·  OIL  88°', 444, 312, 11, FG);
    } else {
        speed(444, 160, 64); text('D', 444, 230, 32, A, 'center', 'bold');
    }
    return true;
}

module.exports = { draw };
