// The simple screen: one sigil. Press it to play the song. Rest on it and it opens: songs, looks, words, logs, a short tour, all controls.
// Nothing is removed from the tool: "All controls" shows the full desk, and ?full opens straight into it.
(() => {
const C = window.LVC, G = window.DK_SIGILS, SONGS = window.SITE_SONGS || []; if (!C || !G || !window.DK_SIMPLE) { return; }
const $ = (id) => document.getElementById(id), body = document.body, reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const css = document.createElement('style'); css.textContent = `
@font-face{font-family:Fell;src:url(assets/fonts/fell.woff2);font-display:swap}@font-face{font-family:Aleg;src:url(assets/fonts/aleg.woff2);font-display:swap}
body.dk-s #dock,body.dk-s #hud,body.dk-s #meters,body.dk-s #sdkPill,body.dk-s #tune,body.dk-s #fx,body.dk-s #pad,body.dk-s #lvViews,body.dk-s #tybToast,body.dk-s #lvViewToast,body.dk-s #lvPerfToast,body.dk-s #lookToast{display:none!important}
body.dk-s:not(.dk-logs) .tybc,body.dk-s:not(.dk-logs) #godConsole,body.dk-s #godToast{display:none!important}
body.dk-s.dk-nowords #tybLyr,body.dk-s.dk-nowords #zsLyr,body.dk-s.dk-nowords #lyric,body.dk-s.dk-nowords #lyricStage,body.dk-s.dk-nowords #typefx,body.dk-s.dk-nowords #cymLyr,body.dk-s.dk-nowords #cymLyrP,body.dk-s:not(.dk-on) #cymLyr,body.dk-s:not(.dk-on) #cymLyrP{display:none!important}
body.dk-s:not(.dk-on) #tybLyr,body.dk-s:not(.dk-on) #zsLyr,body.dk-s:not(.dk-on) #lyric,body.dk-s:not(.dk-on) #lyricStage,body.dk-s:not(.dk-on) #typefx{display:none!important}
#dk{position:fixed;inset:0;z-index:40;pointer-events:none;color:#f6eedb;font:18px/1.45 Aleg,Georgia,serif}
#dk button,#dk a{pointer-events:auto;font:inherit;color:inherit}#dk button{background:none;border:0;padding:0;cursor:pointer}#dk :focus-visible{outline:2px solid #fff6dc;outline-offset:4px;border-radius:8px}
#dkShade{position:absolute;inset:0;background:radial-gradient(ellipse 75% 62% at 50% 62%,rgba(4,4,9,.84),rgba(4,4,9,.4) 60%,rgba(4,4,9,.12));transition:opacity .9s}.dk-on #dkShade{opacity:0}
#dkHead{position:absolute;left:0;right:0;bottom:calc(50% - 8px);text-align:center;padding:0 24px;transition:opacity .6s,visibility .6s}.dk-on #dkHead{opacity:0;visibility:hidden}
#dkHead h1{font:400 clamp(46px,8vw,96px)/1 Fell,Georgia,serif;margin:0;color:#fff8e6}#dkHead p{margin:14px auto 0;max-width:46ch;color:#d9cfb8}
body.dk-open:not(.dk-on) #dkSw{opacity:0;visibility:hidden}#dkSw{transition:opacity .25s;display:flex;gap:6px 26px;justify-content:center;flex-wrap:wrap;margin-top:14px}#dkSw button{padding:10px 2px;color:#b9ae95;border-bottom:1px solid transparent}#dkSw button:hover{color:#fff}#dkSw [aria-pressed=true]{color:#f0c257;border-color:#f0c257}
#dkOrb{position:absolute;left:50%;bottom:calc(50% - 264px);width:210px;height:210px;margin-left:-105px;transition:bottom .8s cubic-bezier(.3,.8,.3,1),width .8s,height .8s,margin .8s,opacity .6s}
.dk-on #dkOrb{bottom:26px;width:92px;height:92px;margin-left:-46px}.dk-idle #dkOrb{opacity:.28}.lu-kal.dk-idle #dkOrb{opacity:.55}body.dk-s #cymLyr.bottom{bottom:146px!important}.dk-full #dkOrb{bottom:auto;top:12px;left:auto;right:150px;width:44px;height:44px;margin:0}
#dkP{position:absolute!important;inset:0;width:100%;height:100%;border-radius:50%}#dkP svg{width:100%;height:100%;overflow:visible;display:block}#dkP path{fill:none;stroke:#f0c257;stroke-width:2.2;stroke-linecap:round}#dkP circle{fill:#ff9468}
#dkP::before{content:'';position:absolute;inset:4%;border-radius:50%;background:radial-gradient(circle,rgba(10,8,14,.86),rgba(10,8,14,.55));z-index:-1}
#dkP:hover path{stroke:#ffdc86}.dk-play #dkP .dks{animation:dkT 46s linear infinite}@keyframes dkT{to{transform:rotate(360deg)}}
#dkRing{position:absolute;inset:-7%;width:114%;height:114%;transform:rotate(-90deg);pointer-events:none;opacity:0;transition:opacity .6s}.dk-on #dkRing{opacity:1}#dkRing circle{fill:none;stroke-width:3}
#dkLab{position:absolute;left:50%;top:100%;transform:translate(-50%,12px);white-space:nowrap;color:#f0c257;font-size:20px;text-align:center}#dkLab small{display:block;color:#b9ae95;font-size:16px}.dk-on #dkLab{display:none}
.dkL{position:absolute!important;left:50%;top:50%;width:74px;margin:-37px 0 0 -37px;text-align:center;opacity:0;visibility:hidden;transform:scale(.35);transition:transform .38s cubic-bezier(.2,.9,.3,1.15),opacity .25s,visibility .25s}
.dkL svg{width:54px;height:54px;display:block;margin:0 auto;padding:7px;box-sizing:content-box;border-radius:50%;background:rgba(9,8,13,.88);box-shadow:0 0 0 1px rgba(240,194,87,.42);overflow:visible}.dkL path{fill:none;stroke:#f0c257;stroke-width:4}.dkL circle{fill:#ff9468}.dkL span{display:block;margin-top:5px;font-size:16px;line-height:1.1;text-shadow:0 1px 6px #000,0 0 14px #000}
.dkL:hover svg,.dkL[aria-pressed=true] svg{background:#2b200a;box-shadow:0 0 0 2px #f0c257}.dkL[aria-pressed=false] svg{opacity:.75}
.dk-open .dkL{opacity:1;visibility:visible;transform:translate(var(--x),var(--y)) scale(1)}#dkHover{position:absolute;inset:-150px -190px -20px;border-radius:50%;pointer-events:none}.dk-open #dkHover{pointer-events:auto}
#dkTray{position:absolute;left:50%;bottom:300px;transform:translateX(-50%);width:min(760px,calc(100vw - 32px));max-height:min(56vh,440px);overflow:auto;background:rgba(9,8,13,.94);border:1px solid rgba(240,194,87,.34);border-radius:14px;padding:18px 20px 20px;box-sizing:border-box;pointer-events:auto}#dkTray[hidden]{display:none}
#dkTray h2{font:400 27px/1.1 Fell,Georgia,serif;margin:0 0 14px;color:#fff8e6}#dkTray h3{font:400 21px/1.2 Fell,Georgia,serif;margin:24px 0 10px;color:#f0c257}#dkTray p{margin:0 0 12px;color:#b9ae95;font-size:16px}#dkBar{position:sticky;bottom:-20px;margin:18px -20px -20px;padding:4px 20px;background:rgba(9,8,13,.97);border-top:1px solid rgba(240,194,87,.25);display:flex;flex-wrap:wrap;gap:0 24px}#dkBar button{color:#f0c257;padding:11px 0;text-decoration:underline;text-underline-offset:4px}#dkLoad{position:absolute;left:50%;top:-34px;transform:translateX(-50%);white-space:nowrap;color:#f0c257;opacity:0;transition:opacity .3s}.dk-wait #dkLoad{opacity:1}.dkL[hidden]{display:none}.dkg_{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:14px 12px;align-items:start}.dkg_ button{align-self:start;overflow-wrap:anywhere;min-width:0;text-align:left;font-size:15.5px;line-height:1.2;color:#d9cfb8}.dkg_ img,.dkg_ i{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;border-radius:6px;margin-bottom:6px;background:#1a1522}.dkg_ i{display:grid;place-items:center}.dkg_ i svg{width:50px}.dkg_ i path{fill:none;stroke:#f0c257;stroke-width:4}.dkg_ i circle{fill:#ff9468}.dkg_ button:hover{color:#fff}.dkg_ [aria-pressed=true]{color:#f0c257}.dkg_ [aria-pressed=true] img,.dkg_ [aria-pressed=true] i{outline:2px solid #f0c257}
.dks_{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}.dks_ button{text-align:left}.dks_ img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;border-radius:6px;margin-bottom:7px}.dks_ b{font:400 21px/1.1 Fell,Georgia,serif}.dkm{display:flex;flex-wrap:wrap;gap:4px 26px;margin-top:14px}.dkm a,.dkm button{color:#f0c257!important;padding:10px 0;text-underline-offset:4px;text-decoration:underline!important}
#dkTour{position:absolute;left:50%;top:max(20px,5vh);transform:translateX(-50%);width:min(520px,calc(100vw - 32px));background:rgba(9,8,13,.92);border:1px solid rgba(240,194,87,.34);border-radius:14px;padding:18px 22px;box-sizing:border-box;pointer-events:auto}#dkTour[hidden]{display:none}#dkTour b{display:block;font:400 26px/1.12 Fell,Georgia,serif;color:#fff8e6}#dkTour p{margin:6px 0 12px}#dkTour div{display:flex;gap:22px;align-items:center;color:#b9ae95}#dkTour button{color:#f0c257;padding:8px 0}
#dkSeek{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);width:min(560px,82vw);opacity:0;transition:opacity .4s;pointer-events:none;accent-color:#f0c257;height:22px;margin:0}.dk-on:not(.dk-idle):not(.dk-full) #dkSeek{opacity:1;pointer-events:auto}
.dk-full #dkShade,.dk-full #dkHead,.dk-full #dkTray,.dk-full #dkTour,.dk-full .dkL,.dk-full #dkRing,.dk-full #dkLab,.dk-full #dkSeek{display:none!important}body.dk-s.dk-idle{cursor:none}
@media(max-width:600px){.dkL{width:62px;margin-left:-31px}.dkL svg{width:42px;height:42px}.dkL span{font-size:14.5px}#dkOrb{width:170px;height:170px;margin-left:-85px;bottom:calc(50% - 236px)}#dkTray{bottom:250px}#dkHover{inset:-150px -110px -20px}}
@media(prefers-reduced-motion:reduce){#dk *{transition:none!important;animation:none!important}}`; document.head.appendChild(css);

const el = document.createElement('div'); el.id = 'dk';
const LEAF = [['songs', 'Songs'], ['looks', 'Looks'], ['words', 'Words'], ['logs', 'Logs'], ['tour', 'Tour'], ['all', 'All controls']];
el.innerHTML = `<div id="dkShade"></div><div id="dkHead"><h1 id="dkT"></h1><p id="dkB"></p><div id="dkSw" role="group" aria-label="Choose a song"></div></div>
<div id="dkTray" hidden role="group"></div><div id="dkTour" hidden aria-live="polite"></div>
<input id="dkSeek" type="range" min="0" max="1000" value="0" aria-label="Place in the song">
<div id="dkOrb"><div id="dkHover"></div><svg id="dkRing" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" stroke="rgba(240,194,87,.2)"/><circle id="dkArc" cx="50" cy="50" r="47" stroke="#f0c257" pathLength="1" stroke-dasharray="0 1"/></svg>
${LEAF.map(([k, n]) => `<button class="dkL" type="button" data-k="${k}">${G[k]}<span>${n}</span></button>`).join('')}<button id="dkP" type="button" aria-label="Play">${G.dkoan}</button><div id="dkLoad" role="status"></div><div id="dkLab"><span id="dkLt">Press to play</span><small>Rest on the sigil for more</small></div></div>`;
body.appendChild(el); body.classList.add('dk-s');
const orb = $('dkOrb'), tray = $('dkTray'), tour = $('dkTour'), P = $('dkP'), leaf = (k) => el.querySelector(`[data-k=${k}]`), on = (c, v) => body.classList.toggle(c, v), has = (c) => body.classList.contains(c), song = () => SONGS.find((s) => s.id === C.pack().id);
const fan = () => { const R = innerWidth < 600 ? 138 : has('dk-on') ? 182 : 204, L = [...el.querySelectorAll('.dkL')].filter((b) => !b.hidden), n = L.length; L.forEach((b, i) => { const a = Math.PI * (1 + (has('dk-on') ? .03 + .94 * i / (n - 1) : .06 + .88 * i / (n - 1))); b.style.setProperty('--x', (R * Math.cos(a) * (innerWidth < 600 ? 1.08 : 1.12)).toFixed(0) + 'px'); b.style.setProperty('--y', (R * Math.sin(a) * (has('dk-on') ? 1.02 : .92)).toFixed(0) + 'px'); }); };
addEventListener('resize', fan);

// ---- songs: the sound streams from the song's own folder
let armed = null;
const arm = () => { const s = song(); if (!s || armed === s.id) return; armed = s.id; if (s.audio) C.loadUrl(s.audio, s.title); };
function head() { const s = song() || { title: C.pack().title, blurb: '' }; $('dkT').textContent = s.title; document.title = s.title + ' · Sound dKoander'; $('dkB').textContent = (s.blurb || '').split('. ')[0].replace(/\.$/, '') + '.'; $('dkSw').innerHTML = SONGS.map((x) => `<button type="button" data-s="${x.id}" aria-pressed="${x.id === C.pack().id}">${x.title}</button>`).join(''); }
function pick(id) { const sel = $('pack'); if (sel.value !== id) { if (C.isPlaying()) C.togglePlay(); if (window.LVLooks && LVLooks.current() !== 'mine') LVLooks.apply('mine', { instant: true }); C.fx.setLive([]); sel.value = id; sel.dispatchEvent(new Event('change')); } armed = null; head(); flags(); try { const u = new URL(location.href); u.searchParams.set('song', id); history.replaceState(null, '', u); } catch (e) {} }
function play(id) { if (id) pick(id); arm(); if (has('dk-full')) { if (!C.isPlaying()) C.togglePlay(); return; } on('dk-on', true); if (!C.isPlaying()) C.togglePlay(); fan(); wake(); }
$('dkSw').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) pick(b.dataset.s); };
P.onclick = () => { if (has('dk-full')) return full(false); if (!has('dk-on')) { play(); if (touch) open(true, 4500); return; } arm(); C.togglePlay(); if (touch) open(true, 4500); };
const wait = (v) => { on('dk-wait', v); $('dkLoad').textContent = v ? 'Loading the song' : ''; };
C.audio.addEventListener('waiting', () => wait(true)); C.audio.addEventListener('loadstart', () => { if (armed && has('dk-on')) wait(true); }); ['playing', 'pause', 'error', 'canplay'].forEach((n) => C.audio.addEventListener(n, () => wait(false)));
C.audio.addEventListener('error', () => { if (has('dk-full') || !armed) return; on('dk-on', false); $('dkLt').textContent = 'The song could not load. Press to try again'; armed = null; });
C.audio.addEventListener('ended', () => { on('dk-on', false); C.seek(0); fan(); });

