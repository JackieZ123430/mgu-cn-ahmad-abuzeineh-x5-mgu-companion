'use strict';

const mgu = require('./kit/mgu');
const G = require('./kit/gauges');
const Car = require('./kit/car');
const { ReadOnlyDiag } = require('./kit/readonly-diag');
const { DidReader } = require('./kit/dids');
const { Journey } = require('./trip');
const { batteryView } = require('./battery-view');

const WIDTH = 1600;
const HEIGHT = 520;
const KM_PER_MILE = 1.609344;
const TABS = ['Drive', 'Journey', 'Hybrid'];
const BATTERY_POLL_MS = 60000;
const BATTERY_RETRY_MS = 5000;

function isNum(value) { return typeof value === 'number' && isFinite(value); }

function batteryCandidates(spec) {
    return spec && spec.config && spec.config.battery && Array.isArray(spec.config.battery.soc)
        ? spec.config.battery.soc : [];
}

function background(bg) {
    const journey = new Journey(bg.dataDir, bg.log);
    let visible = false;
    let stopAll = false;
    let busy = false;
    let reader = null;
    let diagInit = null;
    let pollTimer = null;
    let availabilityTimer = null;
    const diag = new ReadOnlyDiag(bg.signals, bg.log);
    const candidates = batteryCandidates(bg.spec);

    bg.signals.watch('de.bmw.infotainment.vehicle.Vehicle2', '1', {
        statusCarSpeed2: function (value) {
            const raw = value && value.speedVehicleCentreOfGravity;
            if (!isNum(raw) || raw === 65535) return;
            const kmh = raw * 0.015625;
            if (kmh >= 0 && kmh <= 400) journey.sample(kmh, Date.now(), false);
        }
    }, bg.log).then(function (state) {
        bg.log.info('trip speed signal ' + (state.error ? 'error: ' + state.error : 'subscribed'));
    }).catch(function (error) { bg.log.warn('trip speed signal: ' + error); });

    const idleTimer = setInterval(function () { journey.tick(Date.now()); }, 5000);
    if (idleTimer.unref) idleTimer.unref();

    async function ensureReader() {
        if (!diagInit) diagInit = diag.init();
        await diagInit;
        if (!reader) reader = new DidReader(diag, { ecu: 7 });
    }

    async function readBattery() {
        if (!visible || stopAll || busy || !candidates.length) return;
        busy = true;
        try {
            await ensureReader();
            if (!visible || stopAll) return;
            if (!diag.available) {
                if (!availabilityTimer) {
                    availabilityTimer = setTimeout(function () {
                        availabilityTimer = null;
                        readBattery();
                    }, BATTERY_RETRY_MS);
                }
                return;
            }
            const soc = await reader.value('soc', candidates);
            if (isNum(soc) && !stopAll) journey.setSoc(soc, Date.now());
        } catch (error) {
            bg.log.warn('read-only battery status: ' + (error && error.message || error));
        } finally { busy = false; }
    }

    function stopPolling() {
        if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
        }
        if (availabilityTimer) {
            clearTimeout(availabilityTimer);
            availabilityTimer = null;
        }
    }

    function startPolling() {
        if (!visible || stopAll || pollTimer) return;
        pollTimer = setInterval(readBattery, BATTERY_POLL_MS);
        if (pollTimer.unref) pollTimer.unref();
    }

    function setVisible(on) {
        visible = !!on;
        if (visible && !stopAll) {
            startPolling();
            readBattery();
        } else {
            stopPolling();
            diag.cancel();
        }
    }

    if (typeof bg.onPanic === 'function') bg.onPanic(function (on) {
        stopAll = !!on;
        if (stopAll) {
            stopPolling();
            diag.cancel();
        } else if (visible) {
            startPolling();
            readBattery();
        }
    });

    return {
        journey: journey,
        setVisible: setVisible,
        stop: function () {
            setVisible(false);
            clearInterval(idleTimer);
        }
    };
}

function displaySpeed(kmh, mph) {
    return isNum(kmh) ? (mph ? kmh / KM_PER_MILE : kmh) : null;
}

function speedText(kmh, mph) {
    const value = displaySpeed(kmh, mph);
    return isNum(value) ? String(Math.round(value)) : '--';
}

function formatDuration(seconds) {
    if (!isNum(seconds)) return '--';
    const whole = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(whole / 3600), minutes = Math.floor((whole % 3600) / 60);
    return hours ? hours + 'h ' + String(minutes).padStart(2, '0') + 'm' : minutes + ' min';
}

function formatDistance(km, mph) {
    if (!isNum(km)) return '--';
    const value = mph ? km / KM_PER_MILE : km;
    return value < 10 ? value.toFixed(2) : value.toFixed(1);
}

