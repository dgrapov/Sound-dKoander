// Views (2026-12-05): pick a ready-made layout (Zen for full-screen focus, Director with the controls open, Inspector with the logs
// open, ...), or save your own and ship it later as a preload.
// A View is a named layout: fullscreen, cursor, focus level (Z), panel layout (Tab), each log (shown, size, place, text size, folded),
// lyric position (L), which control panels are open (Tune, Effects, Pad and its dock, the bar, readout, meters).
//   ` (backquote) or the ▣ view button   the list: click a View to apply it; save the current layout under a name (every song, or this
//                                        song only); ↻ overwrite, ✎ rename, ⧉ export, ✕ delete your own; Import… pastes an exported View
//   Alt+1 … Alt+9                        recall slot 1–9 (1 Default, 2 Zen, 3 Listen, 4 Director, 5 Inspector, 6 Record, 7–9 yours)
//   ` then 1 … 9                         the same from the open list; works while the Pad is open (the Pad keeps Alt+key = solo)
//   Alt+Shift+1 … 9                      save the current layout into that slot
//   Esc                                  after Zen / Record: back to the layout you had before
//   ?view=<id>                           open straight into a View (zen, listen, director, inspector, record, or one of yours)
// Ship a saved View as a preload: ⧉ export copies it as JSON. Paste it into PRESETS below (every song), or into a pack as
// `views: [ … ]` (that song only), and set `defaultView: '<id>'` on a pack to open that song in it.
// Logs are matched by their slot (0 mind, 1 see, 2 meta, 3 the fourth), so one View works in every song. Parts a View leaves out stay
// as they are; parts a song doesn't have (no logs, no lyric layer) are skipped. Stored in localStorage 'livevis:views'.
(() => {
const C = window.LVC; if (!C) return;
const SK = 'livevis:views', $ = id => document.getElementById(id), body = document.body;
const LOG4 = (o) => [0, 1, 2, 3].map(() => Object.assign({}, o));
const PRESETS = [
  { id: 'default', name: 'Default', note: 'the first-run layout',
    parts: { fullscreen: false, cursor: true, focus: 0, layout: 'dock', logs: LOG4({ show: true, x: null, y: null, pin: true, col: false, cf: 12 }), lyrics: 'bottom',
             panels: { dock: true, mini: false, readout: true, meters: true, tune: false, fx: false, pad: false } } },
  { id: 'zen', name: 'Zen', note: 'fullscreen: the visuals and the lyrics, nothing else',
    parts: { fullscreen: true, cursor: false, focus: 1, layout: 'hidden', panels: { tune: false, fx: false, pad: false } } },
  { id: 'listen', name: 'Listen', note: 'visuals and lyrics; the bar stays, folded small',
    parts: { fullscreen: false, cursor: true, focus: 0, layout: 'hidden', panels: { dock: true, mini: true, readout: false, meters: false, tune: false, fx: false, pad: false } } },
  { id: 'director', name: 'Director', note: 'Tune, Effects and the Pad open; logs out of the way (Inspector is for logs)',
    parts: { fullscreen: false, cursor: true, focus: 0, layout: 'dock', logs: LOG4({ show: false }),
             panels: { dock: true, mini: false, readout: true, meters: true, pad: true, padDock: 'bottom', tune: true, fx: true } } },
  { id: 'inspector', name: 'Inspector', note: 'every log open with larger text; readout and meters on',
    parts: { fullscreen: false, cursor: true, focus: 0, layout: 'dock', logs: LOG4({ show: true, col: false, cf: 14 }),
             panels: { dock: true, mini: false, readout: true, meters: true, tune: false, fx: false, pad: false } } },
  { id: 'record', name: 'Record', note: 'a clean frame for the screen recorder: visuals and lyrics, no cursor, not fullscreen',
    parts: { fullscreen: false, cursor: false, focus: 1, layout: 'hidden', panels: { tune: false, fx: false, pad: false } } },
  { id: 'zen-silent', name: 'Zen · visuals only', note: 'fullscreen, no lyrics either',
    parts: { fullscreen: true, cursor: false, focus: 2, layout: 'hidden', panels: { tune: false, fx: false, pad: false } } },
];
const SLOT_DEF = { 1: 'default', 2: 'zen', 3: 'listen', 4: 'director', 5: 'inspector', 6: 'record' };
const db = Object.assign({ custom: [], slots: {} }, C.store.get(SK, {}));
const persist = () => C.store.set(SK, { custom: db.custom, slots: db.slots });
const packId = () => (C.pack() ? C.pack().id : '');
const slots = () => Object.assign({}, SLOT_DEF, db.slots);
const all = () => [...PRESETS, ...((C.pack() && C.pack().views) || []).map(v => Object.assign({ song: packId(), shipped: true }, v)),
                   ...db.custom.filter(v => !v.song || v.song === packId())];
const byId = (id) => all().find(v => v.id === id);

// ---- the parts
const logs = () => (window.__tybAll || []).filter(c => c.pack === packId());
const lyr = () => (window.LVLyrics || {})[packId()];
const css = document.createElement('style');
css.textContent = `
body.tyb-zen #hud,body.tyb-zen #meters,body.tyb-zen #godConsole{display:none!important}
body.tyb-zen-all #tybLyr,body.tyb-zen-all #zsLyr,body.tyb-zen-all #cymLyr,body.tyb-zen-all #lyric,body.tyb-zen-all #lyricStage,body.tyb-zen-all #typefx{display:none!important}
body.lv-nometers #meters{display:none!important}
body.lv-nocursor,body.lv-nocursor *{cursor:none!important}
#lvViewToast{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:45;pointer-events:none;font:12px ui-monospace,Consolas,monospace;color:#19e3ff;
  background:rgba(7,6,15,.85);border:1px solid rgba(25,227,255,.3);border-radius:6px;padding:5px 12px;opacity:0;transition:opacity .4s}
#lvViews{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:44;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 150px);overflow:auto;
  background:linear-gradient(180deg,rgba(7,6,15,.94),rgba(21,10,51,.9));border:1px solid rgba(25,227,255,.28);border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,.6);
  font:13px system-ui,Segoe UI,sans-serif;color:#e8e4f0;padding:10px 12px}
#lvViews.hidden{display:none}
#lvViews .hd{display:flex;justify-content:space-between;align-items:center;font:12px ui-monospace,Consolas,monospace;color:#19e3ff;margin-bottom:6px}
#lvViews .row{display:grid;grid-template-columns:52px 1fr auto;gap:8px;align-items:center;padding:6px 8px;border-radius:6px;cursor:pointer}
#lvViews .row:hover{background:rgba(25,227,255,.08)}
#lvViews .row.on{background:rgba(25,227,255,.14);outline:1px solid rgba(25,227,255,.35)}
#lvViews .k{font:11px ui-monospace,Consolas,monospace;color:#9a94b0}
#lvViews .n b{font-weight:600}#lvViews .n i{display:block;font-style:normal;font-size:11.5px;color:#9a94b0}
#lvViews .tools button,#lvViews .hd button{background:none;border:1px solid transparent;color:#bdb6d6;font-size:13px;cursor:pointer;padding:1px 5px;border-radius:4px}
#lvViews .tools button:hover,#lvViews .hd button:hover{border-color:rgba(25,227,255,.4);color:#fff}
#lvViews .sep{font:11px ui-monospace,Consolas,monospace;color:#7d7796;margin:8px 0 2px 8px}
#lvViews .ft{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08)}
#lvViews .ft input[type=text]{flex:1;min-width:160px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.15);color:#fff;border-radius:5px;padding:5px 8px}
#lvViews .ft button{background:rgba(25,227,255,.12);border:1px solid rgba(25,227,255,.35);color:#e8fbff;border-radius:5px;padding:4px 10px;cursor:pointer}
#lvViews .ft label{font-size:12px;color:#bdb6d6}
#lvViews .hint{width:100%;font:11px ui-monospace,Consolas,monospace;color:#7d7796;margin-top:4px}`;
document.head.appendChild(css);

function focusGet() { return window.TYBView ? TYBView.mode() : body.classList.contains('tyb-zen-all') ? 2 : body.classList.contains('tyb-zen') ? 1 : 0; }
function focusSet(m) {
  if (window.TYBView) { TYBView.set(m); const t = $('tybToast'); if (t) t.style.opacity = 0; return; }
  body.classList.toggle('tyb-zen', m > 0); body.classList.toggle('tyb-zen-all', m === 2); C.hideUI(m > 0);
}
const pick = (o, ks) => { const r = {}; for (const k of ks) if (k in o) r[k] = o[k]; return r; };

function capture() {
  const p = { fullscreen: !!document.fullscreenElement, cursor: !body.classList.contains('lv-nocursor'), focus: focusGet() };
  if (window.TYBLayout) p.layout = TYBLayout.mode;
  const L = logs(); if (L.length) { p.logs = []; for (const c of L) p.logs[c.order] = Object.assign({ show: !!c.visible() }, pick(c.prefs(), ['cw', 'ch', 'cf', 'x', 'y', 'pin', 'col', 'wrap'])); }
  const ly = lyr(); if (ly) p.lyrics = ly.mode();
  const dock = $('dock');
  p.panels = { dock: !dock.classList.contains('hidden'), mini: dock.classList.contains('mini'), readout: !$('readout').classList.contains('hidden'),
               meters: !body.classList.contains('lv-nometers'), tune: !$('tune').classList.contains('hidden'), fx: !$('fx').classList.contains('hidden') };
  if (window.LVPad) Object.assign(p.panels, { pad: !!LVPad.state.open, padDock: LVPad.state.dock, padPage: LVPad.state.page });
  return p;
}

let cur = null, before = null;
function apply(v, o = {}) {
  if (typeof v === 'string') v = byId(v);
  if (!v || !v.parts) return false;
  const p = v.parts;
  if (!o.restore) before = capture();
  if ('fullscreen' in p) {
    if (p.fullscreen && !document.fullscreenElement) { const r = document.documentElement.requestFullscreen; r && r.call(document.documentElement).catch(() => {}); }
    else if (!p.fullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  if ('cursor' in p) body.classList.toggle('lv-nocursor', !p.cursor);
  if (p.layout && window.TYBLayout) TYBLayout.set(p.layout);
  if (p.logs) for (const c of logs()) { const L = p.logs[c.order]; if (!L) continue; c.setPrefs(L); if ('show' in L) c.show(!!L.show); }
  if (p.lyrics) { const ly = lyr(); if (ly && ly.modes.includes(p.lyrics)) ly.set(p.lyrics); }
  if ('focus' in p) focusSet(p.focus);
  const q = p.panels;
  if (q) {
    if ('pad' in q && window.LVPad) { if (q.padDock) LVPad.state.dock = q.padDock; if (q.padPage) LVPad.state.page = q.padPage;
      if (q.pad) LVPad.toggle(true); else if (LVPad.state.open) LVPad.toggle(false); }
    if ('tune' in q) $('tune').classList.toggle('hidden', !q.tune);
    if ('fx' in q) $('fx').classList.toggle('hidden', !q.fx);               // after the Pad: opening the Pad closes Effects
    if (!(p.focus > 0)) {
      if ('dock' in q) $('dock').classList.toggle('hidden', !q.dock);
      if ('readout' in q) $('readout').classList.toggle('hidden', !q.readout);
      if ('mini' in q && $('dock').classList.contains('mini') !== !!q.mini) $('dockMin').click();
    }
    if ('meters' in q) body.classList.toggle('lv-nometers', !q.meters);
  }
  cur = o.restore ? null : v.id;
  if (!o.quiet) toast(o.restore ? 'back to your layout' : 'view: ' + v.name + (o.slot ? '   (Alt+' + o.slot + ')' : ''));
  if (pane && !pane.classList.contains('hidden')) draw();
  return true;
}
const immersive = () => { const v = cur && byId(cur); return !!(v && (v.parts.focus > 0 || v.parts.fullscreen || v.parts.cursor === false)); };
function restore() { if (!before) return; const b = before; before = null; apply({ id: '_before', name: 'before', parts: b }, { restore: true }); }

// ---- your own Views
const slug = (s) => (s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'view');
function saveAs(name, songOnly, id) {
  name = (name || '').trim(); if (!name) return null;
  id = id || 'my-' + slug(name);
  const v = { id, name, note: 'saved ' + new Date().toISOString().slice(0, 10) + (songOnly ? ' · this song only' : ''), parts: capture() };
  if (v.parts.fullscreen === false) delete v.parts.fullscreen;                // don't drop out of fullscreen when recalled
  if (songOnly) v.song = packId();
  const i = db.custom.findIndex(x => x.id === id); if (i >= 0) db.custom[i] = v; else db.custom.push(v);
  persist(); cur = id; return v;
}
function remove(id) { db.custom = db.custom.filter(v => v.id !== id); for (const k in db.slots) if (db.slots[k] === id) delete db.slots[k]; persist(); }
function exportView(v) {
  const j = JSON.stringify({ id: v.id, name: v.name, note: v.note, parts: v.parts });
  const done = () => toast('copied: paste it into PRESETS in ui/views.js, or a pack\'s views: [ … ]');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(j).then(done, () => prompt('Copy this View:', j)); else prompt('Copy this View:', j);
}
function importView() {
  const s = prompt('Paste an exported View (JSON):'); if (!s) return;
  try { const v = JSON.parse(s); if (!v || typeof v.parts !== 'object') throw 0;
    v.name = String(v.name || 'Imported'); v.id = 'my-' + slug(v.id || v.name); if (PRESETS.some(x => x.id === v.id)) v.id += '-mine';
    const i = db.custom.findIndex(x => x.id === v.id); if (i >= 0) db.custom[i] = v; else db.custom.push(v); persist(); draw(); toast('imported: ' + v.name);
  } catch (e) { toast('that is not a View'); }
}

// ---- toast, button, picker
let toastEl, tt;
function toast(m) { if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'lvViewToast'; body.appendChild(toastEl); }
  toastEl.textContent = m; toastEl.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => toastEl.style.opacity = 0, 1600); }
let pane = null;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function draw() {
  if (!pane) return;
  const sl = slots(), keyOf = id => { const k = Object.keys(sl).find(n => sl[n] === id); return k ? 'Alt+' + k : ''; };
  const row = (v, mine) => `<div class="row${v.id === cur ? ' on' : ''}" data-id="${esc(v.id)}"><span class="k">${keyOf(v.id)}</span>
    <span class="n"><b>${esc(v.name)}</b>${v.song ? ' <span class="k">· this song</span>' : ''}<i>${esc(v.note || '')}</i></span>
    <span class="tools">${mine ? '<button data-a="over" title="Overwrite with the current layout">↻</button><button data-a="ren" title="Rename">✎</button>' : ''}<button data-a="exp" title="Export as JSON (to ship it as a preload)">⧉</button>${mine ? '<button data-a="del" title="Delete">✕</button>' : ''}</span></div>`;
  const shipped = ((C.pack() && C.pack().views) || []), mine = db.custom.filter(v => !v.song || v.song === packId());
  pane.innerHTML = `<div class="hd"><span>▣ views</span><button data-a="close" title="Close (\` or Esc)">✕</button></div>
    ${PRESETS.map(v => row(v, false)).join('')}
    ${shipped.length ? '<div class="sep">this song</div>' + shipped.map(v => row(Object.assign({ song: packId() }, v), false)).join('') : ''}
    <div class="sep">yours</div>${mine.length ? mine.map(v => row(v, true)).join('') : '<div class="k" style="padding:4px 8px">none yet: name the current layout below</div>'}
    <div class="ft"><input type="text" id="lvViewName" placeholder="name for the current layout" maxlength="40">
      <label><input type="checkbox" id="lvViewSong"> this song only</label><button data-a="save">Save view</button><button data-a="imp">Import…</button>
      <div class="hint">\` this list, then 1–9 · Alt+1–9 recall · Alt+Shift+1–9 save into a slot · Esc after Zen goes back · link: ?view=&lt;id&gt;</div></div>`;
}
function open(on) {
  if (!pane) {
    pane = document.createElement('div'); pane.id = 'lvViews'; pane.className = 'hidden'; body.appendChild(pane);
    pane.addEventListener('click', (e) => {
      const a = e.target.dataset && e.target.dataset.a, r = e.target.closest('.row'), id = r && r.dataset.id, v = id && byId(id);
      if (a === 'close') return open(false);
      if (a === 'save') { const n = $('lvViewName').value; if (!n.trim()) return $('lvViewName').focus(); const s = saveAs(n, $('lvViewSong').checked); draw(); toast('saved view: ' + s.name); return; }
      if (a === 'imp') return importView();
      if (!v) return;
      if (a === 'exp') return exportView(v);
      if (a === 'del') { if (confirm('Delete the view "' + v.name + '"?')) { remove(v.id); draw(); } return; }
      if (a === 'ren') { const n = prompt('New name:', v.name); if (n && n.trim()) { v.name = n.trim(); persist(); draw(); } return; }
      if (a === 'over') { saveAs(v.name, !!v.song, v.id); draw(); toast('updated: ' + v.name); return; }
      apply(v);
    });
    pane.addEventListener('keydown', (e) => { if (e.target.id === 'lvViewName' && e.key === 'Enter') pane.querySelector('[data-a=save]').click(); e.stopPropagation(); });
  }
  const show = on == null ? pane.classList.contains('hidden') : !!on;
  if (show) draw(); pane.classList.toggle('hidden', !show);
  if (btn) btn.classList.toggle('on', show);
}
let btn = null;
function button() {
  const ctl = $('controls'); if (!ctl || btn) return;
  btn = document.createElement('button'); btn.id = 'viewBtn'; btn.textContent = '▣ view'; btn.title = 'Views: saved layouts (Zen, Listen, Director, Inspector, Record, yours). Key: `';
  if (document.querySelector('.tybdock')) btn.className = 'tybdock';
  btn.onclick = () => open(); ctl.insertBefore(btn, $('dockMin') || null);
}
button();

// ---- keys
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
  const d = /^Digit([1-9])$/.exec(e.code);
  if (e.altKey && d) {
    if (window.LVPad && LVPad.state.open && !e.shiftKey) return;              // the open Pad keeps Alt+key = solo; use ` then the digit
    const n = d[1];
    if (e.shiftKey) { const v = saveAs('Slot ' + n, false, 'my-slot-' + n); db.slots[n] = v.id; persist(); toast('saved this layout to Alt+' + n); if (pane) draw(); }
    else { const v = byId(slots()[n]); if (v) apply(v, { slot: n }); else toast('Alt+' + n + ' is empty: Alt+Shift+' + n + ' saves the current layout there'); }
    e.preventDefault(); e.stopImmediatePropagation(); return;
  }
  if (e.altKey) return;
  if (d && !e.shiftKey && pane && !pane.classList.contains('hidden')) {     // with the list open, a plain digit picks that slot (` 2 = Zen, Pad open or not)
    const n = d[1], v = byId(slots()[n]); if (v) { open(false); apply(v, { slot: n }); }
    e.preventDefault(); e.stopImmediatePropagation(); return;
  }
  if (e.code === 'Backquote') { open(); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (e.code === 'Escape') {
    if (pane && !pane.classList.contains('hidden')) { open(false); e.stopImmediatePropagation(); return; }
    body.classList.remove('lv-nocursor');
    if (immersive()) { restore(); e.stopImmediatePropagation(); }
  }
}, true);
document.addEventListener('fullscreenchange', () => {                     // Esc in fullscreen is taken by the browser: leaving Zen's fullscreen goes back too
  if (!document.fullscreenElement && immersive() && byId(cur).parts.fullscreen) restore();
});

// ---- a song's opening View: ?view=<id> (first song only), else the pack's defaultView, else the public site's song list
// (window.SITE_SONGS[i].view, written by publish/build.py from songs.json). Re-checked whenever the song changes, and applied once the
// song's logs exist and stop appearing (or after 4 s for songs without logs).
const urlView = new URLSearchParams(location.search).get('view');
let urlUsed = false, bootPack = null, bootTimer = 0;
function wantFor(id) {
  if (urlView && !urlUsed) return urlView;
  const pk = C.pack(); if (pk && pk.defaultView) return pk.defaultView;
  const site = (window.SITE_SONGS || []).find(s => s.id === id); return site && site.view;
}
function boot() {
  const id = packId(), want = wantFor(id); bootPack = id; clearTimeout(bootTimer);
  if (!want) return;
  urlUsed = true;
  let n = 0, last = -1;
  const go = () => { if (packId() !== id) return; if (!byId(want)) return toast('no view called "' + want + '"');
    const k = logs().length;                                               // wait until the song's logs exist and stop appearing
    if ((k === 0 || k !== last) && n++ < 16) { last = k; bootTimer = setTimeout(go, 250); return; }
    apply(want); };
  bootTimer = setTimeout(go, 300);
}
C.onFrame(() => { if (packId() !== bootPack) boot(); });
window.LVViews = { list: all, apply, capture, save: saveAs, remove, open, presets: PRESETS, slots, current: () => cur };
})();
