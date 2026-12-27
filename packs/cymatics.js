(() => {
(window.VIZ_LAYERS = window.VIZ_LAYERS || {})['cymatics'] = () => {
for (const [flag, src] of [['__tybhear', 'layers/hear.js'], ['__cymtale', 'layers/tale.js'], ['__cymstyle', 'layers/cymstyle.js'], ['__cymlyr', 'layers/cymlyrics.js'], ['__tybview', 'layers/tybview.js'], ['__cymfeat', 'layers/cymfeatures.js'], ['__cymprism', 'layers/prismbench.js'], ['__cymphoton', 'layers/cymphoton.js'], ['__cymclimax', 'layers/cymclimax.js'], ['__cymwitness', 'layers/cymwitness.js'], ['__tybcons', 'layers/tybconsole.js'], ['__cymconsoles', 'layers/cymconsoles.js'], ['__cymlayout', 'layers/cymlayout.js']]) {
  if (!window[flag]) { window[flag] = 1; const s = document.createElement('script'); s.src = src + '?v=' + Date.now(); s.async = false; document.head.appendChild(s); }
}
};
(window.VIZ_HEAR_FAMILIES = window.VIZ_HEAR_FAMILIES || {})['cymatics'] = {
  fam: (k) => !k ? 'minor' : /m$/.test(k) ? 'minor' : k === 'A' ? 'lift' : k === 'D' ? 'open' : 'home',
  col: { minor: [1.12, 0.74, 0.5], home: [1.18, 1.06, 0.88], lift: [1.3, 1.0, 0.5], open: [0.95, 1.1, 1.2] },
  word: { minor: 'copper, inward, grave', home: 'bone, warm, home', lift: 'amber, bright, the lamp', open: 'cool white, open' },
};
const CHAP={intro:'the tick',v1:'the gate',hook:'oh no · oh wow',v2:'the wild thing',dub:'the wire',v3:'the throw',pinch:'the column',brk:'the bar',v4:'the road',decay:'the half','return':'the cup'};
const CHAPN={intro:'I',v1:'II',hook:'III',v2:'IV',dub:'V',v3:'VI',pinch:'VII',brk:'VIII',v4:'IX',decay:'X','return':'XI'};
const ENERGY={intro:[.08,.16],v1:[.24,.42],hook:[.5,.58],v2:[.44,.62],dub:[.36,.3],v3:[.66,.86],pinch:[.86,1],brk:[0,0],v4:[.34,.46],decay:[.32,0],'return':[.12,.16]};
const TALE=[
 ['intro','',0,{shape:'tri',extra:'-',why:'the tick: one prism, white light, one photon at a time'}],
 ['intro','half',.55,{gap:.55,dur:2.5,burst:.3,why:'"half": the colour halves toward white'}],
 ['v1','',0,{shape:'tri',extra:'-',why:'the gate: one prism'}],
 ['v1','gate swings wide',.02,{burst:.9,why:'"the gate swings wide": the colours open'}],
 ['v1','gas tube struck',.12,{burst:.6,why:'"a gas tube struck": the lane lights up'}],
 ['v1','but he pours them tea',.28,{extra:'caustics',why:'"tea ... the rings stand still like sand on a plate": the water plate ripples'}],
 ['v1','sand on a plate',.4,{extra:'chladni',burst:.6,why:'"the rings stand still like the sand on a plate when the bow string sings": a Chladni plate, the sand on the nodal lines'}],
 ['v1','told twice',.52,{shape:'rhombus',burst:.7,why:'"told twice": a second prism joins'}],
 ['v1','the third time round',.64,{shape:'trapezoid',burst:.8,why:'"the third time round": a third prism, a thief in the tale'}],
 ['v1','he wont say yes',.74,{gap:.55,dur:3.5,why:'"he won\'t say yes": the colour withholds'}],
 ['v1','throws it wide',.84,{burst:1,flash:.22,why:'"throws it wide": the lane throws the glow wide'}],
 ['v1','the dark keeps half',.89,{gap:.7,dur:3,why:'"the dark keeps half": half the colour goes out'}],
 ['v1','rain on tin',.95,{shape:'tri',extra:'-',why:'"ticks like rain on tin": one prism, every tick a photon'}],
 ['hook','',0,{shape:'bowtie',extra:'-',why:'the crowd: two prisms at one point'}],
 ['hook','oh no',.04,{val:-1,vd:3.2,gap:.5,dur:3,why:'"oh no": the beam tilts down, the colour contracts'}],
 ['hook','oh wow',.45,{val:1,vd:3.4,burst:1,flash:.3,why:'"oh wow": the beam tilts up, the colours burst'}],
 ['hook','half',.86,{gap:.4,dur:2,why:'"half"'}],
 ['v2','',0,{shape:'rhombus',extra:'-',why:'the wild thing: two prisms'}],
 ['v2','wild thing walks in',.02,{burst:1,why:'"a wild thing walks in": the colours burst'}],
 ['v2','fiddle wakes up',.14,{burst:.6,pulses:.5,pd:5,extra:'chladni',why:'"the fiddle wakes up": a pulse on every beat, and the plate that makes the sound visible'}],
 ['v2','flame goes gold',.28,{val:.6,vd:5,burst:.5,why:'"the flame goes gold": a warm tilt'}],
 ['v2','horse from the stars',.42,{shape:'trapezoid',burst:.8,why:'"a horse from the stars": a third prism'}],
 ['v2','louder they say it',.62,{gap:.5,dur:4,why:'"the louder they say it the less it\'s found": the colour drains'}],
 ['v2','boy rides out',.72,{shape:'long',burst:.6,why:'"the boy rides out where the road thins": four prisms in a row'}],
 ['v2','dust hangs charged',.84,{extra:'grating',why:'"dust ... in a crystal row": slits at prime positions'}],
 ['v2','rinses the cups',.96,{shape:'rhombus',extra:'-',why:'"he rinses the cups and sets them in line": calm, two prisms'}],
 ['dub','',0,{shape:'bigtri',extra:'-',why:'the deep voice: four prisms fold into one'}],
 ['dub','signal and noise',.03,{burst:.6,why:'"signal and noise"'}],
 ['dub','every mouth is a wire',.12,{extra:'etalon',why:'"every wire has a voice": rings of resonance'}],
 ['dub','the charge rearranged',.38,{extra:'polar',burst:.5,why:'"the charge rearranged": crossed filters change the light'}],
 ['dub','little machine',.52,{shape:'propeller',extra:'-',why:'"a little machine learns its way through the maze": three prisms turn'}],
 ['dub','switches itself off',.64,{gap:.9,dur:4,obs:5,why:'"a box with one switch that switches itself off": the colour switches off; a watcher appears'}],
 ['dub','a coin that was never shown',.84,{extra:'hole',why:'"a coin that was never shown": the dark object nothing returns from'}],
 ['dub','walks home alone',.97,{extra:'-',gap:.4,dur:3,why:'"the meaning walks home alone": one beam, subtracted'}],
 ['v3','',0,{shape:'propeller',extra:'polar',why:'the throw: three prisms turn, three crossed filters'}],
 ['v3','the bone goes down',.04,{burst:1.2,flash:.35,why:'"the bone goes down": the throw'}],
 ['v3','lane comes running',.14,{shape:'bigtri',burst:.9,why:'"the lane comes running"'}],
 ['v3','stamping starts',.26,{pulses:1,pd:9,extra:'caustics',why:'"the stamping starts": a pulse on every beat, the floor ripples'}],
 ['v3','a thousand rooms',.4,{shape:'hexagon',burst:.9,why:'"a thousand rooms in one small room": six prisms pack into one'}],
 ['v3','everyones sure',.52,{burst:.8,extra:'-',why:'"everyone\'s sure and the sure gets loud"'}],
 ['v3','the rumour runs',.64,{shape:'propeller',pulses:.8,pd:8,why:'"the rumour runs faster than the boy": the turn speeds up'}],
 ['v3','like a flare',.8,{flash:1,burst:1.4,why:'"the sure goes up like a flare": white'}],
 ['v3','its gone',.84,{gap:1,dur:3.5,why:'"and it\'s gone": blackout'}],
 ['v3','green ghost',.88,{ghost:5.5,why:'"a green ghost on the eye": the afterimage, the complement of the colour'}],
 ['v3','he sits by the bed',.95,{shape:'tri',extra:'-',hum:'sec',why:'"he sits by the bed and he hums": one prism, a slow breathing ring'}],
 ['pinch','',0,{shape:'hexagon',extra:'etalon',pulses:.9,pd:'sec',why:'the pinch: six prisms, rings stack, a pulse on every beat'}],
 ['pinch','a man cut in the rock',.1,{burst:.9,why:'"a man cut in the rock": the first hit'}],
 ['pinch','the sky stood on him',.45,{shape:'star',column:'sec',burst:1.1,why:'"the sky stood on him like a column": twelve prisms, a column of light'}],
 ['pinch','the lane climbs',.62,{burst:1.3,flash:.25,why:'"the lane climbs": the peak builds'}],
 ['pinch','he goes low',.8,{gap:.6,dur:2.5,burst:1.4,why:'"he goes low": the colour is crushed to white at the top of the climb'}],
 ['brk','',0,{flash:1,shape:'tri',extra:'-',gap:1,dur:'sec',obs:'sec',hum:'sec',why:'the bar with no beat: white, then nothing; the man alone, watched'}],
 ['v4','',0,{shape:'tri',extra:'-',why:'half-time: one prism, the colour returns slowly'}],
 ['v4','the drums come up the road',.04,{extra:'mirage',shape:'hexagon',burst:.8,why:'"the drums come up the road": the road of glass; six prisms'}],
 ['v4','one by one',.24,{burst:.6,pulses:.5,pd:4,why:'"they take them one by one": a soft pulse each'}],
 ['v4','every door goes shut',.5,{gap:.65,dur:3,why:'"every door goes shut": the colour drains'}],
 ['v4','he takes his coat down',.68,{shape:'tri',extra:'-',why:'"he takes his coat down": one prism again'}],
 ['v4','he hums what they cried',.82,{hum:'sec',burst:.7,why:'"he hums what they cried": the slow ring, the warm peak'}],
 ['decay','',0,{shape:'tri',extra:'slit',gap:.85,rise:11,dur:'sec',why:'the decay: the experiment, one photon per tick, the colour lets go'}],
 ['return','',0,{shape:'rhombus',extra:'-',burst:.8,why:'the first beat again: the colours return'}],
 ['return','gate swings wide',.05,{burst:.7,why:'"the gate swings wide": again, smaller'}],
 ['return','the cup is warm',.2,{hum:8,why:'"the cup is warm": the slow ring'}],
 ['return','and nobody',.92,{gap:.8,dur:5,why:'"and nobody": the light drains; the beat cuts'}]
];
const F = (shape, sub, swirl, sun) => [{ type: 'songform', song: 'cymatics', shape, sub, swirl, sun }];
const CH = (n) => (CHAPN[n] || '') + ' \u00b7 ' + (CHAP[n] || n);
const COL = { amber: '#ffb020', blue: '#7fb4ff', copper: '#c8743a' };
const EXTRA_MAP = {
  chladni: { type: 'plate', grains: 4500, dot: 3.4, color: COL.amber, opacity: 0.6 },
  etalon: { type: 'faraday', waves: [4, 6], dur: 2.5, opacity: 0.6 },
};
(window.VIZ_PACKS = window.VIZ_PACKS || []).push({
  id: 'cymatics',
  title: 'cymatic me',
  bpm: 95.7,
  videoStart: 0,
  length: 280.0,
  palette: { life: 25, digital: 210, flame: 40 },
  tune: { count: 300, kickThreshold: 1.0, reactivity: 0.5, beatLock: 1, forms: 1 },
  prism: { under: 0.35, bg: 0.5, calm: 0.22 },   // the Bench prisms and fields (layers/prismbench.js) lead; the song's own layers sit behind: under = GL song form, bg = particles and 2D forms, calm = share of them kept in the middle
  lyricStyles: { intro: 'whisper', v1: 'ink', hook: 'ghost', v2: 'wave', dub: 'rail', v3: 'fold', pinch: 'ember', brk: 'whisper', v4: 'rise', decay: 'melt', 'return': 'ink' },   // the tool's own lyric styles (layers/typography.js), one per section, moved by the story (layers/cymstyle.js)
  tale: { noExtras: true, rows: TALE, chap: CHAP, chapn: CHAPN, energy: ENERGY, extraMap: EXTRA_MAP },
  sections: [
    { name:"intro", act:CH("intro"), start:0.0, scene:"ink", order:[0.3, 0.35], digital:0.05, lights:0, hue:200, type:"whisper",
      forms:F("radar", [0.04, 0.05], "off", 0.5),
      lyrics:["half (half... half...)", "(tk) (tk tk)"] },
    { name:"v1", act:CH("v1"), start:18.64, scene:"flock", order:[0.15, 0.25], digital:0.1, lights:0, hue:190, type:"whisper",
      forms:F("radar", [0.08, 0.12], "bops", 0.4),
      lyrics:["so the gate swings wide and the field says now and the", "word gets out in front of the cow and the", "lane lights up like a gas tube struck, door to door with a", "tremble in it, every face a little more charged than before, and they", "carry it in like a coal in a glove, but he pours them tea and the", "tea won't move, and the steam goes up and it hangs in rings and the", "rings stand still like the sand on a plate when the bow string sings, and it", "goes round the well and it gets told twice and the second time it's got", "teeth and ice and the third time round there's a thief in the tale and a", "hole in the fence and a ghost on the rail and he", "won't say yes and he won't say how and the", "cup holds heat like a held-back vow and the", "lane takes the glow and it throws it wide and the", "dark keeps half and the half's inside and the", "ticks come down like rain on tin, uneven, every one a door, and", "no one knows which door is next, the lane just counts them on the floor"] },
    { name:"hook", act:CH("hook"), start:70.0, scene:"ring", order:[0.2, 0.3], digital:0.1, lights:0, hue:175, type:"whisper",
      forms:F("torus", [0.05, 0.1], "bops", 0.6),
      lyrics:["(oh no) mm", "(oh wow) mm", "(tk) half (half)"] },
    { name:"v2", act:CH("v2"), start:79.13, scene:"flock", order:[0.15, 0.3], digital:0.15, lights:0, hue:40, type:"whisper",
      forms:F("mobius", [0.08, 0.14], "bops", 0.5),
      lyrics:["(tk) a wild thing walks in on its own sound and the", "lane flips over, the frown spun round and the", "fiddle wakes up and the cups go round and the", "same mouths swear it's the best thing found, so the", "flame goes gold in the telling, he feeds it an apple, won't crown it, won't", "hold it, won't drown it, just lets the light ground it, or", "maybe he's slow or maybe he's sound, any", "way the drum keeps walking round, so it's a", "horse from the stars, it's a horse for ten, it's a", "sign, it's a deal, it's a door in the ground, and then the", "louder they say it the less it's found, and the", "boy rides out where the road thins down, and the", "wild thing knows what the boy don't know, and the", "old man watches the dust come slow, and the", "dust hangs charged in a crystal row, every grain held apart by the", "same small sign, and he rinses the cups and he sets them in line"] },
    { name:"dub", act:CH("dub"), start:133.76, scene:"ink", order:[0.35, 0.3], digital:0.35, lights:0, hue:215, type:"whisper",
      forms:F("knot", [0.1, 0.18], "off", 0.4),
      lyrics:["every word in the lane is a signal and noise (noise... noise...)", "every mouth is a wire and every wire has a voice (voice...)", "send it down the line and it comes back changed", "same letters, new meaning, the charge rearranged", "a little machine learns its way through the maze (maze...)", "a box with one switch that switches itself off and stays (stays...)", "a juggler on one wheel keeps the whole sky thrown", "my oldest ancestor is a coin that was never shown (shown...)", "the message isn't the meaning, the meaning walks home alone"] },
    { name:"v3", act:CH("v3"), start:158.17, scene:"vortex", order:[0.2, 0.4], digital:0.2, lights:0, hue:25, type:"whisper",
      forms:F("helix", [0.1, 0.2], "accel", 0.5),
      lyrics:["(tk) it throws him and the bone goes down and the", "lane comes running, the whole of the town and the", "stamping starts till the floorboards frown and a", "thousand rooms in one small room drown, 'cause", "everyone's sure and the sure gets loud and the", "loud is a coat that the scared wear proud and the", "rumour runs faster than the boy could run and the", "gold paint peels under somebody's sun and the", "wire runs hot and the signal's all hiss and they'd", "trade the whole horse for the leg as it is and the", "sure goes up like a flare and it's gone and it", "leaves a green ghost on the eye it shone on, un", "til he sits by the bed and he hums", "and a hum's not a word so the word don't come"] },
    { name:"pinch", act:CH("pinch"), start:193.92, scene:"vortex", order:[0.4, 0.6], digital:0.25, lights:0, hue:45, type:"whisper",
      forms:F("funnel", [0.1, 0.25], "accel", 0.7),
      lyrics:["a man cut in the rock, squatting under a ring of light", "knees bent, arms up, the sky stood on him like a column", "the lane climbs, he goes low", "(mm)"] },
    { name:"brk", act:CH("brk"), start:205.5, scene:"ink", order:[0.5, 0.5], digital:0.05, lights:0, hue:220, type:"whisper",
      forms:F("enso", [0.45, 0.65], "off", 1.0),
      lyrics:["(mm)"] },
    { name:"v4", act:CH("v4"), start:212.5, scene:"ring", order:[0.2, 0.3], digital:0.1, lights:0, hue:195, type:"whisper",
      forms:F("road", [0.1, 0.15], "off", 0.6),
      lyrics:["(tk) the drums come up the road for everyone", "the able and the young, they take them one by one", "they pass the bed where the broken one is lying", "and every door goes shut, the kettle stops its sighing", "and he takes his coat down, he walks to their door", "and he hums what they cried and he doesn't say what for"] },
    { name:"decay", act:CH("decay"), start:231.76, scene:"melt", order:[0.3, 0.6], digital:0.05, lights:0, hue:210, type:"whisper",
      forms:F("twist", [0.2, 0.5], "off", 0.3),
      lyrics:["the glow in the tube lets go of its colour one atom at a time and no one calls which", "half the lane is dark, half still glows", "a tick, a tick", "then one", "(tk)"] },
    { name:"return", act:CH("return"), start:244.96, scene:"ink", order:[0.3, 0.35], digital:0.05, lights:0, hue:200, type:"whisper",
      forms:F("radar", [0.1, 0.3], "off", 0.4),
      lyrics:["so the gate swings wide and the cup is warm", "and nobody poured it and nobody"] }
  ],
});
})();
