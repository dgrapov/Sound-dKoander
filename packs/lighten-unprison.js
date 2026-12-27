// lighten unprison: the Sonic Kaleidoscope (layers/lukaleido.js) is this song's own picture; the forms below take over when another look is chosen.
(() => {
(window.VIZ_LAYERS = window.VIZ_LAYERS || {})['lighten-unprison'] = () => {
for (const [flag, src] of [['__tybhear', 'layers/hear.js'], ['__tybcons', 'layers/tybconsole.js'], ['__lukal', 'layers/lukaleido.js'], ['__lulogs', 'layers/lulogs.js'], ['__tybview', 'layers/tybview.js']]) {
  if (!window[flag]) { window[flag] = 1; const s = document.createElement('script'); s.src = src + '?v=' + Date.now(); s.async = false; document.head.appendChild(s); }
}
};
const F = (shape, sub, swirl, sun, extra) => [Object.assign({ type: 'songform', song: 'lighten-unprison', shape, sub, swirl, sun }, extra || {})];
const S = (name, act, start, scene, hue, type, forms) => ({ name, act, start, scene, order: [0.3, 0.45], digital: 0.05, lights: 0, hue, type, forms, lyrics: [] });
(window.VIZ_PACKS = window.VIZ_PACKS || []).push({
  id: 'lighten-unprison', title: 'lighten unprison', bpm: 117.7, videoStart: 0, length: 336.35,
  spectra: 'songs/lighten-unprison/spectra.js',
  palette: { life: 270, digital: 200, flame: 38 },
  tune: { count: 300, kickThreshold: 1.0, reactivity: 0.5, beatLock: 1, forms: 1 },
  sections: [
    S('Intro', 'I · One light', 0, 'ink', 40, 'whisper', F('radar', [0.04, 0.05], 'off', 0.6)),
    S('War Chant', 'I · One light', 26.09, 'ring', 30, 'wave', F('torus', [0.08, 0.12], 'bops', 0.5)),
    S('Verse 1', 'II · The world under glass', 64.39, 'flock', 45, 'fold', F('mobius', [0.1, 0.15], 'bops', 0.5)),
    S('Chorus', 'II · The world under glass', 88.33, 'ring', 38, 'ember', F('road', [0.12, 0.18], 'bops', 0.8)),
    S('Verse 2', 'III · Blue toward, red away', 113.76, 'ink', 215, 'melt', F('twist', [0.14, 0.2], 'bops', 0.5)),
    S('Verse 3', 'III · Blue toward, red away', 130.04, 'ghost', 5, 'ghost', F('helix', [0.16, 0.22], 'bops', 0.5)),
    S('Bridge', 'IV · No other', 145.8, 'vortex', 20, 'seek', F('funnel', [0.2, 0.26], 'accel', 0.5)),
    S('Break', 'IV · No other', 155.48, 'cymatics', 45, 'wave', F('knot', [0.2, 0.28], 'bops', 0.6)),
    S('Far Voices', 'V · Wings and rain', 181.98, 'ghost', 265, 'whisper', F('radar', [0.26, 0.34], 'off', 0.4)),
    S('Tabernacle', 'V · Wings and rain', 203.4, 'ring', 280, 'crystal', F('torus', [0.28, 0.36], 'bops', 0.7)),
    S('Drop', 'VI · Down is up', 220.21, 'vortex', 340, 'seek', F('funnel', [0.3, 0.42], 'accel', 0.6)),
    S('Verse 4', 'VI · Down is up', 243.65, 'fold', 200, 'fold', F('mobius', [0.34, 0.44], 'bops', 0.5)),
    S('Final Chorus', 'VII · Still warm', 276.79, 'ring', 38, 'ember', F('road', [0.36, 0.46], 'bops', 1, { whole: 1 })),
    S('Outro', 'VII · Still warm', 301.82, 'ink', 30, 'whisper', F('enso', [0.5, 0.65], 'off', 1, { whole: 1 })),
  ],
});
})();
