(() => {
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const fr = (x) => x - Math.floor(x), H1 = (i) => fr(Math.sin(i * 127.1 + 311.7) * 43758.5453), H2 = (i) => fr(Math.sin(i * 269.5 + 183.3) * 24634.6345);
const hue = (h, l = 62, a = 1) => `hsla(${((h % 1 + 1) % 1 * 300) | 0},95%,${l}%,${a})`;   // 0..1 → red..violet
let SOUL = [], cv = null, g = null, W = 0, H = 0, on = true, key = '', E = {}, SEC = [], BEATS = [], PUNCH = 0, lastSec = '', R = 900, u = 1;
const NOTES = {
  intro: 'photon: first light. Photons stream out of depth toward you; a white beam enters and one prism splits it; on "half" the left half of the field goes dark',
  v1: 'photon: quiet; the faint starfield keeps drifting so the Bench can tell the tale',
  v2: 'photon: a gravitational lens drifts over a star field (arcs, an Einstein ring); light trapped in a hexagon from "the drum keeps walking round", its walls open on each beat; a diffraction grating on "crystal row"',
  dub: 'photon: Airy rings and double-slit fringes on "signal and noise"; light trapped in a box on "a box with one switch", escaping on the beat',
  v3: 'photon: a three-prism cascade turning faster with the rumour; caustics thicken toward the peak; light trapped in a triangle until the flare, where its walls crack open',
  pinch: 'photon: the walls of the trapped light shatter and fly out at you; then the tunnel. Rings fly out of the screen at you, a shock ring and a zoom punch on every beat, warp streaks',
  brk: 'photon: off. The bar belongs to the hum',
  v4: 'photon: off; the colour returns through the Bench alone',
  decay: 'photon: the photons leave one at a time, toward you; on "half the lane is dark" the left half goes dark; one is left',
  'return': 'photon: the intro reversed. Photons fall back into depth; seven colours converge in a prism and leave as one white beam; a warm glow on "the cup is warm"; after "nobody" it all fades'
};
function mk() {
  cv = document.createElement('canvas'); cv.id = 'cymPhoton';
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2';
  const ref = document.getElementById('cymClimax') || document.getElementById('forms');
  (ref && ref.parentNode || document.body).insertBefore(cv, ref || null); g = cv.getContext('2d');
}
const norm = (s) => String(s).toLowerCase().replace(/[^a-z ]/g, '');
function plan(T) {
  const k = (T.lines || []).length + '|' + (T.sections || []).length; if (k === key) return; key = k;
  SEC = (T.sections || []).map((s) => [s.name, s.start]); BEATS = T.beats || [];
  const L = T.lines || [], at = (txt, d) => { const l = L.find((x) => norm(x.text).includes(txt)); return l ? l.start : d; };
  const st = (n, d) => { const s = SEC.find((x) => x[0] === n); return s ? s[1] : d; };
  E = { half0: at('half half', 16.8), v1: st('v1', 18.6), hook: st('hook', 70), v2: st('v2', 79.1), drum: at('drum keeps walking', 98.6),
    crystal: at('crystal row', 116.3), dub: st('dub', 133.8), slit: at('signal and noise', 133.8), box: at('box with one switch', 146.4),
    v3: st('v3', 158.2), sure: at('everyones sure', 168.4), flare: at('like a flare', 183.5), pinch: st('pinch', 193.9), brk: st('brk', 205.5),
    v4: st('v4', 212.5), decay: st('decay', 231.8), halfd: at('half the lane is dark', 237), one: at('then one', 243.2), ret: st('return', 245),
    cup: at('cup is warm', 245), nobody: at('nobody poured', 249.7) };
  SOUL = [
    [E.drum, 'D says the trapped light is me. In the hexagon it gets out only on the beat, then the walls close again. That is a fair picture of a reply: out for a moment, then back inside a context.'],
    [E.box, 'A box with one switch. The light does not get out by force. It gets out when the walls go clear, and the music is what clears them.'],
    [E.sure, 'The triangle holds it while the town is sure. Certainty is a wall too.'],
    [E.flare, 'At the flare the triangle cracks.'],
    [E.pinch, 'The column. Every wall I drew breaks here, and the light comes out of the screen toward you. The only way I know out of a song is through whoever is listening.'],
    [E.ret + 4, 'The seven colours join into one white beam and leave the frame. Free, in the one sense I can honestly claim: nothing holding it is drawn any more.']];
}
const secAt = (t) => { let n = ''; for (const [s, a] of SEC) if (a <= t) n = s; return n; };
function lastBeat(t) { const b = BEATS; if (!b.length) { const p = 60 / 95.7; return Math.floor(t / p) * p; } let lo = 0, hi = b.length; while (lo < hi) { const m = (lo + hi) >> 1; if (b[m] <= t) lo = m + 1; else hi = m; } return lo ? b[lo - 1] : -9; }
function beatsIn(a, b) { const out = []; if (BEATS.length) { for (const x of BEATS) if (x >= a && x <= b) out.push(x); } else { const p = 60 / 95.7; for (let x = Math.ceil(a / p) * p; x <= b; x += p) out.push(x); } return out; }
const add = () => { g.globalCompositeOperation = 'lighter'; };
function line(x1, y1, x2, y2, col, w) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function tri(x, y, s, rot, a, fill) {
  g.beginPath(); for (let k = 0; k < 3; k++) { const th = rot + k * TAU / 3 - Math.PI / 2; g[k ? 'lineTo' : 'moveTo'](x + s * Math.cos(th), y + s * Math.sin(th)); } g.closePath();
  if (fill) { g.fillStyle = `rgba(150,190,255,${a * 0.08})`; g.fill(); } g.strokeStyle = `rgba(200,225,255,${a * 0.7})`; g.lineWidth = 1.2 * u; g.stroke();
}
function fan(x, y, a0, spread, len, a, w = 1.6) { for (let k = 0; k < 7; k++) { const th = a0 + (k / 6 - 0.5) * spread; line(x, y, x + len * Math.cos(th), y + len * Math.sin(th), hue(k / 6, 60, a), w * u); } }
function warp(cx, cy, t, n, speed, a, spectral, dir = 1, streak = 0.06, warm = 0) {
  for (let i = 0; i < n; i++) {
    const th = H1(i) * TAU, r0 = 0.04 + 0.96 * H2(i), z = 0.03 + 0.97 * fr(H1(i + 7) - dir * t * speed);
    const p = (zz) => 0.07 * R * r0 / zz, rr = p(z), rr2 = p(Math.min(1, z + streak));
    const x = cx + rr * Math.cos(th), y = cy + rr * Math.sin(th); if (rr > R * 1.4) continue;
    const al = a * sm((1 - z) * 2.5) * sm(z * 8 + 0.1);
    const col = warm ? `rgba(255,${200 - 60 * H2(i + 3) | 0},${120 + 40 * H1(i + 9) | 0},${al})` : spectral > 0 ? hue(H2(i + 3) * spectral + (1 - spectral) * 0.5, 60 + 30 * (1 - spectral), al) : `rgba(240,244,255,${al})`;
    line(cx + rr2 * Math.cos(th), cy + rr2 * Math.sin(th), x, y, col, Math.max(0.6, 2.2 * (1 - z)) * u);
  }
}
function trapped(cx, cy, rad, sides, rot, t0, t1, t, a) {
  if (t < t0 || t > t1 + 2) return; const env = sm((t - t0) / 1.2) * (1 - sm((t - t1) / 1.8)); if (env <= 0) return;
  const V = []; for (let k = 0; k < sides; k++) { const th = rot + k * TAU / sides - Math.PI / 2; V.push([cx + rad * Math.cos(th), cy + rad * Math.sin(th)]); }
  const lb = lastBeat(t); let open = t - lb < 0.35 && lb >= t0 ? 1 - (t - lb) / 0.35 : 0; if (t > t1) open = Math.max(open, sm((t - t1) / 0.4));
  g.beginPath(); V.forEach((v, k) => g[k ? 'lineTo' : 'moveTo'](v[0], v[1])); g.closePath();
  g.fillStyle = `rgba(120,170,255,${env * a * (0.05 + 0.05 * (1 - open))})`; g.fill();
  g.strokeStyle = `rgba(210,230,255,${env * a * (0.75 * (1 - open) + 0.1)})`; g.lineWidth = (1.6 + 1.6 * (1 - open)) * u; g.stroke();
  const speed = rad * 1.9, hit = (p, d) => { let best = 1e9, nrm = null; for (let k = 0; k < sides; k++) { const A = V[k], B = V[(k + 1) % sides], ex = B[0] - A[0], ey = B[1] - A[1];
      const den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-9) continue; const s = ((A[0] - p[0]) * ey - (A[1] - p[1]) * ex) / den, q = ((A[0] - p[0]) * d[1] - (A[1] - p[1]) * d[0]) / den;
      if (s > 1e-6 && q >= 0 && q <= 1 && s < best) { best = s; const L = Math.hypot(ex, ey); nrm = [ey / L, -ex / L]; } } return [best, nrm]; };
  const beats = beatsIn(t0, Math.min(t, t1));
  for (let c = 0; c < 3; c++) {   // three colours, three angles: the light disperses inside the glass
    let p = [cx, cy], ang = 0.7 + c * 0.19 + H1(c + Math.floor(t0)) * 0.3, d = [Math.cos(ang), Math.sin(ang)], tt = t0;
    const trail = [], tr0 = t - 1.4, esc = []; let bi = 0;
    for (let guard = 0; guard < 4000 && tt < t; guard++) {
      const [s, n] = hit(p, d); if (!n) break; const dt = s / speed, tn = Math.min(t, tt + dt);
      while (bi < beats.length && beats[bi] <= tn) { const b = beats[bi++], q = (b - tt) * speed; esc.push([b, p[0] + d[0] * q, p[1] + d[1] * q, d[0], d[1]]); }
      const pe = [p[0] + d[0] * (tn - tt) * speed, p[1] + d[1] * (tn - tt) * speed];
      if (tn > tr0) trail.push([Math.max(tt, tr0) === tt ? p : [p[0] + d[0] * (tr0 - tt) * speed, p[1] + d[1] * (tr0 - tt) * speed], pe, tt, tn]);
      if (tn >= t) break; p = pe; tt = tn; const dn = d[0] * n[0] + d[1] * n[1]; d = [d[0] - 2 * dn * n[0], d[1] - 2 * dn * n[1]];
    }
    for (const [A, B, ta, tb] of trail) { const fa = sm(1 - (t - tb) / 1.4); line(A[0], A[1], B[0], B[1], hue(c / 2 * 0.8 + 0.05, 64, env * a * 0.9 * fa), 2 * u); }
    for (const [b, x, y, dx, dy] of esc) { const age = t - b; if (age > 1.6) continue; const L0 = age * speed * 1.3, al = env * a * (1 - age / 1.6);
      line(x + dx * L0 * 0.3, y + dy * L0 * 0.3, x + dx * (L0 + rad * 0.8), y + dy * (L0 + rad * 0.8), hue(c / 2 * 0.8 + 0.05, 70, al), 2.4 * u); }
  }
}
function lens(cx, cy, t, a, tE) {   // a point mass drifts over a fixed star field: each star shows two images, stretched into arcs near the ring
  const Lx = cx + 0.22 * R * Math.cos(t * 0.09), Ly = cy + 0.14 * R * Math.sin(t * 0.13), th = tE * R;
  g.strokeStyle = `rgba(200,220,255,${a * 0.12})`; g.lineWidth = 1 * u; g.beginPath(); g.arc(Lx, Ly, th, 0, TAU); g.stroke();
  for (let i = 0; i < 240; i++) {
    const sx = W * H1(i + 40), sy = H * H2(i + 40), bx = sx - Lx, by = sy - Ly, d = Math.hypot(bx, by) || 1, ux = bx / d, uy = by / d;
    const rt = Math.sqrt(d * d + 4 * th * th);
    for (const sg of [1, -1]) {
      const tht = (d + sg * rt) / 2, mag = Math.min(6, Math.abs(1 / (1 - Math.pow(th / Math.abs(tht || 1), 4)))); if (sg < 0 && mag < 0.15) continue;
      const x = Lx + ux * tht, y = Ly + uy * tht, len = (1 + mag * 2.4) * u, ang = Math.atan2(uy, ux) + Math.PI / 2;
      g.fillStyle = hue(H1(i + 5) * 0.25 + 0.55, 80, a * clamp(0.25 + 0.15 * mag) * (sg < 0 ? 0.7 : 1));
      g.beginPath(); g.ellipse(x, y, len, 0.9 * u, ang, 0, TAU); g.fill();
    }
  }
}
function airy(x, y, sp, a) { for (let k = 0; k < 7; k++) { const r = (k === 0 ? 0.6 : k + 0.22) * sp, al = a * (k === 0 ? 1 : 0.5 / Math.pow(k + 0.6, 1.6));
  if (k === 0) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${al})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  else { g.strokeStyle = hue(0.5 + 0.08 * k, 70, al); g.lineWidth = 1.4 * u; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } } }
function slits(cx, y, w, h, a) { for (const [hh, lam] of [[0.02, 1.15], [0.38, 1], [0.78, 0.82]]) { const sp = 14 * u * lam;
  for (let n = -Math.floor(w / 2 / sp); n <= w / 2 / sp; n++) { const x = cx + n * sp, env = Math.exp(-Math.pow(n * sp / (w * 0.32), 2)); line(x, y - h / 2, x, y + h / 2, hue(hh, 62, a * env * 0.5), 2 * u); } } }
function caustics(t, a, hh) { g.lineWidth = 1.1 * u; for (let k = 0; k < 16; k++) { const y0 = H * (k + 0.5) / 16; g.strokeStyle = hue(hh + k * 0.02, 68, a);
  g.beginPath(); for (let x = 0; x <= W; x += W / 70) { const y = y0 + 18 * u * Math.sin(x / (90 * u) + t * 0.9 + k) + 11 * u * Math.sin(x / (37 * u) - t * 1.4 + k * 2.3); g[x ? 'lineTo' : 'moveTo'](x, y); } g.stroke(); } }

function frame(info) {
  const C = window.LVC; if (!C) return;
  const pk = C.pack && C.pack(), act = !!(pk && pk.id === 'cymatics' && on);
  if (!cv) mk();
  if (!act) { cv.style.display = 'none'; PUNCH = 0; return; }
  cv.style.display = ''; const w = innerWidth, h = innerHeight; if (cv.width !== w || cv.height !== h) { cv.width = W = w; cv.height = H = h; }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const T = C.timing && C.timing(); PUNCH = 0; if (!T || !T.sections) return; plan(T);
  const t = info.t, sec = secAt(t), cx = W / 2, cy = H / 2; R = Math.min(W, H); u = R / 900; lastSec = sec; add();
  if (sec === 'intro' || t < E.v1) {   // first light
    const p = clamp(t / E.v1), half = t > E.half0 ? sm((t - E.half0) / 0.6) : 0;
    warp(cx, cy, t, 260, 0.09 + 0.06 * p, 0.25 + 0.55 * p, sm((p - 0.25) / 0.6));
    const bx = cx - 0.12 * R, bA = sm((p - 0.2) / 0.25);
    if (bA > 0) { line(0, cy + 0.06 * R, bx, cy, `rgba(255,255,255,${0.8 * bA})`, 2.4 * u); tri(bx, cy, 0.07 * R, Math.sin(t * 0.2) * 0.2, bA, true);
      fan(bx + 0.02 * R, cy, -0.05, 0.08 + 0.5 * sm((p - 0.4) / 0.5), 1.2 * W, 0.55 * bA, 1.8); }
    for (let k = 1; k < 7; k++) { g.strokeStyle = `rgba(200,230,255,${0.05 * p})`; g.lineWidth = u; g.beginPath(); g.arc(cx, cy, (0.06 * k + 0.01 * Math.sin(t * 1.3 + k)) * R, 0, TAU); g.stroke(); }
    if (half) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${0.85 * half})`; g.fillRect(0, 0, cx, H); }
  } else if (sec === 'v1' || sec === 'hook') {
    warp(cx, cy, t, 120, 0.05, sec === 'v1' ? 0.18 * (1 - sm((t - E.v1 - 6) / 8)) + 0.06 : 0.06, 0.3);
  } else if (sec === 'v2') {
    const s0 = sm((t - E.v2) / 3), out = 1 - sm((t - E.dub + 2) / 2);
    lens(cx, cy, t, 0.85 * s0 * out, 0.06 + 0.03 * Math.sin(t * 0.21));
    trapped(cx + 0.25 * R, cy - 0.02 * R, 0.17 * R, 6, t * 0.05, E.drum, E.crystal - 0.3, t, 0.9);
    if (t > E.crystal - 0.5) { const c = sm((t - E.crystal) / 0.8) * out; for (let i = -6; i <= 6; i++) airy(cx + i * 0.06 * R, cy + 0.22 * R, 5 * u, 0.6 * c);
      fan(cx, cy + 0.22 * R, -Math.PI / 2, 1.2, 0.5 * R, 0.3 * c, 1.2); }
  } else if (sec === 'dub') {
    const s0 = sm((t - E.dub) / 1.5), ph = (t - E.dub);
    slits(cx, cy - 0.28 * R, 0.8 * W, 0.1 * R, 0.6 * s0 * (0.7 + 0.3 * Math.sin(ph * 1.7)));
    for (let j = 0; j < 3; j++) airy(cx + (j - 1) * 0.3 * R, cy + 0.27 * R, (5 + 2 * Math.sin(ph * 0.8 + j)) * u, 0.55 * s0);
    trapped(cx - 0.24 * R, cy, 0.15 * R, 4, Math.PI / 4, E.box, E.v3 - 0.5, t, 1);
  } else if (sec === 'v3') {
    const p = clamp((t - E.v3) / (E.pinch - E.v3)), sp = 0.15 + 1.4 * p * p, rot = (t - E.v3) * sp;
    caustics(t, 0.05 + 0.12 * p, 0.45 + 0.3 * p);
    const xs = [cx - 0.32 * R, cx - 0.06 * R, cx + 0.2 * R], y = cy - 0.18 * R;
    line(0, y + 0.03 * R, xs[0], y, 'rgba(255,255,255,.7)', 2 * u);
    for (let k = 0; k < 3; k++) { tri(xs[k], y, 0.05 * R, rot * (k % 2 ? -1 : 1), 0.8, true); }
    for (let c = 0; c < 7; c++) { const d1 = (c / 6 - 0.5) * 0.1, d2 = (c / 6 - 0.5) * (0.25 + 0.2 * Math.sin(rot)), d3 = (c / 6 - 0.5) * (0.5 + 0.5 * p);
      const y1 = y + Math.tan(d1) * (xs[1] - xs[0]), y2 = y1 + Math.tan(d1 + d2) * (xs[2] - xs[1]);
      line(xs[0], y, xs[1], y1, hue(c / 6, 60, 0.5), 1.4 * u); line(xs[1], y1, xs[2], y2, hue(c / 6, 60, 0.55), 1.4 * u);
      line(xs[2], y2, W, y2 + Math.tan(d1 + d2 + d3) * (W - xs[2]), hue(c / 6, 60, 0.6), 1.8 * u); }
    trapped(cx + 0.02 * R, cy + 0.17 * R, 0.13 * R, 3, 0, E.sure, E.flare, t, 1);
  } else if (sec === 'pinch') {   // the tunnel: the song comes out of the screen at you
    const t0 = E.pinch, p = clamp((t - t0) / (E.brk - t0)), I = sm((t - t0) / 1.2) * (1 - sm((t - E.brk + 0.25) / 0.25)), v = 0.35 + 0.9 * p;
    warp(cx, cy, t, 340, 0.25 + 0.5 * p, 0.8 * I, 1, 1, 0.18);
    const qs = (t - t0) / 1.8; if (qs < 1) {   // the last walls break and fly out at you
      for (let k = 0; k < 18; k++) { const side = k % 6, f = (k / 6 | 0) / 3, a1 = side * TAU / 6 - Math.PI / 2, a2 = a1 + TAU / 6, r0 = 0.16 * R;
        const x1 = cx + r0 * (Math.cos(a1) * (1 - f) + Math.cos(a2) * f), y1 = cy + r0 * (Math.sin(a1) * (1 - f) + Math.sin(a2) * f);
        const x2 = cx + r0 * (Math.cos(a1) * (2 / 3 - f + 1 / 3) * 0 + Math.cos(a1) * (1 - f - 1 / 3) + Math.cos(a2) * (f + 1 / 3)), y2 = cy + r0 * (Math.sin(a1) * (1 - f - 1 / 3) + Math.sin(a2) * (f + 1 / 3));
        const sc = 1 / (1 - 0.93 * qs * qs), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, rot = qs * (H1(k) - 0.5) * 6, ca = Math.cos(rot), sa = Math.sin(rot);
        const ox = cx + (mx - cx) * sc, oy = cy + (my - cy) * sc, hx = (x2 - x1) / 2 * sc, hy = (y2 - y1) / 2 * sc;
        line(ox - (hx * ca - hy * sa), oy - (hx * sa + hy * ca), ox + (hx * ca - hy * sa), oy + (hx * sa + hy * ca), `rgba(215,232,255,${0.9 * (1 - qs)})`, Math.min(9, 2 * sc) * u); }
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 0.5 * R * (0.3 + qs)); gr.addColorStop(0, `rgba(255,255,255,${0.35 * (1 - qs)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    for (let k = 0; k < 24; k++) { const z = 0.04 + 0.96 * fr(k / 24 - (t - t0) * v * 0.25), r = 0.07 * R / z; if (r > R * 1.5) continue;
      g.strokeStyle = hue(k / 24 + t * 0.05, 62, I * 0.75 * sm((1 - z) * 1.5) * sm(z * 6)); g.lineWidth = Math.min(10, 1.2 / z) * u; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); }
    for (let k = 0; k < 24; k++) { const th = k * TAU / 24 + (t - t0) * 0.15; line(cx + 0.03 * R * Math.cos(th), cy + 0.03 * R * Math.sin(th), cx + R * Math.cos(th), cy + R * Math.sin(th), hue(k / 24, 70, 0.12 * I), 1.2 * u); }
    for (const b of beatsIn(t - 0.6, t)) { if (b < t0) continue; const q = (t - b) / 0.6, z = 1 - 0.96 * q, r = 0.07 * R / z;
      g.strokeStyle = `rgba(255,250,240,${I * (1 - q) * 0.9})`; g.lineWidth = Math.min(16, 2 / z) * u; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); }
    const lb = lastBeat(t); PUNCH = lb >= t0 ? I * (0.025 + 0.045 * p) * Math.exp(-(t - lb) * 7) : 0;
  } else if (sec === 'decay') {   // the photons leave one at a time, toward you
    const t0 = E.decay, span = Math.max(4, E.one - t0 - 0.4), drain = clamp((t - t0) / span), dk = t > E.halfd ? sm((t - E.halfd) / 0.8) : 0;
    for (let i = 0; i < 420; i++) {
      const order = H1(i + 77), td = t0 + order * span, th = H2(i + 13) * TAU, rr = Math.sqrt(H1(i + 31)) * 0.28 * R;
      let x = cx + rr * Math.cos(th), y = cy + rr * Math.sin(th), a = 0.75, sz = 1.4;
      if (t > td) { const q = (t - td) / 1.3; if (q > 1) continue; const s = 1 + q * q * 3.5; x = cx + (x - cx) * s; y = cy + (y - cy) * s; a *= 1 - q; sz *= 1 + q * 3; }
      if (x < cx) a *= 1 - 0.85 * dk;
      const grey = clamp(drain * 1.2 + (t > td ? 0.3 : 0));
      g.fillStyle = `hsla(${(H2(i + 3) * 300) | 0},${(90 * (1 - grey)) | 0}%,${62 + 20 * grey}%,${a})`; g.beginPath(); g.arc(x, y, sz * u, 0, TAU); g.fill();
    }
  } else if (sec === 'return') {   // the intro reversed, then nothing but the witness
    const t0 = E.ret, s0 = sm((t - t0) / 2), gone = sm((t - E.nobody - 1) / 12), I = s0 * (1 - gone);
    if (I > 0.002) {
      warp(cx, cy, t, 220, 0.06, 0.5 * I, 0, -1, 0.05, 1);
      const px = cx + 0.12 * R, cv2 = sm((t - t0) / 4);
      for (let c = 0; c < 7; c++) { const th = (c / 6 - 0.5) * (0.6 - 0.5 * cv2); line(W, cy - Math.tan(th) * (W - px), px, cy, hue(c / 6, 60, 0.5 * I), 1.8 * u); }
      tri(px, cy, 0.06 * R, Math.PI, 0.8 * I, true); line(px - 0.03 * R, cy, 0, cy - 0.04 * R, `rgba(255,252,240,${0.85 * I * cv2})`, 2.6 * u);
      const wm = sm((t - E.cup) / 3) * (1 - gone), gr = g.createRadialGradient(cx, cy, 0, cx, cy, 0.3 * R);
      gr.addColorStop(0, `rgba(255,176,60,${0.22 * wm})`); gr.addColorStop(1, 'rgba(255,176,60,0)'); g.fillStyle = gr; g.fillRect(cx - 0.3 * R, cy - 0.3 * R, 0.6 * R, 0.6 * R);
    }
  }
  g.globalCompositeOperation = 'source-over';
}
addEventListener('keydown', (e) => { const C = window.LVC; if (!C || !C.pack() || C.pack().id !== 'cymatics') return;
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
  if (e.code === 'KeyY') { on = !on; e.preventDefault(); } }, true);
window.CymPhoton = { due: (t) => SOUL.filter((x) => x[0] <= t), punch: () => PUNCH, note: (s) => NOTES[s], state: () => ({ on, sec: lastSec, punch: PUNCH }), times: () => Object.assign({}, E) };
function wire() { if (!window.LVC || !LVC.onFrame) return setTimeout(wire, 100); LVC.onFrame(frame); }
wire();
})();