// ---- the sigil opens when you rest on it, tab to it, or touch it
let touch = false, tm = 0; addEventListener('pointerdown', (e) => touch = e.pointerType !== 'mouse', true);
const open = (v, ms) => { clearTimeout(tm); if (v && !has('dk-full')) { fan(); on('dk-open', true); if (ms) tm = setTimeout(() => { if (tray.hidden) on('dk-open', false); }, ms); } else on('dk-open', false); };
orb.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(true); }); orb.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(tm); tm = setTimeout(() => open(false), 420); } });
orb.addEventListener('focusin', () => { if (!touch) open(true); }); orb.addEventListener('focusout', (e) => { if (!orb.contains(e.relatedTarget) && !orb.matches(':hover')) open(false); });

// ---- trays
const close = () => { tray.hidden = true; tray.dataset.k = ''; };
const card = (d, n, pic, v) => `<button type="button" ${d} aria-pressed="${!!v}">${pic}${n}</button>`, art = (g) => `<i>${g}</i>`, pic = (u) => `<img src="${u}" alt="" loading="lazy">`;
const looks = () => { const all = window.VIZ_LOOKS_GEN || [], cur = window.LVLooks && LVLooks.current(), own = (window.DK_SONGLOOKS || {})[C.pack().id], oc = own ? own.current() : -1, s = song();
  const FX = (window.VIZ_FX_CATALOG || []).filter((f) => !f.special), cats = window.VIZ_FX_CATS || [];
  return `<h2>Looks and patterns</h2><h3>Made for this song</h3><div class="dkg_">${card('data-look="mine"', 'As it was made', s ? pic(s.cover) : art(G.dkoan.replace('dks', 'dkg')), cur === 'mine' && oc === -1)}${own ? own.list().map((l, i) => card(`data-own="${i}"`, l.name, pic(l.thumb), cur === 'mine' && oc === i)).join('') : ''}</div>
<h3>${all.length} looks for any song</h3><div class="dkg_">${card('data-look="*"', 'Surprise me', art(G.looks))}${all.map((l) => card(`data-look="${l.id}"`, l.name, pic(l.thumb), cur === l.id)).join('')}</div>
<h3>${FX.length} patterns</h3><p>Each one is drawn over the picture. Press again to take it away.</p>${cats.map((c) => { const L = FX.filter((f) => f.cat === c); return L.length ? `<p>${c}</p><div class="dkg_" style="margin-bottom:18px">${L.map((f) => card(`data-fx="${f.key}"`, f.label, pic(`ui/thumbs/fx-${f.key}.jpg`), C.fx.on(f.key))).join('')}</div>` : ''; }).join('')}
<div id="dkBar"><button type="button" data-clear>Reset</button><button type="button" data-desk>Open all controls</button></div>`; };
const relook = () => setTimeout(() => { if (tray.hidden || tray.dataset.k !== 'looks') return; const y = tray.scrollTop; tray.innerHTML = looks(); tray.scrollTop = y; }, 90);
const songsT = () => `<h2>Songs</h2><div class="dks_">${SONGS.map((s) => `<button type="button" data-play="${s.id}"><img src="${s.cover}" alt=""><b>${s.title}</b></button>`).join('')}</div><div class="dkm"><button type="button" data-all>Every song, with films</button>${window.SITE_HOME ? `<a href="${window.SITE_HOME}posts/lighten-unprison/">Read about lighten unprison</a>` : ''}</div>`;
const show = (k) => { if (!tray.hidden && tray.dataset.k === k) return close(); tray.dataset.k = k; tray.innerHTML = k === 'looks' ? looks() : songsT(); tray.hidden = false; open(true); };
tray.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.play) { close(); play(d.play); } else if ('all' in d) { close(); window.SiteSongs && SiteSongs.open(); } else if (d.own) { DK_SONGLOOKS[C.pack().id].apply(+d.own); relook(); } else if (d.fx) { C.fx.toggle(d.fx); relook(); } else if ('clear' in d) { asMade(); relook(); } else if ('desk' in d) { full(true); if (window.LVPad && !LVPad.state.open) LVPad.toggle(); } else if (d.look) { if (d.look === 'mine') asMade(); else if (d.look === '*') LVLooks.roll(); else LVLooks.apply(d.look); relook(); } };
const asMade = () => { const o = (window.DK_SONGLOOKS || {})[C.pack().id]; if (window.LVLooks) LVLooks.apply('mine'); C.fx.setLive([]); if (o) o.apply(-1); };
addEventListener('pointerdown', (e) => { if (!tray.hidden && !el.contains(e.target)) close(); });
const hasLogs = () => { const id = C.pack().id; return id === 'god2' || (window.__tybAll || []).some((c) => c.pack === id) || !!(window.VIZ_LAYERS && VIZ_LAYERS[id]); };
function flags() { leaf('logs').hidden = !hasLogs(); fan(); leaf('words').setAttribute('aria-pressed', !has('dk-nowords')); leaf('logs').setAttribute('aria-pressed', has('dk-logs')); }
const act = { songs: () => show('songs'), looks: () => show('looks'), words: () => { on('dk-nowords', !has('dk-nowords')); flags(); }, logs: () => { logs(!has('dk-logs')); }, tour: () => startTour(), all: () => full(true) };
const logs = (v) => { on('dk-logs', v); if (v && window.LVViews) LVViews.apply('inspector', { quiet: true }); flags(); };
el.querySelectorAll('.dkL').forEach((b) => b.onclick = () => { if (b.dataset.k !== 'songs' && b.dataset.k !== 'looks') close(); act[b.dataset.k](); });
function full(v) { close(); endTour(); open(false); on('dk-full', v); on('dk-s', !v); P.setAttribute('aria-label', v ? 'Back to the simple screen' : 'Play'); P.title = v ? 'Back to the simple screen' : ''; if (v) { arm(); window.LVViews && LVViews.apply('default', { quiet: true }); } else { on('dk-on', C.isPlaying() || C.now() > 1); fan(); } }