function card(cv, t, x, y, w, h, title, value, unit, color) {
    cv.roundRect(x, y, w, h, 12, t.panelTop);
    cv.strokeRoundRect(x, y, w, h, 12, 1.5, t.panelEdge);
    cv.text(title.toUpperCase(), x + 22, y + 32, 17, t.dim, { font: 'bold', spacing: 1.2 });
    const shown = String(value);
    const font = /[A-Za-z]/.test(shown) ? 'bold' : 'num';
    cv.text(shown, x + 22, y + Math.min(h - 20, 102), 48, color || t.text, { font: font });
    if (unit) cv.text(unit, x + w - 22, y + Math.min(h - 20, 102), 20, t.dim, { align: 'right' });
}

function speedDial(cv, t, speed, mph, maxKmh, style) {
    const value = displaySpeed(speed, mph);
    const max = mph ? maxKmh / KM_PER_MILE : maxKmh;
    const unit = mph ? 'mph' : 'km/h';
    if (style === 'needle') {
        G.needle(cv, t, 385, 285, 185, {
            value: value, min: 0, max: max, ticks: 12, label: 'SPEED', unit: unit
        });
        return;
    }
    if (style === 'digital') {
        cv.roundRect(86, 102, 598, 314, 22, t.panelTop);
        cv.strokeRoundRect(86, 102, 598, 314, 22, 1.5, t.panelEdge);
        cv.text(speedText(speed, mph), 385, 273, 150, isNum(value) ? t.text : t.dim, { align: 'center', font: 'num' });
        cv.text(unit.toUpperCase(), 385, 310, 24, t.dim, { align: 'center', font: 'bold', spacing: 1.5 });
        cv.roundRect(155, 356, 460, 15, 7, t.track);
        if (isNum(value) && max > 0) cv.roundRect(155, 356, Math.max(4, 460 * G.clamp(value / max, 0, 1)), 15, 7, t.accent2 || t.accent);
        cv.text('0', 155, 402, 18, t.dim);
        cv.text(String(Math.round(max)), 615, 402, 18, t.dim, { align: 'right' });
        return;
    }
    G.radial(cv, t, 385, 284, 184, {
        value: value, min: 0, max: max, ticks: 12, majorEvery: 2,
        label: 'SPEED', unit: unit, decimals: 0
    });
}

function tripStats(snapshot) {
    return snapshot.current || { distanceKm: 0, movingSec: 0, maxSpeedKmh: null, socStart: null, socEnd: null };
}

function renderDrive(cv, t, speed, mph, maxSpeed, style, snapshot) {
    G.panel(cv, t, 28, 56, 708, 438, 'Speed');
    G.panel(cv, t, 760, 56, 812, 438, 'Drive at a glance');
    speedDial(cv, t, speed, mph, maxSpeed, style);
    const trip = tripStats(snapshot);
    const battery = batteryView(snapshot);
    const colW = 365;
    card(cv, t, 790, 104, colW, 164, 'This drive', formatDistance(trip.distanceKm, mph), mph ? 'mi' : 'km', t.accent2);
    card(cv, t, 1174, 104, colW, 164, 'Moving time', formatDuration(trip.movingSec), '', t.text);
    card(cv, t, 790, 286, colW, 164, 'Top speed', speedText(trip.maxSpeedKmh, mph), mph ? 'mph' : 'km/h', t.text);
    card(cv, t, 1174, 286, colW, 164, 'Battery', isNum(battery.soc) ? battery.soc.toFixed(0) : '--', '%', t.accent2);
    cv.text(snapshot.current ? 'Trip data is stored on this head unit.' : 'Trip starts after movement is confirmed.', 790, 478, 17, t.dim);
}

