(() => {
let on = true; const log = [];
const css = `
#cymLyr .w{transition:opacity .35s ease,transform .6s ease,color .5s,filter .6s,letter-spacing .8s}
#cymLyr .w.ghost.on{opacity:.62;filter:blur(.7px)}
#cymLyr .w.obs{border-bottom:1px solid rgba(255,247,230,.38)}
#cymLyr .w.bloom.now{animation:cymBloom .9s ease-out 1}
@keyframes cymBloom{0%{transform:scale(1);filter:blur(0)}35%{transform:scale(1.14);filter:blur(1.2px)}100%{transform:scale(1);filter:blur(0)}}
@media (prefers-reduced-motion:reduce){#cymLyr .w.bloom.now{animation:none}}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
const q = (x) => Math.round(x * 100) / 100;
function apply(el, w, k, n, line) {
  const T = window.VizTale; if (!on || !T || !T.at) return;
  const f = T.at(w.start != null ? w.start : line.start); if (!f) return;
  const why = [], s = el.style;
  const lift = Math.max(f.burst, 0.8 * f.flash);
  if (lift > 0.45) { s.fontSize = (lift > 0.7 ? 1.16 : 1.08) + 'em'; why.push('burst ' + q(lift)); if (lift > 0.7) el.classList.add('bloom'); }   // two steps only, so a line never looks ragged
  if (f.val > 0.2) { s.color = '#ffe0a6'; why.push('warm'); } else if (f.val < -0.2) { s.color = '#bfe6ff'; why.push('cool'); }
  if (f.hum > 0.2) { s.textShadow = '0 0 ' + Math.round(6 + 16 * f.hum) + 'px rgba(255,196,120,' + q(0.22 + 0.4 * f.hum) + ')'; why.push('hum ' + q(f.hum)); }
  if (f.ghost > 0.3) { el.classList.add('ghost'); s.letterSpacing = q(0.02 + 0.1 * f.ghost) + 'em'; why.push('ghost ' + q(f.ghost)); }
  if (f.obs > 0.5 && k === n - 1) { el.classList.add('obs'); why.push('observed'); }
  if (f.E > 0.8) { s.fontWeight = '400'; why.push('E ' + q(f.E)); }
  if (f.gap > 0.5) { s.filter = 'blur(.5px)'; s.opacity = ''; why.push('gap ' + q(f.gap)); }
  if (why.length) { log.push({ t: q(w.start), w: w.text, why: why.join(', ') }); if (log.length > 400) log.shift(); }
}
addEventListener('keydown', (e) => {
  const C = window.LVC; if (!C || !C.pack() || !C.pack().prism) return;
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
  if (e.code === 'KeyY') { on = !on; document.getElementById('cymLyr') && (document.getElementById('cymLyr').dataset.style = on ? 'on' : 'off'); e.preventDefault(); }
}, true);

const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const SEC_STYLE = (p) => (p && p.lyricStyles) || {};
function framed(info) {
  const C = window.LVC, S = window.CymLyrState, F = window.VizType && VizType.fns, T = window.VizTale; if (!C || !S || !F || !on) return;
  const pk = C.pack(); if (!pk || !pk.prism) return;
  const name = SEC_STYLE(pk)[S.section] || 'rise', st = F[name]; if (!st) return;
  const t = info.t, line = S.line, ws = S.list;
  const last = ws.length ? (ws[ws.length - 1].end != null ? ws[ws.length - 1].end : line.end) : line.end;
  const K = { kick: 0.5 * (T && T.state && T.state.on ? T.state.burst : 0), exit: clamp01((t - last - 0.4) / (st.exit || 1)), enter: 1, hue: 0 };
  const amp = { rail: 0.28, fold: 0.5, wave: 0.5, ember: 0.5 }[name] || 0.55;   // calm: the tool's own amplitudes, held to about half (the rail's long sweep to a quarter)
  S.words.forEach((wd, i) => {
    const w = ws[i]; if (!w) return;
    const W = { i, start: w.start, end: w.end != null ? w.end : w.start + 0.4, text: String(w.text), letters: [] };
    const cs = wd.el.children; let gi = 0;
    for (let k = 0; k < cs.length; k++) W.letters.push({ ch: cs[k].textContent, k, gi: gi++, t: W.start + (W.end - W.start) * Math.min(0.85, k / Math.max(1, cs.length)) });
    if (st.word) put(wd.el, st.word(W, t, line, K), amp);
    if (st.letter) for (let k = 0; k < cs.length; k++) put(cs[k], st.letter(W.letters[k], t, W, line, K), amp, true);
  });
}
function put(el, o, amp, letter) {
  if (!o) return; let tr = '';
  if (o.x || o.y) tr += 'translate(' + ((o.x || 0) * amp).toFixed(3) + 'em,' + ((o.y || 0) * amp).toFixed(3) + 'em) ';
  if (o.s != null && o.s !== 1) tr += 'scale(' + (1 + (o.s - 1) * amp).toFixed(3) + ') ';
  if (o.rot) tr += 'rotate(' + (o.rot * amp).toFixed(1) + 'deg) ';
  if (o.rx) tr += 'rotateX(' + (o.rx * amp).toFixed(1) + 'deg) ';
  if (o.ry) tr += 'rotateY(' + (o.ry * amp).toFixed(1) + 'deg) ';
  if (tr || el.style.transform) el.style.transform = tr || 'none';
  if (o.ls != null) el.style.letterSpacing = o.ls.toFixed(3) + 'em';
  if (o.sh !== undefined) el.style.textShadow = o.sh;
  if (o.col) el.style.color = o.col;
  if (o.it) el.style.fontStyle = 'italic';
  if (o.origin) el.style.transformOrigin = o.origin;
  if (o.blur != null && !(letter && el.classList.contains('gone'))) el.style.filter = o.blur > 0.05 ? 'blur(' + Math.min(1.4, o.blur * 0.4).toFixed(2) + 'px)' : '';   // unsung words stay readable
}
function wire() { if (!window.LVC || !LVC.onFrame) return setTimeout(wire, 100); LVC.onFrame(framed); }
wire();
window.CymStyle = { apply, on: () => on, report: () => log.slice() };
})();
