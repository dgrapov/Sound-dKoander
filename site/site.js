// Sound dKoander: public site layer (loaded after the packs, before the player starts).
// 1) picks the song from ?song=<id> (or the first in SITE_SONGS), 2) preloads its timing (word-by-word lyrics),
// 3) shows a swipeable carousel of song cards: run the experiment (no sound, no upload) or watch on YouTube; dismiss to just use the tool.
// The player itself is unchanged: this only drives its own controls (#file, #play) like a person would.
(() => {
const SONGS = window.SITE_SONGS || [], VIDEOS = window.SITE_VIDEOS || [];
const q = new URLSearchParams(location.search);
const song = SONGS.find((s) => s.id === q.get('song')) || SONGS[0];
if (!song) return;
try { localStorage.setItem('livevis:lastPack', JSON.stringify(song.id)); } catch (e) {}
// Preload every available song: word timing into the player's store, and each song's analysis (spectra) in the background,
// so switching songs is instant and the experiment runs with no sound and no waiting.
for (const s of SONGS) {
  try {
    const T = window.VIZ_TIMING && window.VIZ_TIMING[s.id], k = 'livevis:' + s.id + ':timing';
    const cur = JSON.parse(localStorage.getItem(k) || 'null');
    if (T && (!cur || cur._site !== T._site || q.has('fresh'))) {
      localStorage.setItem(k, JSON.stringify(T));
      localStorage.removeItem('livevis:' + s.id + ':starts');
    }
  } catch (e) {}
}
function preloadAll() {
  for (const p of (window.VIZ_PACKS || [])) {
    if (!p.spectra || (window.VIZ_SPECTRA && window.VIZ_SPECTRA[p.id])) continue;
    const sc = document.createElement('script'); sc.src = p.spectra; sc.async = true; document.head.appendChild(sc);
  }
}

const css = `
#sdk{position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 40%,rgba(40,16,70,.78),rgba(4,3,10,.92));backdrop-filter:blur(8px);font:15px/1.5 Inter,system-ui,sans-serif;color:#f4efe6;animation:sdkIn .35s ease}
@keyframes sdkIn{from{opacity:0}to{opacity:1}}
#sdk.out{opacity:0;pointer-events:none;transition:opacity .25s}
#sdk .top{position:absolute;top:14px;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:0 18px;letter-spacing:.22em;font-weight:300;font-size:13px;color:rgba(244,239,230,.7)}
#sdk .x{all:unset;cursor:pointer;padding:8px 14px;border-radius:99px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);letter-spacing:.02em;font-size:13.5px;color:#f4efe6}
#sdk .x:hover{background:rgba(255,255,255,.18)}
#sdk .rail{display:flex;gap:22px;overflow-x:auto;scroll-snap-type:x mandatory;width:100%;padding:56px max(8vw,calc(50vw - 170px)) 24px;scrollbar-width:none;-webkit-overflow-scrolling:touch;box-sizing:border-box}
#sdk .rail::-webkit-scrollbar{display:none}
#sdk .c{flex:0 0 340px;scroll-snap-align:center;border-radius:18px;overflow:hidden;background:rgba(16,11,32,.92);border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 70px rgba(0,0,0,.55);transform:scale(.9);opacity:.55;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .35s,border-color .35s;display:flex;flex-direction:column}
#sdk .c.on{transform:scale(1);opacity:1;border-color:rgba(255,46,136,.6)}
#sdk .c .im{position:relative;aspect-ratio:16/9;background:#07060f center/cover no-repeat}
#sdk .c .im i{position:absolute;left:10px;top:10px;font:normal 11px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:5px 8px;border-radius:99px;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.25)}
#sdk .c .im i.live{background:#ff2e88;border-color:#ff2e88}
#sdk .c .in{padding:14px 18px 18px;display:flex;flex-direction:column;gap:8px;flex:1}
#sdk h2{margin:0;font-weight:300;letter-spacing:.14em;font-size:19px}
#sdk .c p{margin:0;font-size:13.5px;color:rgba(244,239,230,.72)}
#sdk .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:6px}
#sdk .b{all:unset;cursor:pointer;padding:8px 13px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);font-size:13.5px;color:#f4efe6}
#sdk .b:hover{background:rgba(255,255,255,.17)}
#sdk .b.main{background:#ff2e88;border-color:#ff2e88}
#sdk .b.main:hover{background:#ff4d9a}
#sdk .nav{display:flex;align-items:center;gap:14px;margin-top:4px}
#sdk .arr{all:unset;cursor:pointer;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-size:18px}
#sdk .arr:hover{background:rgba(255,255,255,.16)}
#sdk .dots{display:flex;gap:8px}
#sdk .dots b{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.28);cursor:pointer;transition:all .25s}
#sdk .dots b.on{background:#ff2e88;width:22px;border-radius:6px}
#sdk .hint{margin-top:12px;font-size:12px;color:rgba(244,239,230,.5);text-align:center;padding:0 16px}
#sdk kbd{font:inherit;border:1px solid rgba(255,255,255,.25);border-radius:4px;padding:0 4px}
#sdkPill{position:fixed;right:14px;bottom:14px;z-index:998;all:unset;cursor:pointer;position:fixed;right:14px;bottom:14px;z-index:998;padding:9px 15px;border-radius:99px;background:rgba(14,10,28,.88);border:1px solid rgba(255,46,136,.6);color:#f4efe6;font:13.5px Inter,system-ui,sans-serif;backdrop-filter:blur(6px)}
#sdkPill:hover{background:rgba(255,46,136,.35)}
label.btn:has(#file),#timingBtn{display:none!important}
@media(max-width:520px){#sdk .c{flex-basis:78vw}}`;

const ytId = (u) => (String(u).match(/youtu\.be\/([\w-]+)|[?&]v=([\w-]+)/) || []).slice(1).find(Boolean);
// One carousel: the live songs first (playable here), then the channel's other videos (watch on YouTube), then About.
function cards() {
  const live = SONGS.map((s) => ({ kind: 'live', id: s.id, title: s.title, blurb: s.blurb, img: s.cover, yt: s.youtube }));
  const liveUrls = new Set(SONGS.map((s) => s.youtube));
  const vids = VIDEOS.filter((v) => !liveUrls.has(v.url)).map((v) => ({ kind: 'yt', title: v.title, yt: v.url, img: 'https://img.youtube.com/vi/' + ytId(v.url) + '/hqdefault.jpg' }));
  return live.concat(vids, [{ kind: 'about' }]);
}

function build() {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const list = cards(), channel = window.SITE_CHANNEL || 'https://www.youtube.com/@dKoan-hashimoto';
  const el = document.createElement('div'); el.id = 'sdk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Choose a song');
  const cardHtml = (c, i) => {
    if (c.kind === 'about') return `<div class="c" data-i="${i}"><div class="im" style="background-image:url(assets/banner.jpg)"></div><div class="in"><h2>Sound dKoander</h2><p>A live, audio-reactive visualizer from the dKoan experiments, where a person and an AI make songs together. The AI says what it did and why.</p><div class="row"><a class="b main" href="${channel}" target="_blank" rel="noopener">▶ dKoan on YouTube</a><a class="b" href="${window.SITE_REPO || '#'}" target="_blank" rel="noopener">About / GitHub</a></div></div></div>`;
    const tag = c.kind === 'live' ? '<i class="live">Live experiment</i>' : '<i>On YouTube</i>';
    const blurb = c.kind === 'live' ? c.blurb : 'Watch it on the channel.';
    const row = c.kind === 'live'
      ? `<button class="b main" data-go="${c.id}">▶ Experiment</button>${c.yt ? `<a class="b" href="${c.yt}" target="_blank" rel="noopener">Watch on YouTube</a>` : ''}`
      : `<a class="b main" href="${c.yt}" target="_blank" rel="noopener">▶ Watch on YouTube</a>`;
    return `<div class="c" data-i="${i}"><div class="im" style="background-image:url('${c.img}')">${tag}</div><div class="in"><h2>${c.title}</h2><p>${blurb}</p><div class="row">${row}</div></div></div>`;
  };
  el.innerHTML = `<div class="top"><span>SOUND dKOANDER</span><button class="x" id="sdkX">✕ Just show me the tool</button></div>
    <div class="rail" id="sdkRail">${list.map(cardHtml).join('')}</div>
    <div class="nav"><button class="arr" id="sdkL" aria-label="Previous">‹</button><div class="dots" id="sdkDots">${list.map((_, i) => `<b data-i="${i}"></b>`).join('')}</div><button class="arr" id="sdkR" aria-label="Next">›</button></div>
    <p class="hint">Experiment runs the visuals on a synthetic groove at the song's tempo. The songs themselves aren't hosted, so there's nothing to upload.<br><kbd>←</kbd> <kbd>→</kbd> browse · <kbd>Enter</kbd> experiment · <kbd>Esc</kbd> close</p>`;
  document.body.appendChild(el);
  const pill = document.createElement('button'); pill.id = 'sdkPill'; pill.textContent = '♫ Songs'; pill.style.display = 'none'; document.body.appendChild(pill);

  const rail = el.querySelector('#sdkRail'), cs = [...rail.querySelectorAll('.c')], dots = [...el.querySelectorAll('#sdkDots b')];
  let cur = Math.max(0, list.findIndex((c) => c.id === song.id));
  const mark = (i) => { cur = i; cs.forEach((c, k) => c.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
  const go = (i) => { i = Math.min(cs.length - 1, Math.max(0, i)); mark(i); cs[i].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); };
  let t; rail.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => {
    const mid = rail.scrollLeft + rail.clientWidth / 2; let best = 0, bd = 1e9;
    cs.forEach((c, k) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = k; } }); mark(best); }, 60); });
  cs.forEach((c, k) => c.addEventListener('click', (e) => { if (!e.target.closest('a,button')) go(k); }));
  dots.forEach((d, k) => d.onclick = () => go(k));
  el.querySelector('#sdkL').onclick = () => go(cur - 1); el.querySelector('#sdkR').onclick = () => go(cur + 1);

  const open = () => { el.classList.remove('out'); pill.style.display = 'none'; go(cur); };
  const close = () => { el.classList.add('out'); pill.style.display = ''; };
  pill.onclick = open; el.querySelector('#sdkX').onclick = close;
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  const experiment = (id) => {
    const sel = document.getElementById('pack');
    if (sel && sel.value !== id) { sel.value = id; sel.dispatchEvent(new Event('change')); }
    close(); const play = document.getElementById('play'); play && play.click();
  };
  el.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => experiment(b.dataset.go));
  addEventListener('keydown', (e) => {
    if (el.classList.contains('out')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(cur + 1);
    else if (e.key === 'ArrowLeft') go(cur - 1);
    else if (e.key === 'Enter' && list[cur].kind === 'live') experiment(list[cur].id);
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  go(cur);
  preloadAll();
}
if (document.readyState === 'complete') build(); else addEventListener('load', build);
})();