function renderJourney(cv, t, mph, snapshot) {
    G.panel(cv, t, 28, 56, 760, 438, 'Current journey');
    G.panel(cv, t, 810, 56, 762, 438, 'Recent journeys');
    const trip = tripStats(snapshot);
    card(cv, t, 62, 112, 324, 146, 'Distance', formatDistance(trip.distanceKm, mph), mph ? 'mi' : 'km', t.accent2);
    card(cv, t, 414, 112, 324, 146, 'Moving time', formatDuration(trip.movingSec), '', t.text);
    card(cv, t, 62, 278, 324, 146, 'Top speed', speedText(trip.maxSpeedKmh, mph), mph ? 'mph' : 'km/h', t.text);
    let chargeChange = '--';
    if (isNum(trip.socStart) && isNum(trip.socEnd)) {
        const delta = trip.socEnd - trip.socStart;
        chargeChange = (delta > 0 ? '+' : '') + delta.toFixed(1) + ' %';
    }
    card(cv, t, 414, 278, 324, 146, 'Battery change', chargeChange, '', t.accent2);
    const recent = snapshot.recent.slice(0, 4);
    if (!recent.length) cv.text('Completed drives appear here after 10 minutes parked.', 844, 145, 22, t.dim);
    recent.forEach(function (item, index) {
        const y = 128 + index * 78;
        if (index) cv.fillRect(844, y - 24, 690, 1, t.panelEdge);
        cv.text('DRIVE ' + String(index + 1).padStart(2, '0'), 846, y, 16, t.dim, { font: 'bold', spacing: 1.2 });
        cv.text(formatDistance(item.distanceKm, mph) + (mph ? ' mi' : ' km'), 846, y + 35, 27, t.text, { font: 'num' });
        cv.text(formatDuration(item.movingSec) + '  ·  TOP ' + speedText(item.maxSpeedKmh, mph) + (mph ? ' mph' : ' km/h'), 1090, y + 32, 19, t.dim);
    });
    cv.text('Last 10 drives stay on the unit; no route or location is saved.', 844, 476, 17, t.dim);
}

function renderHybrid(cv, t, mph, snapshot) {
    G.panel(cv, t, 28, 56, 708, 438, 'Hybrid battery');
    G.panel(cv, t, 760, 56, 812, 438, 'This drive');
    const battery = batteryView(snapshot);
    G.ring(cv, t, 382, 276, 168, {
        value: battery.soc, min: 0, max: 100, unit: '%', decimals: 0,
        color: 'accent2', thick: 18, size: 86
    });
    cv.text(battery.status.toUpperCase(), 382, 480, 17, battery.soc !== null ? t.ok : t.dim, { align: 'center', font: 'bold', spacing: 1.1 });
    const trip = tripStats(snapshot);
    let delta = '--';
    if (isNum(trip.socStart) && isNum(trip.socEnd)) {
        const d = trip.socEnd - trip.socStart;
        delta = (d > 0 ? '+' : '') + d.toFixed(1) + ' %';
    }
    card(cv, t, 790, 112, 350, 164, 'Start of drive', isNum(trip.socStart) ? trip.socStart.toFixed(1) : '--', '%', t.text);
    card(cv, t, 1164, 112, 350, 164, 'Net change', delta, '', t.accent2);
    card(cv, t, 790, 294, 350, 164, 'Data age', battery.ageSec === null ? '--' : battery.ageSec + ' s', '', t.text);
    card(cv, t, 1164, 294, 350, 164, 'Drive distance', formatDistance(trip.distanceKm, mph), mph ? 'mi' : 'km', t.text);
    cv.text('Read-only battery query, only while this screen is open.', 790, 480, 17, t.dim);
}

mgu.run({
    background: background,
    async start(ctx) {
        const ui = ctx.ui, settings = ctx.settings, log = ctx.log;
        const car = new Car(ctx, ['speed']);
        const backend = ctx.background || { journey: new Journey(ctx.dataDir, log), setVisible: function () {} };
        let page = 0;

        function go(index) {
            page = (index + TABS.length) % TABS.length;
            return render();
        }

        function render() {
            const theme = ctx.theme();
            const cv = ctx.canvas(WIDTH, HEIGHT).clear(theme.bg);
            const vehicle = car.data();
            const rawSpeed = vehicle && isNum(vehicle.speed) ? vehicle.speed : null;
            const speed = G.hold('x5_drive_speed', rawSpeed, 200);
            const mph = settings.get('speedUnit') === 'mph';
            const maxSpeed = Number(settings.get('maxSpeed')) || 260;
            const snapshot = backend.journey.snapshot();
            G.frame(cv, theme, TABS, page, [vehicle && vehicle.demo && { text: 'DEMO', color: 'warn' }]);

            if (page === 0) renderDrive(cv, theme, speed, mph, maxSpeed, settings.get('speedStyle'), snapshot);
            else if (page === 1) renderJourney(cv, theme, mph, snapshot);
            else renderHybrid(cv, theme, mph, snapshot);
            return ui.image('MAIN_GFX', cv);
        }

        ui.onClick('BTN_PAGE', function () { return go(page + 1); });
        ui.onClick('BTN_PREV', function () { return go(page - 1); });
        ctx.onTab(function (index) { if (index !== page) return go(index); });
        ui.onVisible(function (name, on) { if (name === 'MAIN') backend.setVisible(on); });
        if (ui.isVisible('MAIN')) backend.setVisible(true);

        ctx.loop('MAIN', 10, render);
        render().then(function () { log.info('first frame drawn'); }).catch(function (error) { log.warn('first frame: ' + error); });
    }
});
