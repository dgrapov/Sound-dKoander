(() => {
const ID = 'cymatics', LK = 'livevis:cym:layout';
const VIS = ['gl', 'stage', 'physics', 'forms', 'typefx', 'prismbench', 'prismhud', 'cymPhoton', 'cymClimax', 'cymWitness'];
const CONS = ['cymMind', 'cymSee', 'cymMeta', 'cymWit'];
const DEF = { Lw: 400, Bh: 150, wm: [.28, .26, .26, .2], lock: false, nob: false, ba: .92, fill: false, not: false };
const BANDS = [.55, .75, .92, 1];
let P = (() => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(LK) || '{}')); } catch (e) { return Object.assign({}, DEF); } })();
if (!Array.isArray(P.wm) || P.wm.length < 4) P.wm = DEF.wm.slice();
const save = () => { try { localStorage.setItem(LK, JSON.stringify(P)); } catch (e) {} };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const css = `
body.cym-notitle .tybc .bar{position:absolute;left:0;right:0;top:0;z-index:3;opacity:0;transition:opacity .2s}
body.cym-notitle .tybc .bar:hover{opacity:1}

body.cym-on.tyb-zen:not(.tyb-zen-all) .tybc:not([style*="display: none"]){display:block!important}

body.cym-split #cymLyr.bottom{bottom:calc(var(--cymBot,0px) + 26px)!important;z-index:7}
body.cym-split #cymLyr.top{top:18px!important;z-index:7}
body.cym-nob .tybc{border:0!important;box-shadow:none!important;backdrop-filter:none!important;border-radius:0!important}
body.cym-nob .tybc .bar{border-bottom:0!important}
body.cym-split .tybc .grip{display:none}
.cymh{position:fixed;z-index:8;display:none;touch-action:none}
.cymh.v{width:9px;cursor:ew-resize}.cymh.h{height:9px;cursor:ns-resize}
.cymh::after{content:"";position:absolute;background:rgba(255,255,255,.0);transition:background .15s}
.cymh.v::after{left:4px;top:0;bottom:0;width:1px}.cymh.h::after{top:4px;left:0;right:0;height:1px}
.cymh:hover::after,.cymh.drag::after{background:rgba(25,227,255,.7)}
body:not(.cym-nob) .cymh::after{background:rgba(255,255,255,.10)}
body:not(.cym-nob) .cymh:hover::after{background:rgba(25,227,255,.7)}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
let active = false, split = false, wasSplit = false, hs = [], btns = null, CENTER = null;
const TL = window.TYBLayout;
if (TL) {
  const oRect = TL.rect, oLabel = TL.label;
  TL.rect = function () { return split && CENTER ? CENTER : oRect.call(this); };
  TL.label = function () { oLabel.call(this); if (this.btn && active) { this.btn.textContent = '▥ ' + ({ dock: 'split', overlap: 'overlap', hidden: 'clean' }[this.mode] || this.mode); this.btn.title = 'Layout: split (logs left, picture and lyrics right) / overlap / clean (Tab)'; } };
}
function handle(cls, onmove) {
  const d = document.createElement('div'); d.className = 'cymh ' + cls; document.body.appendChild(d);
  d.addEventListener('pointerdown', (e) => { if (P.lock) return; e.preventDefault(); d.setPointerCapture(e.pointerId); d.classList.add('drag');
    const x0 = e.clientX, y0 = e.clientY, snap = JSON.parse(JSON.stringify(P));
    const mv = (ev) => onmove(ev.clientX, ev.clientY, x0, y0, snap);
    const up = () => { d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up); d.classList.remove('drag'); save(); };
    d.addEventListener('pointermove', mv); d.addEventListener('pointerup', up); });
  return d;
}
function build() {
  if (hs.length) return;
  hs = [handle('v', (x) => { P.Lw = clamp(x, 160, innerWidth - 160); }),
    handle('h', (x, y, x0, y0, s) => split2(0, (y - y0) / Math.max(1, colH()), s)), handle('h', (x, y, x0, y0, s) => split2(1, (y - y0) / Math.max(1, colH()), s)), handle('h', (x, y, x0, y0, s) => split2(2, (y - y0) / Math.max(1, colH()), s))];
  const ctl = document.getElementById('controls'); if (!ctl) return;
  const mk = (txt, title, fn) => { const b = document.createElement('button'); b.className = 'tybdock'; b.textContent = txt; b.title = title; b.onclick = fn; ctl.insertBefore(b, document.getElementById('dockMin') || null); return b; };
  btns = {
    lock: mk('', 'Lock the layout: hides the drag lines and freezes the panels', () => { P.lock = !P.lock; save(); labels(); }),
    fill: mk('', 'Main fills the whole window behind the logs (on), or sits beside them (off)', () => { P.fill = !P.fill; save(); labels(); }),
    not: mk('', 'Panel title bars on, or hidden until you hover over the top edge of a panel (logs and lyrics)', () => { P.not = !P.not; save(); labels(); }),
    nob: mk('▢ borders', 'Panel borders, shadows and rounded corners on or off', () => { P.nob = !P.nob; save(); labels(); })
  };
  labels();
}
function labels() { if (!btns) return; btns.lock.textContent = P.lock ? '🔒 locked' : '🔓 lock'; btns.lock.classList.toggle('on', P.lock); btns.nob.classList.toggle('on', !P.nob); btns.not.textContent = P.not ? '▭ no titles' : '▭ titles'; btns.not.classList.toggle('on', !P.not); btns.fill.textContent = P.fill ? '⤢ main: full' : '⤢ main: beside'; btns.fill.classList.toggle('on', P.fill); btns.nob.textContent = P.nob ? '▢ no borders' : '▢ borders'; }
let _bot = 0, _colH = 1, _vis = [];
const bot = () => _bot, colH = () => _colH;
function split2(i, d, s) { const a = _vis[i], b = _vis[i + 1]; if (a == null || b == null) return; const w = s.wm.slice(), tot = w[a] + w[b]; w[a] = clamp(s.wm[a] + d, .12, tot - .12); w[b] = tot - w[a]; P.wm = w; }
function leave() {
  for (const id of VIS) { const e = document.getElementById(id); if (e) { e.style.transform = ''; e.style.transformOrigin = ''; e.style.clipPath = ''; } }
  document.body.classList.remove('cym-split'); for (const h of hs) h.style.display = 'none';
  const r = document.documentElement.style; r.removeProperty('--cymBot'); 
  dispatchEvent(new Event('resize'));   // the consoles restore their own width and height
}
function frame() {
  const C = window.LVC; if (!C || !TL) return;
  const pk = C.pack && C.pack(); const was = active; active = !!(pk && pk.id === ID);
  if (active) build();
  if (btns) for (const k in btns) btns[k].style.display = active ? '' : 'none';
  if (was !== active) TL.label();
  document.body.classList.toggle('cym-nob', active && P.nob); document.body.classList.toggle('cym-on', active); document.body.classList.toggle('cym-notitle', active && P.not);
  split = active && TL.mode === 'dock' && innerWidth >= 900 && !(document.body.classList.contains('dk-s') && !document.body.classList.contains('dk-logs'));
  const punch = active && window.CymPhoton ? CymPhoton.punch() : 0;
  if (!split) { if (wasSplit) { leave(); wasSplit = false; } CENTER = null;
    if (active) for (const id of VIS) { const e = document.getElementById(id); if (!e) continue; if (punch > 0.001) { e.style.transformOrigin = '50% 50%'; e.style.transform = `scale(${(1 + punch).toFixed(4)})`; } else if (e.style.transform) { e.style.transform = ''; e.style.transformOrigin = ''; } }
    return; }
  wasSplit = true; document.body.classList.add('cym-split');
  const W = innerWidth, H = innerHeight, dk = document.getElementById('dock'), dr = dk && dk.getBoundingClientRect();
  const dockTop = dr && dr.height > 0 && getComputedStyle(dk).display !== 'none' && !dk.classList.contains('hidden') && dr.top < H ? dr.top : H, Hc = Math.round(dockTop - 4);
  P.Lw = clamp(P.Lw, 160, W - 160); _bot = Hc;
  const y0 = Hc, hud = document.getElementById('hud'), hr = hud && hud.getBoundingClientRect(), top0 = hr && hr.height > 0 ? Math.round(hr.bottom + 6) : 16;
  const quiet = document.body.classList.contains('dk-s') && !document.body.classList.contains('dk-logs'), anyLog = !quiet && CONS.some((id) => { const e = document.getElementById(id); return e && e.style.display !== 'none'; });
  CENTER = P.fill || !anyLog ? { x: 0, y: 0, w: W, h: y0 } : { x: P.Lw, y: 0, w: W - P.Lw, h: y0 };
  const rs = document.documentElement.style; rs.setProperty('--cymBot', (H - Hc) + 'px'); 
  const fit = Math.min(CENTER.w / W, CENTER.h / H), s = Math.min(Math.max(CENTER.w / W, CENTER.h / H), fit * 1.18) * (1 + punch),
    tx = CENTER.x + (CENTER.w - W * s) / 2, ty = CENTER.y + (CENTER.h - H * s) / 2;
  for (const id of VIS) { const e = document.getElementById(id); if (!e) continue; const oL = e.offsetLeft || 0, oT = e.offsetTop || 0, ew = e.offsetWidth || W, eh = e.offsetHeight || H;
    e.style.transformOrigin = `${-oL}px ${-oT}px`; e.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
    const L = (CENTER.x - tx) / s - oL, Tp = (CENTER.y - ty) / s - oT, R = ew - ((CENTER.x + CENTER.w - tx) / s - oL), B = eh - ((CENTER.y + CENTER.h - ty) / s - oT);
    e.style.clipPath = `inset(${Math.max(0, Tp).toFixed(1)}px ${Math.max(0, R).toFixed(1)}px ${Math.max(0, B).toFixed(1)}px ${Math.max(0, L).toFixed(1)}px)`; }
  const els = CONS.map((id) => document.getElementById(id)), vis = []; els.forEach((e, i) => { if (e && e.style.display !== 'none') vis.push(i); }); _vis = vis;
  const total = Math.max(60, y0 - 6 - top0), gap = 6; _colH = total; const wsum = vis.reduce((a, i) => a + P.wm[i], 0) || 1; let y = top0; const edges = [];
  vis.forEach((i, k) => { const e = els[i], h = Math.max(60, (total - gap * (vis.length - 1)) * P.wm[i] / wsum), body = e.querySelector('.body');
    e.style.left = '8px'; e.style.right = 'auto'; e.style.top = Math.round(y) + 'px'; e.style.width = (P.Lw - 16) + 'px'; if (body) body.style.height = Math.max(30, Math.round(h - 36)) + 'px';
    y += h + gap; if (k < vis.length - 1) edges.push(Math.round(y - gap / 2)); });
  const show = !P.lock; hs[0].style.cssText = `display:${show ? 'block' : 'none'};left:${P.Lw - 5}px;top:${top0}px;height:${y0 - top0}px`;
  [1, 2, 3].forEach((n, k) => { const ey = edges[k]; hs[n].style.cssText = ey != null && show ? `display:block;left:6px;width:${P.Lw - 12}px;top:${ey - 5}px` : 'display:none'; });
}
function wire() { if (!window.LVC || !LVC.onFrame) return setTimeout(wire, 100); LVC.onFrame(frame); }
window.CymLayout = { state: () => ({ split, active, P: Object.assign({}, P), CENTER }), reset: () => { P = Object.assign({}, DEF); save(); labels(); } };
wire();
})();