// ---- the tour: five stops, each one does the thing it names
let stop = -1, tt = 0; const line = (n) => { const T = C.timing() || {}, L = T.lines || []; return L[n] ? Math.max(0, L[n].start - 1.2) : 20; };
const STOPS = [[() => C.pack().id === 'lighten-unprison' ? 'One turning picture' : 'The picture is the song', () => C.pack().id === 'lighten-unprison' ? 'The page, its shadow and the words sit in the middle. Six readings of the sound turn around them.' : 'What you see is drawn from the sound itself: which notes are held, where the drums fall away.', () => { on('dk-nowords', false); logs(false); C.seek(0); }],
['Words come when they are sung', 'Each word was matched to the voice, so it arrives on its own moment.', () => C.seek(line(2))],
['One song, many looks', 'This is one of twenty-eight. The song under it has not changed.', () => window.LVLooks && LVLooks.apply('g101')],
['The machine keeps logs', 'What it sees, what it did, and why. Nothing on the screen goes unnamed.', () => { window.LVLooks && LVLooks.apply('mine'); logs(true); }, 'logs'],
['It all folds into the sigil', 'Press it to play or pause. Rest on it to open it again.', () => { logs(false); open(true, 6000); }]];
function go(i) { stop = i; clearTimeout(tt); if (i >= STOPS.length) return endTour(); if (STOPS[i][3] === 'logs' && !hasLogs()) return go(i + 1); const s = STOPS[i].map((v, k) => k < 2 && typeof v === 'function' ? v() : v), N = STOPS.filter((q) => q[3] !== 'logs' || hasLogs()); s[2](); tour.hidden = false; tour.innerHTML = `<b>${s[0]}</b><p>${s[1]}</p><div><span>${N.indexOf(STOPS[i]) + 1} of ${N.length}</span><button type="button" data-n>${i === STOPS.length - 1 ? 'Done' : 'Next'}</button>${i < STOPS.length - 1 ? '<button type="button" data-x>Leave the tour</button>' : ''}</div>`; tt = setTimeout(() => go(i + 1), 13000); }
function startTour() { play(); open(false); go(0); } function endTour() { clearTimeout(tt); if (stop < 0) return; stop = -1; tour.hidden = true; logs(false); if (window.LVLooks && LVLooks.current() === 'g101') LVLooks.apply('mine'); }
tour.onclick = (e) => { if (e.target.closest('[data-n]')) go(stop + 1); else if (e.target.closest('[data-x]')) endTour(); };

