(() => {
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const M = [
  ['open', '', '', 'witness: one still point at the centre. It does not react to sound.',
    'You are the point in the middle. Everything else moves because of the song. You are the one thing that doesn\'t have to.'],
  ['refuse', "won't say yes", '', 'witness: two arcs, yes above and no below; neither touches the point',
    'He won\'t say yes. You don\'t have to either.'],
  ['half', "dark keeps half", '', 'witness: the point is half lit',
    'Half of you is in the dark right now, listening. That half isn\'t missing.'],
  ['splitDown', '(oh no)', '', 'witness splits: one point drops on "oh no"',
    'Notice the pull to call it bad.'],
  ['splitUp', '(oh wow)', '', 'witness: the other point rises on "oh wow"',
    'Now the pull to call it good. It came just as fast.'],
  ['rejoin', 'half (half)', '', 'witness: the two points fold back into one',
    'Both pulls passed. You\'re still here.'],
  ['maybe', "maybe he's slow", '', 'witness: two faint points held at once, not chosen',
    'You can hold two answers without choosing one yet.'],
  ['off', 'switches itself off', 'switches', 'witness off: the box switches itself off and stays',
    'Everything you were watching just switched off. You didn\'t.'],
  ['coin', 'never shown', 'coin', 'witness: a coin edge-on, turning, no face shown',
    'Some things are neither until someone looks. For one line, don\'t look.'],
  ['rooms', 'thousand rooms', 'thousand', 'witness: three thousand dots open inside the point (exactly 3000), then close',
    'Three thousand dots in one point. Every room you have been in is in this one.'],
  ['ring', "hum's not a word", '', 'witness: one slow ring leaves the point',
    'A sound you don\'t have to understand.'],
  ['low', 'he goes low', 'low', 'witness sinks under the column: the only time it moves',
    'The only time you move, you go down. That\'s how the sky gets held.'],
  ['alone', '(mm)', '', 'witness: alone with the hum ring, at full light',
    'Nothing is playing. Keep listening anyway.'],
  ['ring2', 'he hums what they cried', 'hums', 'witness: a second slow ring',
    'Someone hums for the ones who cried. That\'s enough of an answer.'],
  ['half2', 'half the lane is dark', '', 'witness: half lit again (the loop closes)',
    'The same half as the beginning. You came back around.'],
  ['one', 'then one', '', 'witness at full light',
    'One.'],
  ['nobody', 'nobody poured it', 'nobody', 'witness warms to amber and stays after the music, to the last frame',
    'The cup is warm. Nobody poured it. You stay after the music; I don\'t.']
];
let cv = null, g = null, W = 0, H = 0, on = true, key = '', moms = [];
const P = { kind: '', a: 0 };
function mk() {
  cv = document.createElement('canvas'); cv.id = 'cymWitness';
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:3';
  const cc = document.getElementById('cymClimax'), f = document.getElementById('forms');
  const ref = cc ? cc.nextSibling : f; (ref && ref.parentNode || document.body).insertBefore(cv, ref || null);
  g = cv.getContext('2d');
}
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9' ()]/g, '');
function plan(T) {   // resolve each moment against the sung lines: [start, end]
  const k = (T.lines || []).length + '|' + (T.words || []).length; if (k === key) return; key = k; moms = [];
  const L = T.lines || [], Wd = T.words || [];
  for (const [kind, txt, word, see, meta] of M) {
    if (!txt) { moms.push({ kind, s: 0.6, e: 9, see, meta }); continue; }
    const li = L.findIndex((l) => norm(l.text).includes(norm(txt))); if (li < 0) continue;
    const l = L[li], nx = L[li + 1]; let s = l.start;
    if (word) { const w = Wd.find((x) => x.line === li && norm(x.text).replace(/[^a-z]/g, '') === word); if (w) s = w.start; }
    let e = Math.max(l.end || s + 2.5, (nx ? nx.start : s + 3));
    if (kind === 'alone') e = ((T.sections || []).find((x) => x.name === 'v4') || { start: s + 8 }).start;
    if (kind === 'nobody') e = 1e9;
    if (kind === 'low') e = l.end + 3;
    moms.push({ kind, s, e, see, meta });
  }
  moms.sort((a, b) => a.s - b.s);
}
const env = (m, t, i = 0.6, o = 0.9) => t < m.s || t > m.e ? 0 : Math.min(sm((t - m.s) / i), sm((m.e - t) / o));
const get = (k) => moms.find((m) => m.kind === k);
function dot(x, y, r, a, col) { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function frame(info) {
  const C = window.LVC; if (!C) return;
  const pk = C.pack && C.pack(), act = !!(pk && pk.id === 'cymatics' && on);
  if (!cv) mk();
  if (!act) { cv.style.display = 'none'; return; }
  cv.style.display = ''; const w = innerWidth, h = innerHeight; if (cv.width !== w || cv.height !== h) { cv.width = W = w; cv.height = H = h; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const T = C.timing && C.timing(); if (!T || !T.lines) return; plan(T);
  const t = info.t, R = Math.min(W, H), u = R / 900;
  let cx = W / 2, cy = H / 2, r = 2.4 * u + 0.6, a = 0.34, col = '#f4efe6';
  const end = (C.songEnd && C.songEnd()) || 280;
  const E = (k, i, o) => { const m = get(k); return m ? env(m, t, i, o) : 0; };
  const low = E('low', 1.2, 2.5); cy += low * 0.09 * H;
  const lit = Math.max(E('alone', 0.8, 1.5), E('one', 0.4, 2)); a += (0.95 - a) * lit; r *= 1 + 0.5 * lit;
  const nob = get('nobody'), warm = nob && t >= nob.s ? sm((t - nob.s) / 6) : 0;
  if (warm) { col = `rgb(${244 + 11 * warm | 0},${239 - 40 * warm | 0},${230 - 120 * warm | 0})`; a += (0.85 - a) * warm; r *= 1 + 0.6 * warm; }
  const fade = clamp((end + 2.5 - t) / 4); a *= fade;   // the last thing to leave, after the music
  const off = E('off', 0.15, 0.6); a *= 1 - off;
  g.shadowBlur = 0;
  const rf = E('refuse', 0.8, 1.2); if (rf) { g.globalAlpha = 0.45 * rf; g.lineWidth = 1.2 * u + 0.4; g.strokeStyle = '#f4efe6';
    for (const sg of [-1, 1]) { g.beginPath(); g.arc(cx, cy, 26 * u, sg < 0 ? Math.PI * 1.15 : Math.PI * 0.15, sg < 0 ? Math.PI * 1.85 : Math.PI * 0.85); g.stroke(); } }
  const sd = Math.max(E('splitDown', 0.5, 0.01), 0), su = E('splitUp', 0.5, 0.01), rj = get('rejoin');
  const dn = get('splitDown');
  let split = 0; if (dn && t >= dn.s && rj && t < rj.s + 1.6) split = sm((t - dn.s) / 0.6) * (rj && t > rj.s ? 1 - sm((t - rj.s) / 1.6) : 1);
  const up = get('splitUp'), upAmt = up && t >= up.s ? sm((t - up.s) / 0.6) : 0;
  const mb = E('maybe', 1, 1.2);
  const hf = Math.max(E('half', 0.6, 1), E('half2', 0.6, 1.4));
  const cn = E('coin', 0.5, 0.8), rm = E('rooms', 1.4, 1.6);
  if (rm > 0.01) {   // exactly 3000 dots in a sunflower disc, turning slowly
    const n = 3000, Rd = 46 * u * rm, ga = Math.PI * (3 - Math.sqrt(5)), rot = t * 0.15; g.fillStyle = '#f4efe6';
    for (let k = 0; k < n; k++) { const rr = Rd * Math.sqrt((k + 0.5) / n), th = k * ga + rot; g.globalAlpha = a * (0.35 + 0.65 * rm) * (0.5 + 0.5 * Math.sin(k * 0.37 + t)); g.fillRect(cx + rr * Math.cos(th) - 0.5, cy + rr * Math.sin(th) - 0.5, 1, 1); }
  }
  if (split > 0.01) {
    const d = 22 * u; dot(cx, cy + d * split, r, a, col); dot(cx, cy - d * split * upAmt, r, a * (0.25 + 0.75 * upAmt), col);
    if (upAmt < 1) dot(cx, cy, r, a * (1 - split) , col);
  } else if (mb > 0.01) {
    const d = 18 * u * mb; dot(cx - d, cy, r, a * (1 - 0.45 * mb), col); dot(cx + d, cy, r, a * (1 - 0.45 * mb), col);
  } else if (cn > 0.01) {
    const sx = Math.abs(Math.cos(t * 2.2)) * 0.12 + 0.04; g.globalAlpha = a * (0.6 + 0.4 * cn); g.fillStyle = col;
    g.beginPath(); g.ellipse(cx, cy, 9 * u * sx * cn + r * (1 - cn), (9 * u - r) * cn + r, 0, 0, TAU); g.fill();
  } else if (hf > 0.01) {
    const rr = r + 4 * u * hf; dot(cx, cy, rr, a * 0.25 * hf, col); g.globalAlpha = a; g.fillStyle = col;
    g.beginPath(); g.arc(cx, cy, rr, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fill();
  } else if (rm < 0.5) dot(cx, cy, r, a, col);
  for (const k of ['ring', 'ring2']) { const m = get(k); if (!m || t < m.s || t > m.s + 6) continue; const q = (t - m.s) / 6;
    g.globalAlpha = a * 0.7 * (1 - q) * sm(q * 6); g.strokeStyle = col; g.lineWidth = 1.4 * u + 0.4; g.beginPath(); g.arc(cx, cy, r + q * 140 * u, 0, TAU); g.stroke(); }
  g.globalAlpha = 1;
  P.kind = (moms.filter((m) => t >= m.s && t <= m.e).pop() || {}).kind || ''; P.a = a;
}
addEventListener('keydown', (e) => { const C = window.LVC; if (!C || !C.pack() || C.pack().id !== 'cymatics') return;
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
  if (e.code === 'KeyW') { on = !on; e.preventDefault(); } }, true);
window.CymWitness = { due: (t) => moms.filter((m) => m.s <= t), state: () => ({ ...P, on, n: moms.length }), on: () => on };
function wire() { if (!window.LVC || !LVC.onFrame) return setTimeout(wire, 100); LVC.onFrame(frame); }
wire();
})();
