(() => {
const ID = 'cymatics', PK = 'livevis:cym:lyrics', MODES = ['panel', 'bottom', 'top', 'right', 'scene'];
let mode = (() => { try { if (!localStorage.getItem(PK + ':p1')) { localStorage.setItem(PK + ':p1', '1'); localStorage.setItem(PK, 'bottom'); } return localStorage.getItem(PK) || 'bottom'; } catch (e) { return 'panel'; } })();
const PP = 'livevis:cym:lyrpanel', PDEF = { x: null, y: null, w: 760, h: 150, fs: 1, bg: .55 };
let PNL = (() => { try { return Object.assign({}, PDEF, JSON.parse(localStorage.getItem(PP) || '{}')); } catch (e) { return Object.assign({}, PDEF); } })();
const psave = () => { try { localStorage.setItem(PP, JSON.stringify(PNL)); } catch (e) {} };
let pan = null;
const css = `
#cymLyr{position:fixed;z-index:4;pointer-events:none;font-family:Fraunces,Georgia,"Times New Roman",serif;font-weight:300;color:#f4efe6;
  text-shadow:0 1px 2px rgba(7,6,15,.95),0 0 18px rgba(7,6,15,.9),0 0 42px rgba(7,6,15,.75);transition:opacity .5s}
#cymLyr.bottom{left:var(--stcx,50%);bottom:168px;transform:translateX(-50%);width:min(calc(var(--stw,100vw)*.64),1100px);text-align:center;font-size:clamp(22px,2.6vw,44px)}
#cymLyr.top{left:var(--stcx,50%);top:22px;transform:translateX(-50%);width:min(calc(var(--stw,100vw)*.58),1000px);text-align:center;font-size:clamp(20px,2.3vw,40px)}
#cymLyr.right{right:calc(var(--strr,0px) + 28px);top:50%;transform:translateY(-50%);width:min(30vw,520px);text-align:right;font-size:clamp(20px,2.2vw,38px);line-height:1.25}
#cymLyr .w{display:inline-block;margin:0 .14em;opacity:.38;transform:translateY(4px);transition:opacity .35s ease,transform .6s ease,color .5s}
#cymLyr .w.on{opacity:1;transform:none;color:#fff7e6}
#cymLyr .w.now{color:#ffd58a}
#cymLyr .c{transition:opacity 1.2s ease,filter 1.2s ease}
#cymLyr .c.gone{opacity:0;filter:blur(6px)}
#cymLyr .echo{display:block;margin-top:.25em;font-style:italic;font-size:.62em;letter-spacing:.35em;color:#7feeff;opacity:0;transition:opacity .5s}
#cymLyr .echo.on{opacity:1}
#cymLyr .mu{font-size:2.4em;font-weight:400;color:#fff7d6;text-shadow:0 0 30px rgba(255,176,32,.7),0 0 4px rgba(7,6,15,.9)}
#cymLyrBtn.on{color:#19e3ff}
body.tyb-zen #cymLyr.bottom{bottom:56px}
body.tyb-zen #cymLyr.top{top:28px}
#cymLyrP{position:fixed;z-index:7;box-sizing:border-box;display:none;flex-direction:column;border-radius:8px;overflow:hidden;min-width:220px;min-height:70px;
  background:rgba(6,7,14,var(--lpbg,.55));border:1px solid rgba(255,214,140,.22);box-shadow:0 0 24px rgba(255,176,32,.08);pointer-events:auto}
#cymLyrP .lpbar{flex:0 0 18px;display:flex;align-items:center;justify-content:space-between;padding:0 8px;cursor:grab;user-select:none;
  font:10px ui-monospace,Consolas,monospace;color:#ffd58a;background:rgba(255,176,32,.08);opacity:.35;transition:opacity .2s}
#cymLyrP:hover .lpbar{opacity:1}
#cymLyrP .lpbar span.b{cursor:pointer;padding:0 4px}
#cymLyr.panel{position:relative!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;transform:none!important;width:auto!important;
  flex:1 1 auto;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;text-align:center;padding:4px 18px 8px;box-sizing:border-box;overflow:hidden}
#cymLyr.panel .echo{flex-basis:100%}
body.cym-nob #cymLyrP{border:0;box-shadow:none;border-radius:0}
#cymLyrP .lpgrip{position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;z-index:3;
  background:linear-gradient(135deg,transparent 55%,rgba(255,214,140,.55) 55%,rgba(255,214,140,.55) 62%,transparent 62%,transparent 72%,rgba(255,214,140,.55) 72%,rgba(255,214,140,.55) 79%,transparent 79%);opacity:.5}
#cymLyrP:hover .lpgrip{opacity:1}
body.cym-notitle #cymLyrP .lpbar{position:absolute;left:0;right:0;top:0;z-index:2;opacity:0}
body.cym-notitle #cymLyrP .lpbar:hover{opacity:1}
body.cym-notitle.cym-nob #cymLyrP .lpgrip{opacity:0} body.cym-notitle.cym-nob #cymLyrP:hover .lpgrip{opacity:.8}
body.tyb-zen-all #cymLyrP,body.tyb-zen-all #cymLyr{display:none!important}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
let box, btn, cur = -1, words = [], chars = [], echoEl = null, endT = 0, lineSub = 0;
const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
function mkPanel() {
  pan = document.createElement('div'); pan.id = 'cymLyrP';
  pan.innerHTML = '<div class="lpbar"><span>♪ lyrics</span><span><span class="b" data-a="-">A−</span><span class="b" data-a="+">A+</span><span class="b" data-a="o">◐</span><span class="b" data-a="x">✕</span></span></div>';
  document.body.appendChild(pan); const bar = pan.firstChild;
  bar.addEventListener('click', (e) => { const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === '-') PNL.fs = Math.max(.5, PNL.fs - .1); if (a === '+') PNL.fs = Math.min(2.5, PNL.fs + .1);
    if (a === 'o') { const L = [.0, .35, .55, .8, .95], i = L.findIndex((v) => Math.abs(v - PNL.bg) < .01); PNL.bg = L[(i + 1) % L.length]; }
    if (a === 'x') { setMode('bottom'); } psave(); });
  bar.addEventListener('pointerdown', (e) => { if (e.target.dataset && e.target.dataset.a) return; e.preventDefault(); bar.setPointerCapture(e.pointerId);
    const r = pan.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = (ev) => { PNL.x = Math.max(0, Math.min(innerWidth - 60, ev.clientX - dx)); PNL.y = Math.max(0, Math.min(innerHeight - 30, ev.clientY - dy)); place(); };
    const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); psave(); };
    bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); });
  const gr = document.createElement('div'); gr.className = 'lpgrip'; gr.title = 'Drag to resize the lyrics panel'; pan.appendChild(gr);
  gr.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); gr.setPointerCapture(e.pointerId);
    const r = pan.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; PNL.x = r.left; PNL.y = r.top;
    const mv = (ev) => { PNL.w = Math.max(220, Math.min(innerWidth - r.left, r.width + ev.clientX - x0)); PNL.h = Math.max(70, Math.min(innerHeight - r.top, r.height + ev.clientY - y0)); place(); };
    const up = () => { gr.removeEventListener('pointermove', mv); gr.removeEventListener('pointerup', up); psave(); };
    gr.addEventListener('pointermove', mv); gr.addEventListener('pointerup', up); });
}
function place() {   // default: centred at the bottom of the main picture
  if (!pan) return; const R = (window.TYBLayout && TYBLayout.rect && TYBLayout.rect()) || { x: 0, y: 0, w: innerWidth, h: innerHeight - 170 };
  const w = Math.min(PNL.w, innerWidth), h = Math.min(PNL.h, innerHeight);
  const x = PNL.x != null ? PNL.x : R.x + (R.w - w) / 2, y = PNL.y != null ? PNL.y : R.y + R.h - h - 16;
  pan.style.left = Math.round(x) + 'px'; pan.style.top = Math.round(y) + 'px'; pan.style.width = w + 'px'; pan.style.height = h + 'px';
  pan.style.setProperty('--lpbg', PNL.bg); box.style.fontSize = Math.round(Math.max(14, Math.min(64, (h - 18) * .26)) * PNL.fs) + 'px';
}
function setMode(m) { mode = m; try { localStorage.setItem(PK, m); } catch (e) {} if (btn) btn.textContent = '♪ lyrics: ' + m; cur = -1;
  if (box) { box.className = m; if (!pan) mkPanel(); if (m === 'panel') { pan.appendChild(box); pan.style.display = 'flex'; place(); } else { document.body.appendChild(box); box.style.fontSize = ''; pan.style.display = 'none'; } } }
window.CymLyrPanel = { reset: () => { PNL = Object.assign({}, PDEF); psave(); place(); }, state: () => Object.assign({}, PNL) };
window.TYBLyrics = { mode: () => (active() ? mode : 'scene'), set: setMode };
(window.LVLyrics = window.LVLyrics || {})[ID] = { mode: () => mode, set: setMode, modes: MODES };   // per song, for saved Views (ui/views.js)
let isOn = false; const active = () => isOn;
function ensure() {
  if (box) return;
  box = document.createElement('div'); box.id = 'cymLyr'; box.className = mode; document.body.appendChild(box);
  const ctl = document.getElementById('controls');
  if (ctl) { btn = document.createElement('button'); btn.id = 'cymLyrBtn'; btn.className = 'tybdock'; btn.title = 'Where the lyrics sit (L): a movable panel, bottom, top, right, or in the scene';
    btn.onclick = () => setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); ctl.insertBefore(btn, document.getElementById('dockMin') || null); setMode(mode); }
}
addEventListener('keydown', (e) => {
  const C = window.LVC; if (!C || !C.pack() || C.pack().id !== ID) return;
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
  if (e.code === 'KeyL') { setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
function hideTool(h) { for (const id of ['lyric', 'lyricStage', 'typefx']) { const e = document.getElementById(id); if (e) e.style.visibility = h ? 'hidden' : ''; } }
function build(L, W, li) {
  box.innerHTML = ''; words = []; chars = []; echoEl = null; window.CymLyrState = null;
  if (li < 0) return;
  const line = L[li], txt = String(line.text || '');
  
  const ws = W.filter((w) => w.line === li && w.start != null);
  const list = ws.length ? ws : txt.replace(/\([^)]*\)/g, '').trim().split(/\s+/).map((w, k, a) => ({ text: w, start: line.start + (line.end - line.start) * k / a.length, end: line.start + (line.end - line.start) * (k + 1) / a.length }));
  list.forEach((w, k) => {
    const sp = document.createElement('span'); sp.className = 'w';
    for (const ch of String(w.text)) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; sp.appendChild(c); chars.push({ el: c, k: chars.length }); }
    if (window.CymStyle) CymStyle.apply(sp, w, k, list.length, line);
    box.appendChild(sp); words.push({ el: sp, s: w.start, e: w.end ?? w.start + 0.4 });
  });
  window.CymLyrState = { line, list, words, section: line.section };
  const echo = txt.match(/\(([^)]*)\)/); if (echo) { echoEl = document.createElement('span'); echoEl.className = 'echo'; echoEl.textContent = echo[1]; box.appendChild(echoEl); }
}
const UH = {}; function unheard(j, W) { if (UH[j] === undefined) { const ws = W.filter((w) => w.line === j); UH[j] = ws.length >= 6 && ws.every((w) => w.guess); } return UH[j]; }
function frame(info) {
  const C = window.LVC; if (!C) return;
  const pack = C.pack(), on = pack && pack.id === ID && mode !== 'scene';
  if (pack && pack.id === ID) ensure();
  if (btn) btn.style.display = pack && pack.id === ID ? '' : 'none';
  if (!on) { if (isOn) { isOn = false; if (box) box.style.display = 'none'; if (pan) pan.style.display = 'none'; hideTool(false); } return; }
  isOn = true; box.style.display = ''; hideTool(true);
  if (mode === 'panel') { if (!pan) setMode('panel'); if (box.parentNode !== pan) setMode('panel'); pan.style.display = 'flex'; place(); }
  const timing = C.timing() || {}, L = timing.lines || [], W = timing.words || [], t = info.t;
  let li = -1, hold = 0;
  for (let j = L.length - 1; j >= 0; j--) { const a = L[j], nx = L[j + 1], e = (a.end ?? a.start) + 1.4, h = nx && nx.start - e > 6 ? nx.start - 0.4 : e; if (a.start != null && !unheard(j, W) && t >= a.start - 0.35 && t <= h) { li = j; endT = a.end ?? a.start; break; } }
  if (li !== cur) { cur = li; build(L, W, li); const f = ((info.sec || {}).forms || []).find((x) => x.type === 'songform'); lineSub = f && f.sub ? f.sub[1] : 0.1; }
  for (const w of words) { w.el.classList.toggle('on', t >= w.s - 0.05); w.el.classList.toggle('now', t >= w.s - 0.05 && t < w.e + 0.15); }
  if (echoEl) echoEl.classList.toggle('on', t >= endT - 0.6);
  const after = t - endT - 0.8, held = Math.max(0, t - endT - 2.5);
  const drop = after > 0 ? Math.min(0.97, Math.max(0, (lineSub - 0.04) * 0.9) + held / 24) : 0;
  for (const c of chars) c.el.classList.toggle('gone', drop > 0 && hash(c.k, cur) < drop);
}
function wire() { if (!window.LVC || !LVC.onFrame) return setTimeout(wire, 100); LVC.onFrame(frame); }
wire();
})();
