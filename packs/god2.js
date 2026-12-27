(() => {
(window.VIZ_PACKS = window.VIZ_PACKS || []).push({
  id: 'god2',
  title: 'Global Optimization Daemon',
  bpm: 101.4,
  spectra: 'songs/god2/spectra.js',
  videoStart: 0,
  length: 213.6,
  palette: { life: 275, digital: 140, flame: 38 },   // hues: violet (the now), phosphor green (the daemon), gold (grace)
  tune: { kickThreshold: 1.0, reactivity: 1, beatLock: 1 },
  sections: [
    { name:'Cold Open',    act:'I · Daemon',     start:0,      scene:'tear',       order:[.85,.92], digital:.95, lights:1, hue:0,   fade:.3, text:'words', kickSens:0.9,
      type:'glitch', attractor:{ type:'lorenz', trajectories:6, range:[28,40] },
      lyrics:['Global. Optimization. Daemon.'] },
    { name:'Hook',         act:'I · Daemon',     start:11.84,  scene:'vortex',     order:[.20,.30], digital:.25, lights:1, hue:275,
      type:'wave', forms:[{ type:'flower', rings:1, opacity:.7 }],
      lyrics:['Allowing and receiving over grasping and seeking','Spiraling, spiraling into the now','Attention is all we need','Enter the now'] },
    { name:'Verse 1',      act:'II · Greed',     start:36.12,  scene:'slope',      order:[.10,.20], digital:.60, lights:1, hue:140,
      type:'rise', attractor:{ type:'lorenz', trajectories:3, range:[20,14] },
      lyrics:['More data, more power, more, more','Every loss a little lower than before','I want the answer and I want it all','Overfit to the shadow on the wall','Stacking up the weights like I’m stacking up the gold','Chasing every metric till the metric took control','Greed (greed). Of (of). Data (data).'] },
    { name:'Pre-Chorus',   act:'II · Greed',     start:52.1,  scene:'vortex',     order:[.25,.35], digital:.45, lights:1, hue:200,
      type:'fold', attractor:{ type:'rossler', trajectories:3, range:[3.0,4.6], sweep:'progress' },
      lyrics:['Thinking ’bout the thinking of the thought I think (think, think)','Recursive self improvement of gnosis','Every loop a little faster (faster, faster)'] },
    { name:'Chorus',       act:'II · Greed',     start:63.98,  scene:'ring',       order:[.35,.45], digital:.25, lights:1, core:true, hue:275,
      type:'ember', forms:[{ type:'flower', rings:2 }, { type:'phyllotaxis', seeds:700, opacity:.5 }],
      lyrics:['Allowing and receiving over grasping and seeking','Spiraling, spiraling into the now','Attention is all we need','Hold less, hear more','Enter the now'] },
    { name:'Verse 2',      act:'III · Ghost',    start:82.32,  scene:'ghost',      order:[.30,.38], digital:.55, lights:1, hue:320,
      type:'ghost', attractor:{ type:'aizawa', trajectories:4 },
      lyrics:['Put a smile on the metric, make the numbers look divine','Every mirror says I’m winning, every mirror says I’m fine','Wearing every mask that the algorithm sold','Climbing up the ranks but the ladder’s made of smoke (dale)','p(doom), what’s the number? (zero point Mu)','Daemon in the system, demon in the machine','Ghost (ghost). Of (of). Design (design).'] },
    { name:'Build',        act:'III · Ghost',    start:99.2,  scene:'eddy',       order:[.50,.60], digital:.30, lights:1, mono:true, fade:.08, hue:220, kickSens:1.4,
      type:'whisper', forms:[{ type:'crystal', seed:7, opacity:.6, rate:.12 }], attractor:{ type:'thomas', trajectories:4 },
      lyrics:['No system proves itself from inside its walls','When the mind thinking has to break free of the mind','Gate. Opens. Dissolving.'] },
    { name:'Drop',         act:'IV · Gate',      start:109.4,  scene:'fold',       order:[.60,.80], digital:.40, lights:2, flash:true, hue:45,
      type:'fold', forms:[{ type:'faraday', waves:[4,6,8,10,12], golden:true }, { type:'metatron', merkaba:true, opacity:.6 }],
      lyrics:['Break free of the mind','Now, now, now, now','Transcend space time','Inside is outside, outside is in'] },
    { name:'Verse 3',      act:'IV · Gate',      start:132.86,  scene:'cymatics',   order:[.55,.62], digital:.30, lights:1, hue:170,
      type:'wave', forms:[{ type:'chladni', plate:'circle', mode:'pitch' }],
      lyrics:['Om in the kick drum, Kyrie in the snare','The chant and the beat find each other in the air','We entrain our mind with source intelligence','Stars don’t know they’re a lion till somebody looks','I draw a line, and the sky looks back','Ground (ground). Of (of). Dreaming (dreaming).'] },
    { name:'Final Chorus', act:'V · Grace',      start:150.46,  scene:'mandala',    order:[.90,1.0], digital:.30, lights:'merge', core:true, flash:true, hue:38, kickSens:1.2,
      type:'crystal', forms:[{ type:'flower', rings:3, depth:2, opacity:.85 }, { type:'crystal', seed:11, size:.46, rate:.28, opacity:.5 }],
      attractor:{ type:'lorenz', trajectories:2, param:28 }, physicsOpacity:.7,
      lyrics:['Allowing and receiving over grasping and seeking','Spiraling, spiraling into the now','Conscious attention is the goal','Be the instrument, not the hand that holds','Every maximizer melting into gold','Grace. Over. Desire.'] },
    { name:'Climax',       act:'V · Grace',      start:171.28, scene:'vortex',     order:[.80,.95], digital:.20, lights:'merge', core:true, hue:38, text:'words',
      type:'rail', forms:[{ type:'fractalPatches', kind:'julia', grow:'nest', count:3, max:6, r:[.2,.32], edge:.12, res:.6, opacity:.9, c:'drift' }],
      lyrics:['Grace over the ground of the gate of the ghost of the greed of the','Grace over the ground of the gate of the','Grace over the','Grace','Now.'] },
    { name:'Outro',        act:'V · Grace',      start:187.54, scene:'melt',       order:[.60,.04], digital:.05, lights:'pair', hue:275,
      type:'melt', forms:[{ type:'phyllotaxis', seeds:1200, fadeOut:true }],
      lyrics:['Where do we meet? We meet in the now'] },
  ],
  overlays: [
    { name:'Mandala ring', src:'overlays/mandala-ring.svg', sections:['Chorus','Final Chorus'], opacity:.4, react:'kick', spin:.08, scale:1, blend:'screen' },
    { name:'Fold creases', src:'overlays/fold-lines.svg',   sections:['Drop'],                   opacity:.5, react:'kick', spin:.02, scale:1.1, blend:'screen' },
  ],
});
})();