// ---- place in the song, and quiet when nobody moves
let idle = 0, held = false; const wake = () => { on('dk-idle', false); clearTimeout(idle); idle = setTimeout(() => { if (has('dk-on') && C.isPlaying() && !has('dk-open') && tray.hidden && stop < 0) on('dk-idle', true); }, 2600); };
['pointermove', 'pointerdown', 'keydown'].forEach((n) => addEventListener(n, wake, { passive: true }));
const sk = $('dkSeek'); sk.oninput = () => { held = true; C.seek(sk.value / 1000 * C.songEnd()); }; sk.onchange = () => held = false;
let was = ''; C.onFrame(() => { const u = Math.min(1, C.now() / (C.songEnd() || 1)); $('dkArc').setAttribute('stroke-dasharray', `${u.toFixed(4)} 1`); if (!held) sk.value = u * 1000; const p = C.isPlaying(), k = C.pack().id + p; if (k !== was) { was = k; on('dk-play', p); if (!has('dk-full')) P.setAttribute('aria-label', p ? 'Pause' : 'Play'); head(); } });
window.DK_KEY = (e) => { if (has('dk-full') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return; if (window.SiteSongs && !document.getElementById('sdk').classList.contains('out')) return;
  if (e.code === 'Space' && !(e.target.closest && e.target.closest('#dk button'))) { has('dk-on') ? P.click() : play(); } else if (e.code === 'Escape') { if (!tray.hidden) close(); else if (stop >= 0) endTour(); else open(false); } else if (e.code === 'Enter' || e.ctrlKey || e.metaKey) return; else if (e.code === 'Tab') { /* Tab walks the sigils here */ } else if (e.code === 'KeyF') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); } else if (/^(Key|Digit|Bracket|Backquote|Backslash)/.test(e.code) && !e.altKey) { /* the full desk's shortcuts wait for All controls */ } else return;
  e.stopImmediatePropagation(); if (e.code === 'Space') e.preventDefault(); };
head(); flags(); fan(); window.DKSimple = { play, pick, full, tour: startTour };
})();
