(() => {
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const nrm = (x) => String(x).toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
const envIO = (a, rise, dur, fall) => (a < 0 ? 0 : sm(a, 0, rise) * (1 - sm(a, dur, dur + fall)));

let R = null, rKey = null;   // resolved story, rebuilt when the timing or the pack changes

function sectionsOf(timing, dur) {
  const s = (timing.sections || []).slice().sort((a, b) => a.start - b.start);
  return s.map((x, i) => ({ name: x.name, start: x.start, end: i + 1 < s.length ? s[i + 1].start : dur }));
}
function resolve(def, timing) {
  const dur = timing.duration || (timing.events && timing.events.cut) || 280;
  const secs = sectionsOf(timing, dur), words = timing.words || [], toks = words.map((w) => nrm(w.text)), beats = timing.beats || [];
  const S = { shapes: [], extras: [], ev: { burst: [], flash: [], gap: [], val: [], hum: [], col: [], ghost: [], obs: [], pulse: [] }, log: [], found: 0, total: 0, beats, secs, dur, missed: [] };
  const lastT = {};
  const nextBeat = (t) => { for (let i = 0; i < beats.length; i++) if (beats[i] >= t - 0.001) return beats[i] - t < 0.75 ? beats[i] : t; return t; };
  for (const r of def.rows) {
    const sec = secs.find((s) => s.name === r[0]); if (!sec) continue;
    const s0 = sec.start, s1 = sec.end, ph = r[1] ? r[1].split(' ') : [], from = Math.max(s0, lastT[r[0]] || s0);
    let t = null, heard = false;
    if (ph.length) {
      for (let a = 0; a + ph.length <= toks.length; a++) {
        if (words[a].start < from) continue; if (words[a].start >= s1) break;
        let ok = true; for (let b = 0; b < ph.length; b++) if (toks[a + b] !== ph[b]) { ok = false; break; }
        if (ok) { t = words[a].start; heard = true; break; }
      }
      S.total++; if (heard) S.found++; else S.missed.push(r[1]);
      if (t === null) t = Math.max(from + 0.05, s0 + r[2] * (s1 - s0));
    } else t = s0;
    lastT[r[0]] = t;
    const fx = r[3], dv = (v, d) => (v === 'sec' ? Math.max(0.5, s1 - t) : v === undefined ? d : v);
    if (fx.shape) S.shapes.push({ t: nextBeat(t), name: fx.shape, why: fx.why });
    if (fx.extra !== undefined) S.extras.push({ t, name: fx.extra === '-' ? null : fx.extra, why: fx.why });
    if (fx.burst) S.ev.burst.push({ t, k: fx.burst });
    if (fx.flash) S.ev.flash.push({ t, k: fx.flash });
    if (fx.gap !== undefined) S.ev.gap.push({ t, k: fx.gap, dur: dv(fx.dur, 3), rise: fx.rise || 0.5 });
    if (fx.val) S.ev.val.push({ t, v: fx.val, dur: dv(fx.vd, 3) });
    if (fx.hum) S.ev.hum.push({ t, dur: dv(fx.hum, 8) });
    if (fx.column) S.ev.col.push({ t, dur: dv(fx.column, 6) });
    if (fx.ghost) S.ev.ghost.push({ t, dur: dv(fx.ghost, 5) });
    if (fx.obs) S.ev.obs.push({ t, dur: dv(fx.obs, 5) });
    if (fx.pulses) S.ev.pulse.push({ t, k: fx.pulses, dur: dv(fx.pd, 6) });
    S.log.push({ t, txt: (heard || !ph.length ? '' : '(timed by fraction) ') + fx.why, heard: heard || !ph.length });
  }
  const by = (a, b) => a.t - b.t; S.shapes.sort(by); S.extras.sort(by); S.log.sort(by);
  return S;
}
function ensure(pack, timing) {
  if (!pack || !pack.tale || !timing || !timing.words) return null;
  const k = pack.id + '|' + (timing.words.length) + '|' + (timing.sections || []).length;
  if (R && rKey === k) return R;
  rKey = k; R = resolve(pack.tale, timing); R.def = pack.tale; R.id = pack.id;
  return R;
}
const energyAt = (S, def, t) => { const sc = S.secs.find((s) => t >= s.start && t < s.end); const e = sc && def.energy && def.energy[sc.name]; return e ? lerp(e[0], e[1], (t - sc.start) / Math.max(0.001, sc.end - sc.start)) : 0; };

function fxAt(S, t) {
  const ev = S.ev, bt = S.beats, fx = { burst: 0, flash: 0, gap: 0, val: 0, hum: 0, col: 0, ghost: 0, obs: 0, rings: [] };
  const rings = []; let a, e;
  const hit = (tt, k) => { a = t - tt; if (a >= 0 && a < 3) { e = k * Math.exp(-a / 0.42); if (e > fx.burst) fx.burst = e; if (k >= 0.4 && a < 2.6) rings.push({ tt, k, age: a }); } };
  ev.burst.forEach((b) => hit(b.t, b.k));
  ev.pulse.forEach((p) => { if (t < p.t || t >= p.t + p.dur + 0.5) return; let lo = 0, hi = bt.length; while (lo < hi) { const m = (lo + hi) >> 1; if (bt[m] <= t) lo = m + 1; else hi = m; } const b = bt[lo - 1]; if (b !== undefined && b >= p.t && b < p.t + p.dur) hit(b, p.k); });
  ev.flash.forEach((f) => { a = t - f.t; if (a >= 0 && a < 1.2) { e = f.k * Math.min(1, a / 0.04) * Math.exp(-a / 0.22); if (e > fx.flash) fx.flash = e; } });
  ev.gap.forEach((g) => { e = g.k * envIO(t - g.t, g.rise, g.dur, 1.2); if (e > fx.gap) fx.gap = e; });
  ev.val.forEach((v) => { fx.val += v.v * envIO(t - v.t, 0.4, v.dur, 1); }); fx.val = clamp(fx.val, -1, 1);
  ev.hum.forEach((h) => { e = envIO(t - h.t, 1.5, h.dur, 2); if (e > fx.hum) fx.hum = e; });
  ev.col.forEach((h) => { e = envIO(t - h.t, 0.8, h.dur, 0.4); if (e > fx.col) fx.col = e; });
  ev.ghost.forEach((h) => { e = envIO(t - h.t, 0.3, h.dur, 2.5); if (e > fx.ghost) fx.ghost = e; });
  ev.obs.forEach((h) => { e = envIO(t - h.t, 0.4, h.dur, 1); if (e > fx.obs) fx.obs = e; });
  rings.sort((x, y) => x.age - y.age); fx.rings = rings.slice(0, 4);
  return fx;
}
const last = (arr, t) => { let r = null; for (let i = 0; i < arr.length && arr[i].t <= t; i++) r = arr[i]; return r; };

const state = { on: false, t: 0, burst: 0, flash: 0, gap: 0, val: 0, hum: 0, col: 0, ghost: 0, obs: 0, E: 0, shape: null, extra: null, why: '', chapter: '', rings: [] };
let E = 0, lastT = -9, lastExtra = undefined, prevFlash = 0, prevGap = 0, logN = 0;
const events = [];   // moments for the consoles, newest last: { t, txt }

function frame(info) {
  const C = window.LVC; if (!C) return;
  const pack = C.pack(), S = ensure(pack, C.timing());
  if (!S) { if (state.on) { state.on = false; state.burst = state.flash = state.gap = 0; if (lastExtra !== undefined && window.VizForms) VizForms.setManual([]); lastExtra = undefined; } return; }
  const t = info.t, dt = info.dt || 1 / 60, seeked = Math.abs(t - lastT) > 1.5 || dt > 0.25;
  const fx = fxAt(S, t), en = energyAt(S, S.def, t);
  E = seeked ? en : E + (en - E) * (1 - Math.exp(-dt / 0.7));
  const sh = last(S.shapes, t), ex = last(S.extras, t), sec = S.secs.find((s) => t >= s.start && t < s.end);
  Object.assign(state, fx, { on: true, t, E, shape: sh ? sh.name : null, extra: ex ? ex.name : null, why: ex ? ex.why : sh ? sh.why : '', chapter: sec ? (S.def.chapn && S.def.chapn[sec.name] || '') + ' · ' + (S.def.chap && S.def.chap[sec.name] || sec.name) : '' });
  if (seeked) { logN = 0; while (logN < S.log.length && S.log[logN].t <= t) logN++; events.length = 0; }
  else while (logN < S.log.length && S.log[logN].t <= t) { events.push({ t: S.log[logN].t, txt: S.log[logN].txt }); if (events.length > 200) events.shift(); logN++; }
  const want = state.extra, map = !S.def.noExtras && S.def.extraMap && S.def.extraMap[want];   // noExtras: the pack draws the fields itself (layers/prismbench.js)
  if (want !== lastExtra && window.VizForms) { lastExtra = want; VizForms.setManual(map ? [{ key: 'tale-' + want, cfg: map, t0: t }] : []); }
  if (window.VizGL && VizGL.event && !seeked) {
    if (fx.flash > 0.45 && prevFlash <= 0.45) VizGL.event('flash', 1);
    if (fx.gap > 0.95 && prevGap <= 0.95) VizGL.event('void', 0.7);
  }
  prevFlash = fx.flash; prevGap = fx.gap; lastT = t;
}
window.VizTale = {
  state, events: () => events, story: () => R, at: (t) => (R ? Object.assign({ E: energyAt(R, R.def, t) }, fxAt(R, t)) : null),
  summary: () => R && { found: R.found, total: R.total, missed: R.missed, rows: R.def.rows.length },
};
function wire() { if (!window.LVC || !LVC.onFrame) return setTimeout(wire, 100); LVC.onFrame(frame); }
wire();
})();
