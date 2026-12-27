(() => {
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
let cv = null, g = null, W = 0, H = 0, on = true, lastT = -9;
const P = { rel: 0, void: 0, white: 0, ghost: 0, col: 0, hum: 0, section: '' };
function mk() {
  cv = document.createElement('canvas'); cv.id = 'cymClimax';
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2';
  const forms = document.getElementById('forms'); (forms && forms.parentNode || document.body).insertBefore(cv, forms || null);
  g = cv.getContext('2d');
  const st = document.createElement('style'); st.textContent = '#hud,#meters,#dock,#tune,#fx,#drop{z-index:6}'; document.head.appendChild(st);   // the tool\'s controls stay above the veil
}
function fit() { const w = innerWidth, h = innerHeight; if (cv.width !== w || cv.height !== h) { cv.width = W = w; cv.height = H = h; } }
function secAt(T, t) { let n = ''; for (const s of (T && T.sections) || []) if (s.start <= t) n = s.name; return n; }
function beatsNear(T, t) {   // { i, at(k) }: index of the last beat and the time of beat k (the timing's beats, or a grid at the song's bpm)
  const b = (T && T.beats) || [];
  if (b.length) { let lo = 0, hi = b.length; while (lo < hi) { const m = (lo + hi) >> 1; if (b[m] <= t) lo = m + 1; else hi = m; } return { i: lo - 1, at: (k) => b[k] }; }
  const per = 60 / ((T && T.bpm) || 95.7); return { i: Math.floor(t / per), at: (k) => k * per };
}
const HUE = (x) => `hsl(${(x * 360) | 0},90%,62%)`;

function frame(info) {
  const C = window.LVC; if (!C || !window.VizTale) return;
  const pk = C.pack && C.pack(), act = !!(pk && pk.id === 'cymatics' && on);
  if (!cv) mk();
  if (!act) { cv.style.display = 'none'; P.rel = P.void = 0; return; }
  cv.style.display = ''; fit(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const t = info.t, T = C.timing && C.timing(), fx = VizTale.at(t); if (!fx) { P.rel = P.void = 0; return; }
  const sec = secAt(T, t); P.section = sec;
  const cx = W / 2, cy = H / 2, R = Math.min(W, H);
  const inPinch = sec === 'pinch';
  const relT = inPinch ? sm((fx.E - .72) / .28) * (.55 + .45 * sm(fx.col * 1.4)) : 0;
  P.rel = relT;
  const dark = sm((fx.gap - .8) / .2); P.void = dark * .92;
  const col = clamp(fx.col); P.col = col;
  if (inPinch) {
    const bt = beatsNear(T, t), since = bt.i >= 0 ? t - bt.at(bt.i) : 9, beatEnv = Math.exp(-since * 5);
    g.save(); g.globalCompositeOperation = 'lighter';
    const a0 = t * .06, spoke = clamp(fx.E * 1.1 - .1);
    for (let i = 0; i < 12; i++) {
      const a = a0 + i * TAU / 12, len = R * (.35 + .55 * spoke) * (1 + .12 * beatEnv);
      const gr = g.createLinearGradient(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      gr.addColorStop(0, `rgba(255,248,230,${(.30 * spoke).toFixed(3)})`); gr.addColorStop(.35, HUE((i / 12 + t * .02) % 1).replace('hsl', 'hsla').replace(')', `,${(.20 * spoke).toFixed(3)})`)); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.strokeStyle = gr; g.lineWidth = 2 + R * .004 * (1 + beatEnv); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); g.stroke();
    }
    for (let k = 0; k < 12 && bt.i - k >= 0; k++) {
      const age = t - bt.at(bt.i - k); if (age > 6) break;
      const r = R * (.06 + age * .085), al = clamp(1 - age / 6) * (.5 * clamp(.35 + fx.E));
      g.strokeStyle = `rgba(255,236,190,${al.toFixed(3)})`; g.lineWidth = 1.2 + 2 * clamp(1 - age); g.beginPath(); g.ellipse(cx, cy, r * 1.15, r * .8, 0, 0, TAU); g.stroke();
    }
    if (col > .02) {
      const w = R * (.035 + .09 * col) * (1 + .22 * beatEnv);
      const gr = g.createLinearGradient(cx - w, 0, cx + w, 0);
      ['#ff3d5a', '#ffae3d', '#fff5c8', '#5dffa0', '#3dc8ff', '#a06bff'].forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c));
      g.globalAlpha = .42 * col; g.fillStyle = gr; g.fillRect(cx - w, 0, 2 * w, H);
      g.globalAlpha = .75 * col; const cg = g.createLinearGradient(cx - w * .25, 0, cx + w * .25, 0); cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(.5, 'rgba(255,255,255,1)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = cg; g.fillRect(cx - w * .25, 0, w * .5, H);
      g.globalAlpha = 1;
      for (let i = 0; i < 48; i++) {
        const sp = .05 + ((i * 37) % 11) / 90, ph = (t * sp + i * .6180339) % 1, y = H * (1 - ph), x = cx + Math.sin(i * 12.9898 + t * .7) * w * .9;
        g.fillStyle = `rgba(255,250,235,${(.55 * col * Math.sin(Math.PI * ph)).toFixed(3)})`; g.beginPath(); g.arc(x, y, 1.2 + (i % 3), 0, TAU); g.fill();
      }
    }
    g.restore();
    g.save(); g.globalCompositeOperation = 'destination-out'; const lg = g.createLinearGradient(0, H * .56, 0, H * .82); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(.25, 'rgba(0,0,0,.6)'); lg.addColorStop(.75, 'rgba(0,0,0,.6)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(0, H * .56, W, H * .26); g.restore();
  }
  const gh = clamp(fx.ghost); P.ghost = gh;
  if (gh > .02) { g.save(); g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(cx, cy, 0, cx, cy, R * .5); rg.addColorStop(0, `rgba(70,255,140,${(.30 * gh).toFixed(3)})`); rg.addColorStop(.6, `rgba(70,255,140,${(.10 * gh).toFixed(3)})`); rg.addColorStop(1, 'rgba(70,255,140,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H); g.strokeStyle = `rgba(120,255,170,${(.35 * gh).toFixed(3)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R * (.17 + .02 * Math.sin(t * 1.3)), 0, TAU); g.stroke(); g.restore(); }
  if (dark > .01) { g.fillStyle = `rgba(0,0,0,${(dark * .92).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  const hum = clamp(fx.hum); P.hum = hum;
  if (hum > .02) { g.save(); g.globalCompositeOperation = 'lighter'; const r = R * (.20 + .03 * Math.sin(t * 1.1)); g.strokeStyle = `rgba(255,196,110,${(.45 * hum).toFixed(3)})`; g.lineWidth = 2 + 3 * hum; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r * 1.6); rg.addColorStop(0, `rgba(255,190,100,${(.12 * hum).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); g.restore(); }
  const big = (sec === 'v3' || sec === 'brk') ? clamp(fx.flash) : 0;
  const w = Math.min(.8, big * .85); P.white = w;
  if (w > .01) { g.fillStyle = `rgba(255,250,236,${w.toFixed(3)})`; g.fillRect(0, 0, W, H); }
  lastT = t;
}
function wire() { if (!window.LVC || !LVC.onFrame) return setTimeout(wire, 100); LVC.onFrame(frame); }
addEventListener('keydown', (e) => { if (e.code === 'KeyX' && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) on = !on; });
window.CymClimax = { get rel() { return P.rel; }, get void() { return P.void; }, state: () => Object.assign({}, P), on: (v) => { if (v !== undefined) on = !!v; return on; } };
wire();
})();