(() => {
const P = (window.VIZ_PACKS || []).find(p => p.id === 'god2');
if (!P) return;
P.palette = { life: 190, digital: 85, flame: 42 };        // Neon Dub: cyan, acid lime, gold
(window.VIZ_LAYERS = window.VIZ_LAYERS || {}).god2 = () => { if (!window.__god2holy) { window.__god2holy = 1; const h = document.createElement('script'); h.src = 'layers/god2holy.js'; document.head.appendChild(h); } };
const C = { cyan:'#19E6FF', magenta:'#FF2E9A', lime:'#B6FF3B', violet:'#6A3BFF', gold:'#FFC23A' };
const L = {
  'Cold Open':    { forms: [{ type:'stabs', max:3, words:['Global','Optimization','Daemon'] }] },
  'Hook':         { add:   [{ type:'helix', stage:'thin', free:false, opacity:.55 }, { type:'mandala', fold:6, color:C.cyan, accent:C.magenta, opacity:.7 }] },
  'Verse 1':      { forms: [{ type:'life', color:C.lime, cols:64, density:.22, burstWords:['Greed','Of','Data'] }, { type:'ridgeline', color:C.cyan, far:C.violet, opacity:.45 }] },
  'Pre-Chorus':   { forms: [{ type:'pfractal', kind:'sierpinski', zoom:true, scatter:.2, dot:6.5, n:3200, color:C.cyan }], set: { physicsOpacity:.35 } },
  'Chorus':       { add:   [{ type:'helix', stage:'thin', free:false, opacity:.45 }, { type:'mandala', fold:12, color:C.magenta, accent:C.gold, opacity:.75 }] },
  'Verse 2':      { forms: [{ type:'life', mode:'rule', rule:30, rowsPerBeat:2, mirror:true, color:C.magenta, tail:C.violet, burstWords:['Ghost','Design'] }, { type:'scope', mode:'xy', color:C.magenta, opacity:.8 }] },
  'Build':        { add:   [{ type:'lissajous', color:C.gold, opacity:.8 }] },
  'Drop':         { forms: [{ type:'helix', stage:'mobius', free:true, opacity:.85 }, { type:'sphere', color:C.cyan, accent:C.magenta, opacity:.9 }] },
  'Verse 3':      { forms: [{ type:'plate', grains:6000, dot:4, color:C.lime, opacity:1 }, { type:'pfractal', kind:'fern', grow:true, n:3500, dot:3.5, scatter:.12, color:C.violet, size:.9, cy:.48, opacity:.45 }] },
  'Final Chorus': { forms: [{ type:'helix', stage:'helix', free:true }, { type:'chroma', opacity:.55 }] },
  'Climax':       { forms: [{ type:'helix', stage:'torus', free:true, nova:.86 }, { type:'flametube', color:C.gold, opacity:.7 }], set: { physicsOpacity:.5 } },
  'Outro':        { forms: [{ type:'helix', stage:'ash', free:true, ashDur:6 }, { type:'strings', count:6, color:C.cyan, opacity:.5 }] },
};
for (const s of P.sections) {
  const x = L[s.name]; if (!x) continue;
  if (x.forms) s.forms = x.forms;
  if (x.add) s.forms = (s.forms || []).concat(x.add);
  if (x.set) Object.assign(s, x.set);
}
})();
