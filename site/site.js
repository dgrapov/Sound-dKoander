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
#sdk{position:fixed;inset:0;z-index:999;overflow:hidden;background:#05040c;color:#f4efe6;font:15px/1.5 Inter,system-ui,sans-serif;animation:sdkIn .5s ease;user-select:none;-webkit-user-select:none}
@keyframes sdkIn{from{opacity:0}to{opacity:1}}
#sdk.out{opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s}
#sdkBg{position:absolute;inset:0;width:100%;height:100%;display:block}
#sdk .top{position:absolute;top:0;left:0;right:0;z-index:5;display:flex;justify-content:space-between;align-items:center;padding:14px 20px;pointer-events:none}
#sdk .brand{display:flex;align-items:center;gap:12px;letter-spacing:.3em;font-weight:300;font-size:13px;color:rgba(244,239,230,.85)}
#sdk .gem{width:18px;height:18px;background:conic-gradient(from 20deg,#ff2e88,#ffd34d,#19e3ff,#9b5cff,#ff2e88);clip-path:polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%);animation:gemSpin 6s linear infinite}
@keyframes gemSpin{to{filter:hue-rotate(360deg)}}
#sdk .x{all:unset;pointer-events:auto;cursor:pointer;padding:9px 18px 9px 22px;font-size:13.5px;color:#f4efe6;background:linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,.05));clip-path:polygon(12px 0,100% 0,calc(100% - 12px) 100%,0 100%);transition:background .2s,transform .2s}
#sdk .x:hover{background:linear-gradient(135deg,rgba(255,46,136,.55),rgba(155,92,255,.4));transform:translateX(-3px)}
#sdk .scene{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;perspective:1800px;perspective-origin:50% 42%;cursor:grab;touch-action:pan-y;padding-bottom:72px;box-sizing:border-box}
#sdk .ring{position:relative;width:var(--cw);height:var(--ch);transform-style:preserve-3d;will-change:transform}
#sdk .c{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:rotateY(var(--a)) translateZ(var(--R));--cut:18px;clip-path:polygon(var(--cut) 0,calc(100% - var(--cut)) 0,100% var(--cut),100% calc(100% - var(--cut)),calc(100% - var(--cut)) 100%,var(--cut) 100%,0 calc(100% - var(--cut)),0 var(--cut));background:linear-gradient(140deg,hsl(var(--h) 95% 68%),rgba(255,255,255,.22) 40%,hsl(calc(var(--h) + 70) 95% 62%) 75%,rgba(255,255,255,.18))}
#sdk .c::after{content:'';position:absolute;inset:0;background:#05040c;opacity:calc(var(--k,0) * .62);pointer-events:none;z-index:9}
#sdk .ci{position:absolute;inset:1.5px;--cut2:17px;clip-path:polygon(var(--cut2) 0,calc(100% - var(--cut2)) 0,100% var(--cut2),100% calc(100% - var(--cut2)),calc(100% - var(--cut2)) 100%,var(--cut2) 100%,0 calc(100% - var(--cut2)),0 var(--cut2));background:linear-gradient(180deg,rgba(18,12,38,.96),rgba(9,6,20,.98));display:flex;flex-direction:column;transition:transform .18s ease-out;transform:perspective(900px) rotateX(var(--tx,0deg)) rotateY(var(--ty,0deg))}
#sdk .ci::before{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.09) 1px,transparent 1px),linear-gradient(60deg,transparent 49.4%,rgba(255,255,255,.07) 50%,transparent 50.6%);background-size:24px 24px,24px 24px,48px 28px;-webkit-mask-image:radial-gradient(circle 150px at var(--mx,50%) var(--my,65%),#000,transparent);mask-image:radial-gradient(circle 150px at var(--mx,50%) var(--my,65%),#000,transparent);opacity:0;transition:opacity .35s}
#sdk .c:hover .ci::before{opacity:1}
#sdk .im{position:relative;aspect-ratio:16/9;flex:none;background:#07060f center/cover no-repeat;overflow:hidden}
#sdk .im::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle 90px at var(--ix,50%) var(--iy,50%),rgba(255,255,255,.28),transparent);mix-blend-mode:screen;opacity:0;transition:opacity .3s}
#sdk .c:hover .im::after{opacity:1}
#sdk .fx{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
#sdk .fx polygon{fill:hsl(var(--h) 100% 72%);fill-opacity:0;stroke:#fff;stroke-opacity:.12;stroke-width:.35;vector-effect:non-scaling-stroke}
#sdk .tag{position:absolute;left:10px;top:10px;z-index:3;font:normal 10.5px/1 Inter,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;padding:6px 10px 6px 12px;background:rgba(0,0,0,.62);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}
#sdk .tag.live{background:linear-gradient(90deg,#ff2e88,#9b5cff)}
#sdk .in{position:relative;z-index:2;padding:14px 20px 20px;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}
#sdk h2{margin:0;font-weight:300;letter-spacing:.14em;font-size:19px}
#sdk .c p{margin:0;font-size:13.2px;line-height:1.45;color:rgba(244,239,230,.74);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
#sdk .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:6px}
#sdk .b{all:unset;cursor:pointer;padding:9px 18px 9px 20px;font-size:13.2px;color:#f4efe6;background:linear-gradient(135deg,rgba(255,255,255,.18),rgba(255,255,255,.06));clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);transition:filter .2s,transform .2s}
#sdk .b:hover{filter:brightness(1.35);transform:translateY(-2px)}
#sdk .b.main{background:linear-gradient(135deg,hsl(var(--h) 95% 58%),hsl(calc(var(--h) + 55) 90% 52%));color:#fff}
#sdk .nav{position:absolute;left:0;right:0;bottom:16px;z-index:5;display:flex;flex-direction:column;align-items:center;gap:8px}
#sdk .navrow{display:flex;align-items:center;gap:16px}
#sdk .arr{all:unset;cursor:pointer;width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-size:19px;background:linear-gradient(135deg,rgba(255,255,255,.2),rgba(255,255,255,.05));clip-path:polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%);transition:filter .2s,transform .2s}
#sdk .arr:hover{filter:brightness(1.5);transform:scale(1.1)}
#sdk .dots{display:flex;gap:11px;align-items:center}
#sdk .dots b{width:11px;height:11px;background:rgba(255,255,255,.3);transform:rotate(45deg);cursor:pointer;transition:all .3s}
#sdk .dots b:hover{background:rgba(255,255,255,.65)}
#sdk .dots b.on{background:hsl(var(--cur) 95% 65%);transform:rotate(45deg) scale(1.55);box-shadow:0 0 12px hsl(var(--cur) 95% 65%)}
#sdk .now{font-size:12.5px;letter-spacing:.22em;text-transform:uppercase;color:rgba(244,239,230,.75);min-height:1.4em}
#sdk .hint{font-size:11.5px;color:rgba(244,239,230,.45);text-align:center;padding:0 16px}
#sdk kbd{font:inherit;border:1px solid rgba(255,255,255,.25);border-radius:4px;padding:0 4px}
#sdkPill{all:unset;cursor:pointer;position:fixed;right:16px;bottom:16px;z-index:998;padding:11px 20px 11px 26px;font:13.5px Inter,system-ui,sans-serif;color:#f4efe6;background:linear-gradient(135deg,#ff2e88,#9b5cff);clip-path:polygon(14px 0,100% 0,calc(100% - 14px) 100%,0 100%);transition:filter .2s,transform .2s}
#sdkPill:hover{filter:brightness(1.25);transform:translateY(-2px)}
#sdk .xs{display:none}@media(max-width:520px){#sdk .xl{display:none}#sdk .xs{display:inline}}
label.btn:has(#file),#timingBtn{display:none!important}
@media(prefers-reduced-motion:reduce){#sdk .gem{animation:none}}`;

const ytId = (u) => (String(u).match(/youtu\.be\/([\w-]+)|[?&]v=([\w-]+)/) || []).slice(1).find(Boolean);
const HUES = [335, 190, 48, 268, 150, 18, 212];
// Cards follow the channel order (newest first). Songs that have a live pack get an Experiment button; the rest link to YouTube.
function cards() {
  const byUrl = new Map(SONGS.map((s) => [s.youtube, s]));
  const out = VIDEOS.map((v) => {
    const s = byUrl.get(v.url);
    if (s) return { kind: 'live', id: s.id, title: s.title, blurb: s.blurb, img: s.cover, yt: s.youtube };
    return { kind: 'yt', title: v.title, blurb: v.blurb || 'Watch it on the channel.', yt: v.url, img: 'https://img.youtube.com/vi/' + ytId(v.url) + '/hqdefault.jpg' };
  });
  SONGS.forEach((s) => { if (!out.some((c) => c.id === s.id)) out.unshift({ kind: 'live', id: s.id, title: s.title, blurb: s.blurb, img: s.cover, yt: s.youtube }); });
  return out.concat([{ kind: 'about' }]);
}

function build() {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const list = cards(), N = list.length, STEP = 360 / N, channel = window.SITE_CHANNEL || 'https://www.youtube.com/@dKoan-hashimoto';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = document.createElement('div'); el.id = 'sdk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Choose a song');
  const cardHtml = (c, i) => {
    const h = HUES[i % HUES.length], style = `--a:${(i * STEP).toFixed(3)}deg;--h:${h}`;
    let img, tag, title, blurb, row;
    if (c.kind === 'about') {
      img = 'assets/banner.jpg'; tag = '<i class="tag">dKoan</i>'; title = 'Sound dKoander';
      blurb = 'A live, audio-reactive visualizer from the dKoan experiments, where a person and an AI make songs together. The AI says what it did and why.';
      row = `<a class="b main" href="${channel}" target="_blank" rel="noopener">▶ dKoan on YouTube</a><a class="b" href="${window.SITE_REPO || '#'}" target="_blank" rel="noopener">GitHub</a>`;
    } else {
      img = c.img; title = c.title; blurb = c.blurb || '';
      tag = c.kind === 'live' ? '<i class="tag live">Live, with sound</i>' : '<i class="tag">On YouTube</i>';
      row = c.kind === 'live'
        ? `<button class="b main" data-go="${c.id}">▶ Play it live</button>${c.yt ? `<a class="b" href="${c.yt}" target="_blank" rel="noopener">YouTube</a>` : ''}`
        : `<a class="b main" href="${c.yt}" target="_blank" rel="noopener">▶ Watch on YouTube</a>`;
    }
    return `<div class="c" data-i="${i}" style="${style}"><div class="ci"><div class="im" style="background-image:url('${img}')"><svg class="fx" viewBox="0 0 160 90" preserveAspectRatio="none"></svg>${tag}</div><div class="in"><h2>${title}</h2><p>${blurb}</p><div class="row">${row}</div></div></div></div>`;
  };
  el.innerHTML = `<canvas id="sdkBg"></canvas>
    <div class="top"><span class="brand"><span class="gem"></span>SOUND dKOANDER</span><button class="x" id="sdkX">✕ <span class="xl">Just show me the tool</span><span class="xs">Close</span></button></div>
    <div class="scene" id="sdkScene"><div class="ring" id="sdkRing">${list.map(cardHtml).join('')}</div></div>
    <div class="nav"><div class="navrow"><button class="arr" id="sdkL" aria-label="Previous">‹</button><div class="dots" id="sdkDots">${list.map((_, i) => `<b data-i="${i}"></b>`).join('')}</div><button class="arr" id="sdkR" aria-label="Next">›</button></div>
    <div class="now" id="sdkNow"></div>
    <div class="hint">Play a live song here, or watch the others on YouTube. Drag or scroll the crystal · <kbd>←</kbd> <kbd>→</kbd> · <kbd>Enter</kbd> play · <kbd>Esc</kbd> close</div></div>`;
  document.body.appendChild(el);
  const pill = document.createElement('button'); pill.id = 'sdkPill'; pill.textContent = '♫ Songs'; pill.style.display = 'none'; document.body.appendChild(pill);

  const $q = (s) => el.querySelector(s), ring = $q('#sdkRing'), scene = $q('#sdkScene'), cv = $q('#sdkBg'), g = cv.getContext('2d');
  const faces = [...ring.querySelectorAll('.c')], dots = [...el.querySelectorAll('#sdkDots b')], now = $q('#sdkNow');

  // ---- facet grids on every card image (triangulated panels that light up under the pointer) ----
  const COLS = 8, ROWS = 4, DX = 160 / COLS, DY = 90 / ROWS, NS = 'http://www.w3.org/2000/svg';
  const grids = faces.map((f) => {
    const svg = f.querySelector('.fx'), polys = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = c * DX, y = r * DY, a = [x, y], b = [x + DX, y], d = [x + DX, y + DY], e = [x, y + DY];
      const tris = (c + r) % 2 ? [[a, b, d], [a, d, e]] : [[a, b, e], [b, d, e]];
      tris.forEach((t) => { const p = document.createElementNS(NS, 'polygon'); p.setAttribute('points', t.map((q) => q.join(',')).join(' ')); svg.appendChild(p); polys.push({ p, cx: (t[0][0] + t[1][0] + t[2][0]) / 3, cy: (t[0][1] + t[1][1] + t[2][1]) / 3 }); });
    }
    return { polys, hover: null };
  });
  faces.forEach((f, i) => {
    const im = f.querySelector('.im'), ci = f.querySelector('.ci');
    im.addEventListener('pointermove', (e) => { const r = im.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; grids[i].hover = { x: px * 160, y: py * 90 }; im.style.setProperty('--ix', px * 100 + '%'); im.style.setProperty('--iy', py * 100 + '%'); });
    im.addEventListener('pointerleave', () => { grids[i].hover = null; });
    f.addEventListener('pointermove', (e) => { if (drag) return; const r = ci.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; ci.style.setProperty('--mx', px * 100 + '%'); ci.style.setProperty('--my', py * 100 + '%'); ci.style.setProperty('--ty', ((px - .5) * 9).toFixed(2) + 'deg'); ci.style.setProperty('--tx', ((.5 - py) * 7).toFixed(2) + 'deg'); });
    f.addEventListener('pointerleave', () => { ci.style.setProperty('--ty', '0deg'); ci.style.setProperty('--tx', '0deg'); });
  });

  // ---- layout: the cards are the faces of a rotating prism ----
  let cw = 320, R = 340;
  function layout() {
    cw = Math.max(236, Math.min(340, innerWidth * .78, (innerHeight - 215) / 1.3));
    const ch = cw * 1.3; R = (cw / 2) / Math.tan(Math.PI / N) + 30;
    el.style.setProperty('--cw', cw + 'px'); el.style.setProperty('--ch', ch + 'px'); el.style.setProperty('--R', R + 'px');
    ring.style.setProperty('--R', R + 'px'); faces.forEach((f) => f.style.setProperty('--R', R + 'px'));
    const dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  layout(); addEventListener('resize', layout);

  // ---- rotation, drag, snapping ----
  let cur = Math.max(0, list.findIndex((c) => c.id === song.id && q.has('song')));
  let rot = cur * STEP, target = rot, drag = null, moved = 0, vel = 0, lastWheel = 0;
  const mod = (a, n) => ((a % n) + n) % n;
  const idx = () => mod(Math.round(rot / STEP), N);
  function mark() {
    const i = idx(); if (i === cur && now.textContent) return; cur = i; el.style.setProperty('--cur', HUES[i % HUES.length]);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    const c = list[i]; now.textContent = c.kind === 'about' ? 'About' : c.title;
  }
  const go = (i) => { let d = mod(i - idx(), N); if (d > N / 2) d -= N; target = Math.round(rot / STEP) * STEP + d * STEP; };
  const step = (n) => { target = Math.round(target / STEP) * STEP + n * STEP; };
  scene.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a,button')) return;
    drag = { x: e.clientX, rot0: rot, lx: e.clientX, lt: performance.now() }; moved = 0; vel = 0; scene.style.cursor = 'grabbing';
    try { scene.setPointerCapture(e.pointerId); } catch (_) {}
  });
  scene.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true;
    if (!drag) return;
    const dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx));
    rot = target = drag.rot0 - dx * (STEP / (cw * .95));
    const t = performance.now(), dt = Math.max(1, t - drag.lt); vel = .8 * vel + .2 * (-(e.clientX - drag.lx) * (STEP / (cw * .95)) / dt); drag.lx = e.clientX; drag.lt = t;
  });
  const endDrag = (e) => {
    if (!drag) return; scene.style.cursor = '';
    if (moved < 6) { const f = document.elementFromPoint(e.clientX, e.clientY), face = f && f.closest && f.closest('.c'); drag = null; if (face) go(+face.dataset.i); return; }
    target = Math.round((rot + Math.max(-STEP * 1.2, Math.min(STEP * 1.2, vel * 160))) / STEP) * STEP; drag = null;
  };
  scene.addEventListener('pointerup', endDrag); scene.addEventListener('pointercancel', endDrag);
  scene.addEventListener('pointerleave', () => { pointer.on = false; });
  scene.addEventListener('wheel', (e) => { e.preventDefault(); const t = performance.now(); if (t - lastWheel < 380) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) < 8) return; lastWheel = t; step(d > 0 ? 1 : -1); }, { passive: false });
  dots.forEach((d, k) => d.onclick = () => go(k));
  $q('#sdkL').onclick = () => step(-1); $q('#sdkR').onclick = () => step(1);

  // ---- alive background: a lattice that keeps changing geometry (hexagon -> rings -> phyllotaxis -> knot) ----
  const NP = 127, pointer = { x: innerWidth / 2, y: innerHeight / 2, on: false }, waves = [];
  const modes = [[], [], [], []], RM = [.2, .2, .2, .13];
  { let n = 0;
    for (let k = 0; k <= 6; k++) for (let j = 0; j < Math.max(1, 6 * k); j++) {
      // ring layout
      const a = k ? (j / (6 * k)) * Math.PI * 2 - Math.PI / 2 : 0, rr = k / 6;
      modes[1].push([Math.cos(a) * rr, Math.sin(a) * rr]);
      // hexagon layout: same ring index, placed on the hexagon's perimeter
      if (!k) modes[0].push([0, 0]); else {
        const side = Math.floor(j / k), t = (j % k) / k, ang = (c) => -Math.PI / 2 + c * Math.PI / 3;
        const p0 = [Math.cos(ang(side)), Math.sin(ang(side))], p1 = [Math.cos(ang(side + 1)), Math.sin(ang(side + 1))];
        modes[0].push([(p0[0] + (p1[0] - p0[0]) * t) * rr, (p0[1] + (p1[1] - p0[1]) * t) * rr]);
      }
      n++;
    }
    for (let i = 0; i < NP; i++) { const r = Math.sqrt((i + .5) / NP) * 1.02, a = i * 2.399963; modes[2].push([Math.cos(a) * r, Math.sin(a) * r]); }
    for (let i = 0; i < NP; i++) { const t = i / NP * Math.PI * 2; modes[3].push([Math.sin(3 * t + 1.1) * .95, Math.sin(2 * t) * .95]); }
  }
  let mA = 0, mB = 1, tMode = 0, hueNow = HUES[0];
  const sx = new Float32Array(NP), sy = new Float32Array(NP), flashes = [];
  for (let i = 0; i < 9; i++) flashes.push({ t0: -9, life: 1 });
  const ease = (x) => x * x * (3 - 2 * x);
  addEventListener('click', (e) => { if (!open) return; if (e.target.closest && e.target.closest('a,button,.c')) return; waves.push({ x: e.clientX, y: e.clientY, t: performance.now() / 1000 }); });
  scene.addEventListener('pointerdown', (e) => { if (!e.target.closest('a,button')) waves.push({ x: e.clientX, y: e.clientY, t: performance.now() / 1000 }); });

  function bg(t, dt) {
    const w = innerWidth, h = innerHeight, S = Math.min(w, h) * .5, cx = w / 2, cy = h * .46;
    const th = HUES[cur % HUES.length]; let dh = ((th - hueNow + 540) % 360) - 180; hueNow = (hueNow + dh * Math.min(1, dt * 2.2) + 360) % 360;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .75);
    gr.addColorStop(0, `hsl(${hueNow} 55% 13%)`); gr.addColorStop(.55, `hsl(${(hueNow + 40) % 360} 50% 6%)`); gr.addColorStop(1, '#030208');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // geometry cycle: hold 6s, morph 3s
    if (!reduce) tMode += dt;
    const HOLD = 6, MORPH = 3.2; let b = 0;
    if (tMode > HOLD) { b = ease(Math.min(1, (tMode - HOLD) / MORPH)); if (tMode > HOLD + MORPH) { mA = mB; mB = (mB + 1) % modes.length; tMode = 0; b = 0; } }
    const A = modes[mA], B = modes[mB], Rr = S * (RM[mA] + (RM[mB] - RM[mA]) * b);
    const ang = t * .06 + (pointer.x - cx) / w * .5, br = 1 + .035 * Math.sin(t * .7), ca = Math.cos(ang), sa = Math.sin(ang);
    const px = (pointer.x - cx) * .025, py = (pointer.y - cy) * .025;
    for (let i = 0; i < NP; i++) {
      let x = A[i][0] + (B[i][0] - A[i][0]) * b, y = A[i][1] + (B[i][1] - A[i][1]) * b;
      let X = cx + px + (x * ca - y * sa) * S * br, Y = cy + py + (x * sa + y * ca) * S * br;
      if (pointer.on) { const dx = X - pointer.x, dy = Y - pointer.y, d = Math.hypot(dx, dy); if (d < 150 && d > 0) { const f = Math.pow(1 - d / 150, 2) * 46; X += dx / d * f; Y += dy / d * f; } }
      for (const wv of waves) { const age = t - wv.t, rad = age * 420, dx = X - wv.x, dy = Y - wv.y, d = Math.hypot(dx, dy), q2 = d - rad; if (age < 2 && Math.abs(q2) < 46 && d > 0) { const f = Math.cos(q2 / 46 * Math.PI / 2) * 22 * (1 - age / 2); X += dx / d * f; Y += dy / d * f; } }
      sx[i] = X; sy[i] = Y;
    }
    g.lineWidth = 1; g.lineCap = 'round';
    for (let i = 0; i < NP; i++) for (let j = i + 1; j < NP; j++) {
      const dx = sx[i] - sx[j], dy = sy[i] - sy[j], d2 = dx * dx + dy * dy;
      if (d2 < Rr * Rr) { const a = Math.pow(1 - Math.sqrt(d2) / Rr, 1.2) * .5; g.strokeStyle = `hsla(${(hueNow + (i % 5) * 6) % 360},85%,72%,${a.toFixed(3)})`; g.beginPath(); g.moveTo(sx[i], sy[i]); g.lineTo(sx[j], sy[j]); g.stroke(); }
    }
    // glinting facets
    for (const f of flashes) {
      if (t - f.t0 > f.life) {
        const i = (Math.random() * NP) | 0; let n1 = -1, n2 = -1, d1 = 1e9, d2 = 1e9;
        for (let j = 0; j < NP; j++) { if (j === i) continue; const d = (sx[i] - sx[j]) ** 2 + (sy[i] - sy[j]) ** 2; if (d < d1) { d2 = d1; n2 = n1; d1 = d; n1 = j; } else if (d < d2) { d2 = d; n2 = j; } }
        f.i = i; f.j = n1; f.k = n2; f.t0 = t; f.life = 1.4 + Math.random() * 1.6; f.hue = (hueNow + Math.random() * 90) % 360;
      }
      const age = (t - f.t0) / f.life, a = Math.sin(Math.PI * age) * .2;
      if (f.j >= 0 && f.k >= 0) { g.fillStyle = `hsla(${f.hue},90%,65%,${a.toFixed(3)})`; g.beginPath(); g.moveTo(sx[f.i], sy[f.i]); g.lineTo(sx[f.j], sy[f.j]); g.lineTo(sx[f.k], sy[f.k]); g.closePath(); g.fill(); }
    }
    for (let i = 0; i < NP; i++) { const near = pointer.on ? Math.max(0, 1 - Math.hypot(sx[i] - pointer.x, sy[i] - pointer.y) / 160) : 0; g.fillStyle = `hsla(${(hueNow + 20) % 360},90%,${75 + near * 20}%,${(.55 + near * .4).toFixed(2)})`; g.beginPath(); g.arc(sx[i], sy[i], 1.4 + near * 2.2, 0, 6.2832); g.fill(); }
    // cymatic rings from clicks
    for (let k = waves.length - 1; k >= 0; k--) {
      const age = t - waves[k].t; if (age > 2.2) { waves.splice(k, 1); continue; }
      for (let m = 0; m < 3; m++) { const rad = age * 420 - m * 34; if (rad > 0) { g.strokeStyle = `hsla(${(hueNow + m * 30) % 360},90%,75%,${((1 - age / 2.2) * .5 / (m + 1)).toFixed(3)})`; g.lineWidth = 1.4; g.beginPath(); g.arc(waves[k].x, waves[k].y, rad, 0, 6.2832); g.stroke(); } }
    }
  }

  // ---- main loop ----
  let open = !window.DK_SIMPLE, raf = 0, last = performance.now();   // the simple screen opens first; the crystal waits behind its Songs sigil
  function frame(now_) {
    if (!open) return; raf = requestAnimationFrame(frame);
    const t = now_ / 1000, dt = Math.min(.05, (now_ - last) / 1000); last = now_;
    if (!drag) { rot += (target - rot) * (reduce ? 1 : .13); if (Math.abs(target - rot) < .01) rot = target; }
    ring.style.transform = `translateZ(${-R}px) rotateY(${-rot}deg)`;
    for (let i = 0; i < N; i++) { const d = Math.abs(mod(i * STEP - rot + 540, 360) - 180); faces[i].style.setProperty('--k', Math.min(1, d / 105).toFixed(3)); }
    mark();
    // lit panels: follow the pointer on the hovered card; the front card otherwise shimmers on its own
    for (let i = 0; i < N; i++) {
      const gd = grids[i], front = i === cur; if (!gd.hover && !front) continue;
      for (const p of gd.polys) {
        let v = 0;
        if (gd.hover) { const d = Math.hypot(p.cx - gd.hover.x, p.cy - gd.hover.y); v = Math.max(0, 1 - d / 34); v *= v; }
        if (front) v = Math.max(v, Math.pow(.5 + .5 * Math.sin(t * 1.1 - p.cx * .045 - p.cy * .05), 6) * .55);
        p.p.style.fillOpacity = (v * .5).toFixed(3); p.p.style.strokeOpacity = (.12 + v * .75).toFixed(3);
      }
    }
    bg(t, dt);
  }
  const openUI = () => { if (open) return; open = true; el.style.display = ''; layout(); el.classList.remove('out'); pill.style.display = 'none'; last = performance.now(); raf = requestAnimationFrame(frame); };
  const closeUI = () => { open = false; cancelAnimationFrame(raf); el.classList.add('out'); pill.style.display = ''; };
  pill.onclick = openUI; $q('#sdkX').onclick = closeUI;
  const experiment = (id) => {
    const sel = document.getElementById('pack');
    if (sel && sel.value !== id) { sel.value = id; sel.dispatchEvent(new Event('change')); }
    closeUI(); if (window.DKSimple) { DKSimple.play(id); return; }
    const play = document.getElementById('play'); play && play.click();
  };
  el.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => experiment(b.dataset.go));
  addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') closeUI();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Enter' && list[cur].kind === 'live') experiment(list[cur].id);
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  mark(); if (open) { raf = requestAnimationFrame(frame); preloadAll(); } else { el.style.display = 'none'; el.classList.add('out'); pill.style.display = ''; }
  window.SiteSongs = { open: openUI, close: closeUI };
}
if (document.readyState === 'complete') build(); else addEventListener('load', build);
})();
