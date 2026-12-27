// lighten unprison: the Sonic Kaleidoscope as a layer. It sits over the particles and under the patterns, and it follows this player's clock.
// It shows for the song's own look and its thirteen kaleidoscope looks; any other look hands the screen back to the engine.
(() => {
const ID = 'lighten-unprison'; let el = null, K = null, on = false, forms = null, pick = -1;
function make() {
  el = document.createElement('iframe'); el.id = 'luKal'; el.title = 'The Sonic Kaleidoscope'; el.tabIndex = -1; el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;pointer-events:none;background:#050609;opacity:0;transition:opacity .8s';
  el.src = 'songs/lighten-unprison/kaleidoscope/index.html'; const f = document.getElementById('forms'); f.parentNode.insertBefore(el, f);
}
addEventListener('kal', () => { K = el && el.contentWindow.KAL; if (K && pick >= 0) K.look(pick); });
const show = (v) => {
  if (v === on) return; on = v; const P = window.LVC.pack(); document.body.classList.toggle('lu-kal', v);
  if (v) { if (!el) make(); el.style.display = ''; requestAnimationFrame(() => { el.style.opacity = 1; }); } else if (el) { el.style.opacity = 0; setTimeout(() => { if (!on) el.style.display = 'none'; }, 800); }
  const S = (window.VIZ_PACKS || []).find((p) => p.id === ID).sections; if (!forms) forms = S.map((s) => s.forms); S.forEach((s, i) => { s.forms = v ? [] : forms[i]; });
};
const css = document.createElement('style'); css.textContent = 'body.lu-kal #lyric,body.lu-kal #lyricStage,body.lu-kal #typefx,body.lu-kal #gl{visibility:hidden!important}'; document.head.appendChild(css);
(window.DK_SONGLOOKS = window.DK_SONGLOOKS || {})[ID] = {
  list: () => K ? K.looks : [], current: () => on ? pick : -2,
  apply(i) { pick = i; if (window.LVLooks && LVLooks.current() !== 'mine') LVLooks.apply('mine'); if (K) i < 0 ? K.song() : K.look(i); },
};
let words = null;
function frame() {
  const C = window.LVC, mine = !window.LVLooks || LVLooks.current() === 'mine'; show(C.pack().id === ID && mine);
  const w = !document.body.classList.contains('dk-nowords') && C.tune.lyricsOn !== 0; if (K && w !== words) { words = w; K.words(w); }
}
const wire = () => { if (!window.LVC || !LVC.onFrame) return setTimeout(wire, 100); LVC.onFrame(() => { try { frame(); } catch (e) { console.error('lukaleido', e); } }); }; wire();
})();
