// Auto quality (2026-12-05): keep playback smooth on slower machines. Watches the real frame rate; when it stays under ~42 fps the
// picture is drawn at a lower resolution, one step at a time (100 → 80 → 65 → 50 %), and it steps back up when the machine has room.
// The resolution factor is window.LV_QUALITY, read by every full-screen canvas (index.html resize(), layers/webgl.js, layers/zsink.js).
// Below 100 % the glass blur behind panels and the blur on fading lyric letters are also switched off.
//   ⚡ button on the bar: auto → 100 % → 80 % → 65 % → 50 % → auto (a fixed level never changes by itself). Remembered per browser.
//   ?quality=auto | 1 | 0.8 | 0.65 | 0.5 in the link sets it for that visit.
(() => {
const C = window.LVC; if (!C) return;
const LEVELS = [1, 0.8, 0.65, 0.5], K = 'livevis:quality', $ = id => document.getElementById(id);
const st = Object.assign({ mode: 'auto', level: 0 }, C.store.get(K, {}));
const qp = new URLSearchParams(location.search).get('quality');
let session = false;                                                       // a ?quality= choice is for this visit only
if (qp) { session = true; if (qp === 'auto') st.mode = 'auto'; else { const v = parseFloat(qp); if (v > 0) { st.mode = 'fixed'; st.level = LEVELS.reduce((b, x, i) => Math.abs(x - v) < Math.abs(LEVELS[b] - v) ? i : b, 0); } } }
const save = () => { if (!session) C.store.set(K, { mode: st.mode, level: st.level }); };
const css = document.createElement('style');
css.textContent = `body.lv-q-low .tybc,body.lv-q-low #tune,body.lv-q-low #fx,body.lv-q-low .pad{backdrop-filter:none!important}
body.lv-q-low #tybLyr .c.gone,body.lv-q-low #zsLyr .c.gone,body.lv-q-low #cymLyr .c.gone{filter:none!important}
#lvPerfToast{position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:45;pointer-events:none;font:12px ui-monospace,Consolas,monospace;color:#ffd58a;
  background:rgba(7,6,15,.85);border:1px solid rgba(255,213,138,.3);border-radius:6px;padding:5px 12px;opacity:0;transition:opacity .5s}`;
document.head.appendChild(css);
let toastEl, tt;
function toast(m) { if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'lvPerfToast'; document.body.appendChild(toastEl); }
  toastEl.textContent = m; toastEl.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => toastEl.style.opacity = 0, 2600); }

let cur = -1, settleUntil = 0, lastFps = 0, ceil = 0;
function set(i, msg) {
  i = Math.max(ceil, Math.min(LEVELS.length - 1, i));
  if (i === cur) return; cur = i; st.level = i; save();
  window.LV_QUALITY = LEVELS[i]; document.body.classList.toggle('lv-q-low', i > 0);
  dispatchEvent(new Event('resize'));                                      // every canvas re-sizes with the new factor
  settleUntil = performance.now() + 3000; label(); if (msg) toast(msg);
}
// ---- the button
let btn = null;
const pct = i => Math.round(LEVELS[i] * 100) + '%';
function label() { if (!btn) return; btn.textContent = '⚡ ' + (st.mode === 'auto' ? 'auto ' + pct(cur) : pct(cur));
  btn.title = 'Picture resolution: ' + (st.mode === 'auto' ? 'automatic, lowered when frames drop' : 'fixed') + '. Click: auto → 100% → 80% → 65% → 50%' + (lastFps ? ` · now ${Math.round(lastFps)} fps` : ''); }
function button() { const ctl = $('controls'); if (!ctl || btn) return; btn = document.createElement('button'); btn.id = 'perfBtn';
  if (document.querySelector('.tybdock')) btn.className = 'tybdock';
  btn.onclick = () => { session = false; ceil = 0;
    if (st.mode === 'auto') { st.mode = 'fixed'; set(0); save(); label(); toast('resolution fixed at 100%'); return; }
    if (cur < LEVELS.length - 1) { set(cur + 1); toast('resolution fixed at ' + pct(cur)); return; }
    st.mode = 'auto'; save(); label(); toast('resolution: automatic'); };
  ctl.insertBefore(btn, $('dockMin') || null); label(); }
// ---- the watcher: 2 s windows of real frame times
let last = performance.now(), acc = 0, n = 0, slow = 0, fast = 0, lastDown = 0, upAt = -1e9;
function tick(t) {
  requestAnimationFrame(tick);
  const dt = t - last; last = t;
  if (document.hidden || dt > 2000 || t < settleUntil) { acc = 0; n = 0; return; }   // tab hidden, a long stall (loading) or just re-sized; slow frames count
  acc += dt; n++;
  if (acc < 2000) return;
  lastFps = 1000 * n / acc; acc = 0; n = 0; label();
  if (st.mode !== 'auto') return;
  if (lastFps < 42) { fast = 0;
    if (++slow >= 2 && cur < LEVELS.length - 1) { slow = 0; lastDown = t; if (t - upAt < 20000) ceil = cur + 1;   // stepping up didn't hold: stay below
      set(cur + 1, `smoother playback: drawing at ${pct(cur + 1)} resolution (${Math.round(lastFps)} fps)`); } }
  else if (lastFps > 56) { slow = 0;
    if (++fast >= 8 && cur > ceil && t - lastDown > 30000) { fast = 0; upAt = t; set(cur - 1, `sharper: back to ${pct(cur - 1)} resolution`); } }
  else { slow = 0; fast = 0; }
}
set(st.level || 0);                                                        // auto starts where this machine settled last time
settleUntil = performance.now() + 4000;
button(); requestAnimationFrame(tick);
window.LVPerf = { level: () => LEVELS[cur], mode: () => st.mode, fps: () => lastFps, set(v) { if (v === 'auto') { st.mode = 'auto'; save(); label(); return; }
  const i = LEVELS.indexOf(v); if (i >= 0) { st.mode = 'fixed'; ceil = 0; set(i); save(); label(); } } };
})();
