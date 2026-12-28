// Effects and music are synthesised here. Speech is recorded; a line without a recording uses the device's Hindi voice.
import { LINES } from './lines.js';
const LOUD = .85; let ctx, master, voice, wind, rain, crowd, noiseBuf, muted = false;
export function startAudio() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = LOUD; const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = .002; limit.release.value = .15; master.connect(limit).connect(ctx.destination);
  voice = ctx.createDynamicsCompressor(); voice.threshold.value = -20; voice.ratio.value = 5; voice.attack.value = .003; voice.release.value = .12; const up = ctx.createGain(); up.gain.value = 1.5; voice.connect(up).connect(limit); // speech sits on top of everything
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  wind = noise('bandpass', 500, .6); crowd = noise('bandpass', 420, 1.4); crowd.g.gain.value = .035;
  rain = noise('highpass', 1800, .3);
  tune();
  (async () => { for (const l of Object.values(LINES).flat()) if (!await clip(l.id)) return; })(); // none recorded yet: stop at the first miss
}
function noise(type, freq, q, stop, out = master) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
  s.connect(f).connect(g).connect(out); s.start(); if (stop) s.stop(stop);
  return { f, g };
}
function tone(type, freq, at, len, vol, out = master) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .01); g.gain.exponentialRampToValueAtTime(.0001, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len + .02); return o;
}
export function setRain(v) { if (ctx) rain.g.gain.setTargetAtTime(v * .13, ctx.currentTime, .6); }
export function setWind(v) { if (ctx) { wind.g.gain.setTargetAtTime(v * .4, ctx.currentTime, .1); wind.f.frequency.setTargetAtTime(300 + v * 1100, ctx.currentTime, .1); } }
export function scream(pitch = 1) {
  if (!ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(420 * pitch, t); o.frequency.linearRampToValueAtTime(760 * pitch, t + .25); o.frequency.linearRampToValueAtTime(480 * pitch, t + 1.1);
  v.frequency.value = 8; vg.gain.value = 22; v.connect(vg).connect(o.frequency);
  f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 1.6;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .08); g.gain.linearRampToValueAtTime(0, t + 1.15);
  o.connect(f).connect(g).connect(master); o.start(t); v.start(t); o.stop(t + 1.2); v.stop(t + 1.2);
}
// Measured with an analyser: quiet sounds are lifted, sharp ones held back, so they sit together.
const VOL = { dhol: .65, firework: 2.4, siren: 2.6, monkey: 2.6, pom: 3.2, pip: 3, wings: 2.2, moo: 1.7, coin: 2.2, win: 1.8, horn: 1.8, fail: 1.8, pop: .6, slap: .8 }, buses = {};
export function sfx(name) {
  if (!ctx || !VOL[name]) return play(name);
  const all = master; if (!buses[name]) { buses[name] = ctx.createGain(); buses[name].gain.value = VOL[name]; buses[name].connect(master); }
  master = buses[name]; try { play(name); } finally { master = all; }
}
function play(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (name === 'coin') { tone('square', 1320, t, .1, .08); tone('square', 1760, t + .08, .25, .08); }
  if (name === 'tear') { const n = noise('highpass', 1800, .8, t + .5); n.g.gain.setValueAtTime(0, t); for (let i = 0; i < 14; i++) { n.g.gain.setValueAtTime(.25 + Math.random() * .3, t + i * .03); n.g.gain.setValueAtTime(.05, t + i * .03 + .015); } n.g.gain.setValueAtTime(0, t + .44); }
  if (name === 'thunder') { const n = noise('lowpass', 160, .4, t + 3.2); n.g.gain.setValueAtTime(.001, t); n.g.gain.exponentialRampToValueAtTime(.9, t + .15); n.g.gain.exponentialRampToValueAtTime(.001, t + 3); }
  if (name === 'clap') { const n = noise('bandpass', 1900, .7, t + .12); n.g.gain.setValueAtTime(.9, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .1); }
  if (name === 'splash') { const n = noise('bandpass', 1400, .5, t + .7); n.g.gain.setValueAtTime(.5, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .65); n.f.frequency.linearRampToValueAtTime(500, t + .6); }
  const hit = (type, f, at, len, vol, q = .7, to) => { const n = noise(type, f, q, at + len + .03); n.g.gain.setValueAtTime(0, t); n.g.gain.setValueAtTime(vol, at); n.g.gain.exponentialRampToValueAtTime(.001, at + len); if (to) n.f.frequency.linearRampToValueAtTime(to, at + len); }, bend = (type, a, b, at, len, vol) => tone(type, a, at, len, vol).frequency.linearRampToValueAtTime(b, at + len);
  if (name === 'whoosh') hit('bandpass', 500, t, .2, .5, 1.2, 1600);
  if (name === 'slap') { hit('bandpass', 1500, t, .07, 1.6, .6); hit('highpass', 3200, t, .035, 1.1); hit('bandpass', 1300, t + .11, .08, .3); hit('bandpass', 1200, t + .22, .08, .12); } // chataak, with an echo
  if (name === 'punch') { bend('sine', 190, 55, t, .16, .9); hit('lowpass', 900, t, .09, 1.2); hit('bandpass', 2200, t, .03, .5); }
  if (name === 'kick') { bend('sine', 130, 38, t, .28, 1); hit('lowpass', 600, t, .15, 1.3); }
  if (name === 'boom') { bend('sine', 95, 32, t, 1.5, 1); bend('triangle', 190, 60, t, .35, .4); hit('lowpass', 300, t, .9, .8); } // the big reel drop
  if (name === 'dhol') for (const [i, low] of [[0, 1], [1.5, 0], [2, 0], [3, 1], [4, 1], [5, 0], [5.5, 0], [6, 1], [7, 1], [8, 1]]) { const a = t + i * .11; if (low) bend('sine', 150, 62, a, .2, .7); hit('bandpass', low ? 700 : 1900, a, .05, low ? .4 : .8, 1.5); }
  if (name === 'rim') { bend('sine', 210, 120, t, .1, .5); bend('sine', 150, 80, t + .14, .12, .6); hit('highpass', 5200, t + .32, .5, .35); } // ba-dum-tss
  if (name === 'fail') [[294, .3], [277, .3], [262, .3], [247, .95]].reduce((a, [f, len]) => { bend('sawtooth', f, f * .95, a, len, .13); bend('square', f / 2, f * .47, a, len, .06); return a + len + .03; }, t); // sad trombone
  if (name === 'horn') for (const a of [0, .16, .32]) for (const f of [466, 587, 698]) bend('sawtooth', f, f * .985, t + a, a === .32 ? .75 : .13, .09);
  if (name === 'drama') [[0, 196, .16], [.18, 196, .16], [.36, 311, 1.1]].forEach(([a, f, len]) => { for (const m of [1, 1.19, 1.5]) tone('sawtooth', f * m, t + a, len, .09); bend('sine', 90, 50, t + a, .3, .6); }); // serial-style shock
  if (name === 'scratch') { hit('bandpass', 900, t, .12, 1, 4, 3200); hit('bandpass', 3200, t + .13, .2, 1, 4, 500); }
  if (name === 'firework') { const d = .25 + Math.random() * .3; bend('sine', 110, 40, t + d, .5, .35); hit('lowpass', 900, t + d, .5, .35, .7, 200); for (let i = 0; i < 9; i++) hit('highpass', 3500, t + d + .35 + Math.random() * .8, .03, .1); }
  if (name === 'pop') { hit('highpass', 900, t, .06, 1.3); bend('sine', 500, 120, t, .07, .3); }
  if (name === 'bat') { hit('bandpass', 850, t, .06, 1.8, 1.5); bend('triangle', 420, 190, t, .09, .6); }
  if (name === 'bell') for (let i = 0; i < 4; i++) for (const [f, v] of [[1180, .3], [2360, .12], [3170, .07]]) tone('sine', f, t + i * .16, 1.4, v);
  if (name === 'wings') for (let i = 0; i < 14; i++) hit('bandpass', 700 + Math.random() * 500, t + i * .055 + Math.random() * .02, .05, .5 * (1 - i / 15), 1.2);
  if (name === 'pip') for (const a of [0, .16]) bend('square', 740, 720, t + a, .1, .035);
  if (name === 'pom') { const f = [330, 415, 494, 415]; f.forEach((q, i) => bend('sawtooth', q, q, t + i * .15, .14, .05)); }
  if (name === 'monkey') for (let i = 0; i < 6; i++) bend('square', 900 + Math.random() * 500, 1500 + Math.random() * 700, t + i * .09, .07, .06);
  if (name === 'moo') { bend('sawtooth', 150, 105, t, 1.3, .22); bend('triangle', 300, 215, t + .05, 1.2, .16); }
  if (name === 'beep') for (const f of [392, 494]) for (const a of [0, .2]) bend('square', f, f, t + a, .15, .09);
  if (name === 'siren') for (let i = 0; i < 4; i++) { bend('square', 620, 940, t + i * .5, .25, .045); bend('square', 940, 620, t + i * .5 + .25, .25, .045); }
  if (name === 'boing') { const o = tone('sine', 180, t, .7, .35); for (let i = 0; i < 9; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 190 + i * 8 : 420 - i * 22, t + .07 * (i + 1)); }
  if (name === 'cricket') for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) tone('sine', 4300, t + i * .5 + k * .045, .035, .07);
  if (name === 'step') hit('lowpass', 420 + Math.random() * 260, t, .06, .16);
  if (name === 'wade') hit('bandpass', 700 + Math.random() * 400, t, .22, .14, .8, 350);
  if (name === 'click') tone('square', 900, t, .03, .04);
  if (name === 'whistle') for (const [a, len] of [[0, .22], [.3, .6]]) for (const f of [2350, 2480]) { const o = tone('sine', f, t + a, len, .16), v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 32; vg.gain.value = 130; v.connect(vg).connect(o.frequency); v.start(t + a); v.stop(t + a + len); }
  if (name === 'laugh') for (let p = 0; p < 4; p++) { const f = 170 + p * 55 + Math.random() * 40; for (let i = 0; i < 7; i++) { const a = t + p * .09 + i * .17, n = noise('bandpass', f * 5, 4, a + .12); n.g.gain.setValueAtTime(0, t); n.g.gain.setValueAtTime(.12, a); n.g.gain.linearRampToValueAtTime(0, a + .1); const o = tone('sawtooth', f * (1.15 - i * .03), a, .11, .035); o.frequency.linearRampToValueAtTime(f * .8, a + .11); } }
  if (name === 'match') { const n = noise('highpass', 3000, .6, t + .5); n.g.gain.setValueAtTime(.35, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .45); }
  if (name === 'spit') { const n = noise('bandpass', 2600, 1.2, t + .16); n.g.gain.setValueAtTime(.45, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .14); }
  if (name === 'gulp') for (let i = 0; i < 3; i++) { const o = tone('sine', 190, t + i * .32, .16, .3); o.frequency.linearRampToValueAtTime(340, t + i * .32 + .14); }
  if (name === 'door') { tone('square', 80, t, .08, .2); tone('triangle', 240, t + .1, .12, .1); }
  if (name === 'clack') tone('square', 95, t, .05, .12);
  if (name === 'no') { tone('sawtooth', 160, t, .18, .1); tone('sawtooth', 120, t + .18, .3, .1); }
  if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, t + i * .13, .4, .2));
  if (name === 'thud') { tone('sine', 70, t, .25, .5); const n = noise('lowpass', 300, 1, t + .2); n.g.gain.setValueAtTime(.4, t); n.g.gain.linearRampToValueAtTime(0, t + .18); }
  if (name === 'ulti') for (let i = 0; i < 3; i++) {
    const a = t + .3 + i * .6, n = noise('bandpass', 650, 2, a + .5);
    n.g.gain.setValueAtTime(0, t); n.g.gain.setValueAtTime(.5, a); n.g.gain.linearRampToValueAtTime(0, a + .42); n.f.frequency.setValueAtTime(900, a); n.f.frequency.linearRampToValueAtTime(260, a + .4);
    const o = tone('sawtooth', 105, a, .35, .15); o.frequency.linearRampToValueAtTime(70, a + .35);
  }
}
let music;
function tune() { // original dhol beat with a bouncy tune over it, louder near the plaza
  music = ctx.createGain(); music.gain.value = .3; music.connect(master);
  const LEAD = [[7, null, 7, 9, 10, null, 9, 7, 5, null, 5, 7, 9, 7, 5, 4], [0, 4, 5, 7, null, 7, 9, 7, 10, 9, 7, 5, 4, null, 0, null], [12, null, 10, 12, 9, null, 7, 9, 10, 9, 7, 5, 4, 5, 4, 0]], b = .118;
  let i = 0, at = ctx.currentTime + .1;
  setInterval(() => {
    if (ctx.currentTime > at + 1) at = ctx.currentTime + .1; // tab was in the background
    for (; at < ctx.currentTime + .5; at += b, i++) {
      if (music.gain.value < .01) continue; const k = i % 16, bar = (i / 16 | 0) % 16, t = at + (k % 2 ? .02 : 0), hit = (f, len, v) => { const n = noise('bandpass', f, 1.4, t + len, music); n.g.gain.setValueAtTime(0, ctx.currentTime); n.g.gain.setValueAtTime(v, t); n.g.gain.exponentialRampToValueAtTime(.001, t + len); };
      if ([0, 3, 6, 8, 11, 14].includes(k)) tone('sine', 125, t, .2, .6, music).frequency.exponentialRampToValueAtTime(58, t + .18);
      if ([2, 4, 5, 7, 10, 12, 13, 15].includes(k)) hit(1900, .05, k % 4 === 2 ? .5 : .28); if (k === 4 || k === 12) hit(1200, .1, .55);
      if (k % 4 === 0) tone('triangle', 98 * 2 ** ([0, 0, 5, 7][bar % 4] / 12), t, .22, .3, music);
      const n = bar % 8 < 6 ? LEAD[[0, 1, 0, 2, 0, 1][bar % 8]][k] : null; if (n !== null) { const f = 392 * 2 ** ((n + (bar > 7 ? 5 : 0)) / 12); tone('sawtooth', f, t, .13, .055, music); tone('square', f * 2, t, .1, .02, music); } // two bars in eight are drums alone
    }
  }, 150);
}
// ---------- three radio stations for the battery cart, all original ----------
let radioG, radioN = 0, radioI = 0, radioAt = 0;
export function radio(n) {
  radioN = n; if (!ctx) return; if (!radioG) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 130; radioG = ctx.createGain(); radioG.gain.value = 0; radioG.connect(f).connect(master); setInterval(playRadio, 120); } radioG.gain.setTargetAtTime(n ? .95 : 0, ctx.currentTime, .1); radioI = 0; radioAt = ctx.currentTime + .1;
}
const TUNES = [[0, 1, 4, 5, 4, 1, 0, null, 5, 7, 8, 7, 5, 4, 1, 0], [0, null, 3, 5, null, 7, 5, 3, 10, null, 7, 5, 3, 5, 3, 0], [0, null, 4, null, 7, 9, 7, null, 5, null, 4, 2, 0, null, -3, null]];
function playRadio() {
  if (!radioN) return; if (ctx.currentTime > radioAt + 1) radioAt = ctx.currentTime + .1; const b = [.125, .122, .21][radioN - 1], R = radioG;
  for (; radioAt < ctx.currentTime + .4; radioAt += b, radioI++) {
    const i = radioI % 16, bar = (radioI / 16 | 0) % 8, t = radioAt, lift = bar > 3 ? 5 : 0, hit = (f, len, v) => { const n = noise('bandpass', f, 1.2, t + len, R); n.g.gain.setValueAtTime(v, t); n.g.gain.exponentialRampToValueAtTime(.001, t + len); }, thud = (f, len, v) => tone('sine', f, t, len, v, R).frequency.exponentialRampToValueAtTime(f * .5, t + len);
    if (radioN === 1) { if ([0, 3, 6, 8, 11, 14].includes(i)) thud(110, .2, .55); if ([2, 4, 7, 10, 12, 13, 15].includes(i)) hit(1700, .06, .5); if (i % 4 === 0) hit(6000, .05, .25); const n = TUNES[0][(i + bar * 2) % 16]; if (n !== null && bar % 4 !== 3) tone('sawtooth', 440 * 2 ** ((n + lift) / 12), t, .16, .1, R); }
    if (radioN === 2) { if (i % 4 === 0) thud(125, .18, .7); if (i % 8 === 4) hit(1900, .13, .5); if (i % 4 === 2) hit(7500, .06, .4); tone('sawtooth', (i % 4 === 2 ? 2 : 1) * 73.4 * 2 ** ([0, 0, 3, 5][bar % 4] / 12), t, .1, .16, R); const n = TUNES[1][i]; if (n !== null && bar > 1) tone('square', 587 * 2 ** (n / 12), t, .15, .06, R); if (i === 0) for (const k of [0, 3, 7]) tone('triangle', 293.7 * 2 ** (([0, 0, 3, 5][bar % 4] + k) / 12), t, 1.6, .07, R); }
    if (radioN === 3) { const n = TUNES[2][(i + (bar % 2) * 3) % 16]; if (n !== null) { const o = tone('triangle', 392 * 2 ** ((n + (bar > 5 ? 7 : 0)) / 12), t, .5, .26, R); o.frequency.setTargetAtTime(o.frequency.value * 1.012, t + .15, .08); } if (i % 6 === 0) thud(98, .3, .4); if (i % 6 === 2 || i % 6 === 4) hit(900, .07, .22); if (i % 6 === 0) for (const k of [0, 4, 7]) tone('sine', 196 * 2 ** ((k + [0, 5, 7, 0][bar % 4]) / 12), t, 1.2, .07, R); }
  }
}
// ---------- what you hear inside the shows ----------
// Every hall has its own music, and every stage in it adds its own sounds. All made here, a sixteenth of a bar at a time.
let hall, hallIn, hallNow = null, hallStage = 0, hallI = 0, hallAt = 0;
const slide = (type, a, b, at, len, vol) => { const o = tone(type, a, at, len, vol, hallIn); o.frequency.linearRampToValueAtTime(b, at + len); return o; };
const pluck = (f, at, vol = .2, len = .8) => { tone('sawtooth', f, at, len * .4, vol * .35, hallIn); tone('triangle', f, at, len, vol, hallIn); };
const drum = (f, at, vol = .5, len = .22) => slide('sine', f * 1.7, f, at, len, vol);
const hiss = (type, f, at, len, vol, q = .7, to) => { const n = noise(type, f, q, at + len + .05, hallIn), t = ctx.currentTime; n.g.gain.setValueAtTime(0, t); n.g.gain.setValueAtTime(0, at); n.g.gain.linearRampToValueAtTime(vol, at + len * .15); n.g.gain.linearRampToValueAtTime(0, at + len); if (to) n.f.frequency.linearRampToValueAtTime(to, at + len); };
const step = (root, n) => root * 2 ** (n / 12), any = p => Math.random() < p, claps = at => { for (let k = 0; k < 7; k++) hiss('bandpass', 1300 + Math.random() * 1200, at + Math.random() * .2, .05, .16, 1); };
const SOUND = {
  bharat(i, at, s) { // tanpura, sitar and tabla; dhol for Holi
    if (i % 8 === 0) for (const n of [0, 7, 12]) tone('sawtooth', step(98, n), at + n * .03, 2.4, .035, hallIn);
    const raga = [0, 4, 6, 7, 11, 12, 11, 7, 6, 4, 6, 7, 4, 1, 0, null], n = raga[(i / 2 | 0) % 16]; if (i % 2 === 0 && n !== null && (s !== 2 || i % 4 === 0)) pluck(step(392, n), at, .13);
    if (s === 6) { if (i % 4 === 0 || i % 8 === 3) drum(75, at, .6); if (i % 4 === 2) hiss('bandpass', 1700, at, .07, .4, 1.5); } else if (s !== 2 && s !== 5) { if (i % 8 === 0) drum(85, at, .35); if ([3, 4, 6].includes(i % 8)) drum(290, at, .16, .1); }
    if (s === 2 && i % 12 === 0) hiss('bandpass', 420, at, 1.8, .16, 1.5, 800); // mountain wind
    if (s === 5 && i % 6 === 0) { tone('sine', 1245, at, 1.4, .14, hallIn); tone('sine', 2490, at, .8, .05, hallIn); } // temple bell
    if (s === 4 && i % 8 === 0) hiss('lowpass', 500, at, 1.1, .2); if (s === 3 && i % 16 === 0) slide('sawtooth', 130, 82, at, .9, .07);
  },
  samandar(i, at, s) { // under water
    if (i % 8 === 0) { hiss('lowpass', 210, at, 1.9, .55, .8, 330); tone('sine', step(110, [0, 5, 3, 7][(i / 8 | 0) % 4]), at, 2.6, .1, hallIn); tone('sine', step(220, [7, 12, 10, 14][(i / 8 | 0) % 4]), at + .3, 2.2, .05, hallIn); }
    if (any(.3)) { const f = 350 + Math.random() * 600; slide('sine', f, f * 1.9, at, .09, .1); }
    if (s === 5 && i % 14 === 0) { slide('sine', 190, 420, at, 1.3, .22); slide('sine', 420, 150, at + 1.25, 1.2, .2); } // whale song
    if (s === 6) { if (i % 8 === 0) drum(52, at, .8, .35); if (i % 8 === 2) drum(58, at, .8, .35); if (i % 32 === 20) hiss('lowpass', 900, at, .6, .6); }
    if (s === 3 && i % 12 === 0) slide('sawtooth', 95, 70, at, .8, .07); if (s === 4 && i % 5 === 0) slide('sine', 260, 120, at, .2, .14); if (s < 3 && i % 6 === 0) tone('sine', step(880, [0, 4, 7, 11, 14][i % 5]), at, .7, .06, hallIn);
  },
  filmy(i, at, s) {
    if (s === 0) { hiss('bandpass', 2600, at, .03, .3, 2); if (i % 2 === 0) tone('square', step(330, [0, 4, 7, 9, 12, 9, 7, 4][(i / 2 | 0) % 8]), at, .16, .05, hallIn); return; } // projector and piano
    if (s === 3) { if (i % 16 === 0) for (const n of [0, 3, 6]) tone('sawtooth', step(73, n), at, 1.8, .08, hallIn); if (i % 16 === 10) for (let k = 0; k < 6; k++) slide('sawtooth', 175 - k * 9, 120, at + k * .2, .16, .13); return; } // villain laughs
    if (s === 4) { if (i % 2 === 0) tone('sawtooth', step(98, [0, 0, 3, 0, 5, 3, 0, -2][(i / 2 | 0) % 8]), at, .16, .1, hallIn); if (i % 4 === 0) drum(65, at, .5); if (i % 14 === 0) { hiss('lowpass', 420, at, 1.3, 1.1, .5, 70); drum(42, at, .8, .6); } if (i % 7 === 3) hiss('bandpass', 1100, at, .06, .8, 1); return; }
    if (s === 5) hiss('highpass', 2200, at, .3, .09); if (s === 6) { claps(at); if (i % 16 === 0) [0, 4, 7, 12].forEach((n, k) => tone('sawtooth', step(262, n), at + k * .13, .8, .07, hallIn)); return; }
    const slow = s === 2 || s === 5, m = slow ? [0, null, 4, 7, null, 9, 7, 4, 5, null, 4, 2, null, 4, 0, null] : [0, 0, 3, 5, 7, 5, 3, 0, 10, 7, 5, 7, 3, 5, 0, null], n = m[(slow ? i / 2 | 0 : i) % 16]; if (n !== null && (!slow || i % 2 === 0)) pluck(step(440, n), at, .14, slow ? 1.1 : .35);
    if (i % 4 === 0) drum(slow ? 95 : 68, at, slow ? .25 : .6); if (!slow && i % 4 === 2) { hiss('bandpass', 1800, at, .09, .5, 1); tone('sawtooth', step(110, [0, 3, 5, 0][(i / 4 | 0) % 4]), at, .2, .12, hallIn); } if (!slow && i % 2) hiss('highpass', 7000, at, .03, .14);
  },
  haveli(i, at, s) {
    if (i % 12 === 0) { hiss('bandpass', 330, at, 2.1, .35, 3, 620); for (const n of [0, 1, 6]) tone('sine', step(82, n), at, 2.6, .09, hallIn); }
    if (i % 8 === 0) drum(48, at, .55, .16); if (i % 8 === 1) drum(44, at + .06, .4, .16); // heartbeat
    if (s === 0 && i % 24 === 8) for (const k of [0, .5]) slide('sine', 460, 390, at + k, .42, .13); // owl
    if (s === 1 && i % 10 === 4) slide('sawtooth', 70, 130, at, .7, .06); if (s === 2 && i % 3 === 0) hiss('bandpass', 2300 + Math.random() * 900, at, .03, .6, 5); // rattling bones
    if (s === 3 && i % 16 === 0) { slide('sawtooth', 60, 150, at, 1.2, .09); slide('sawtooth', 110, 70, at + 1, 1, .16); } // coffin lid, then a groan
    if (s === 4 && i % 3 === 0) tone('sine', step(784, [0, 3, 7, 6, 3, 8, 7, 3][(i / 3 | 0) % 8]), at, .9, .09, hallIn); // music box
    if (s === 4 && i % 8 === 4) slide('triangle', 620, 480, at, .5, .05); if (s === 5) for (let k = 0; k < 3; k++) hiss('highpass', 3500, at + k * .045, .015, .28);
    if (s === 6 && i % 22 === 6) { for (const f of [1050, 1120, 1480]) slide('sawtooth', f, f * 1.35, at, .9, .09); hiss('bandpass', 1500, at, .9, .5, 1); }
  },
  space(i, at, s) {
    if (i % 16 === 0) for (const n of [[0, 7, 14], [-4, 3, 10], [-7, 0, 9], [-5, 2, 11]][(i / 16 | 0) % 4]) tone('triangle', step(131, n), at, 3.2, .09, hallIn);
    if (s === 0) { hiss('lowpass', i % 60 < 18 ? 120 : 480, at, .3, i % 60 < 18 ? .15 : .9, .5); if (i % 60 < 18 && i % 6 === 0) tone('square', 880, at, .12, .09, hallIn); return; }
    if (s === 6) { if (i % 4 === 0) drum(70, at, .55); if (i % 4 === 2) hiss('highpass', 6000, at, .05, .2); slide('square', step(330, [0, 7, 12, 3, 10, 7, 15, 12][i % 8]), step(330, [2, 5, 14, 5, 8, 9, 12, 10][i % 8]), at, .12, .05); return; }
    if (s === 5) { if (i % 8 === 0) slide('sawtooth', 130, 38, at, 1.8, .16); hiss('lowpass', 200, at, .3, .4); return; }
    if ((s === 1 || s === 4) && i % 20 === 0) { tone('sine', 2475, at, .22, .08, hallIn); for (let k = 0; k < 9; k++) hiss('bandpass', 700 + Math.random() * 900, at + .35 + k * .12, .09, .16, 3); tone('sine', 2525, at + 1.6, .22, .08, hallIn); } // radio
    if (s === 2 && i % 4 === 0) { slide('square', 95, 120, at, .3, .04); if (i % 12 === 0) tone('sine', 1600, at, .08, .1, hallIn); } if (any(.16)) tone('sine', step(1047, [0, 2, 7, 9, 12][i % 5]), at, 1.1, .05, hallIn);
  },
  film(i, at, s) {
    tone('square', 90, at, .05, .1, hallIn); if (i % 2 === 0) hiss('bandpass', 700, at, .4, .25, .6);
    if (i % 4 === 0) drum(60, at, .45); if (i % 2 === 0) tone('sawtooth', step(110, [0, 0, 7, 5, 0, 3, 5, 10][(i / 2 | 0) % 8]), at, .2, .08, hallIn);
    if (s === 0) { if (any(.12)) slide('sine', 2200, 3100, at, .12, .05); if (i % 26 === 14) { slide('sawtooth', 150, 55, at, 1.5, .3); hiss('lowpass', 700, at, 1.4, .7, 1, 180); } } // birds and a roar
    if (s === 1) { hiss('lowpass', 190, at, .3, .5); if (any(.2)) drum(120, at, .3, .1); } if (s === 2 && i % 2 === 0) tone('sine', step(1319, [0, 4, 7, 11, 14, 11, 7, 4][(i / 2 | 0) % 8]), at, .9, .08, hallIn);
  },
};
export function show(theme, stage = 0, vol = 1) { // called every frame; theme = null when you are nowhere near one
  if (!ctx) return;
  if (!hall) { hall = ctx.createGain(); hall.gain.value = 0; hall.connect(master); hallIn = ctx.createGain(); hallIn.connect(hall); const d = ctx.createDelay(), f = ctx.createGain(); d.delayTime.value = .27; f.gain.value = .28; hallIn.connect(d).connect(f).connect(d); f.connect(hall); } // a big room echoes
  hall.gain.setTargetAtTime(theme ? vol : 0, ctx.currentTime, .25); hallStage = stage; if (!theme) return;
  if (theme !== hallNow || ctx.currentTime > hallAt + 1) { hallNow = theme; hallI = 0; hallAt = ctx.currentTime + .05; }
  while (hallAt < ctx.currentTime + .2) { SOUND[theme](hallI++, hallAt, hallStage); hallAt += .15; }
}
let motorO, motorG; // hum of the battery cart
export function motor(v) { if (!ctx) return; if (!motorO) { if (!v) return; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; motorO = ctx.createOscillator(); motorO.type = 'sawtooth'; motorG = ctx.createGain(); motorG.gain.value = 0; motorO.connect(f).connect(motorG).connect(master); motorO.start(); } motorO.frequency.setTargetAtTime(48 + v * 23, ctx.currentTime, .08); motorG.gain.setTargetAtTime(v ? .02 + Math.min(v, 9) * .006 : 0, ctx.currentTime, .1); }
export function setMusic(v) { if (ctx) music.gain.setTargetAtTime(v, ctx.currentTime, .4); }
export function toggleMute() { muted = !muted; if (ctx) master.gain.value = muted ? 0 : LOUD; if (muted) { talkingNow?.stop(); globalThis.speechSynthesis?.cancel(); } return muted; }

// Only the better voices can take a pitch change; the basic ones start to lisp, so they stay plain and a bit slow.
const VOICE = { golu: [1.1, 1.05], pintu: [1.03, 1.08], lala: [.96, 1], bablu: [.92, 1.02], guard: [.88, .95], clerk: [.95, 1], nimbu: [1, 1.02], uncle: [.9, .93], aunty: [1.06, 1], ladka: [1.05, 1.05], player: [1, 1] };
const GOOD = /natural|premium|enhanced|google|online/i, MEN = /rishi|aman|madhur|hemant|prabhat|ravi|\bmale\b/i;
// Women speak with a Hindi woman's voice. Men need a man's voice: a Hindi one, else an Indian English one reading the Roman text, else subtitles only.
export function pickVoice(voices, who) {
  const man = who !== 'aunty' && who !== 'didi', good = l => l.sort((a, b) => GOOD.test(b.name) - GOOD.test(a.name))[0], fit = re => good(voices.filter(v => re.test(v.lang) && MEN.test(v.name) === man));
  return fit(/^hi/i) || (man ? fit(/^en.IN/i) : undefined);
}
// A comic sound right after some lines.
const PUNCH = { pant: 'laugh', laugh: 'laugh', taana: 'laugh', escape: 'laugh', fall: 'boing', after_ok: 'boing', faint: 'fail', fair_lose: 'fail', mission_fail: 'fail', dare_fail: 'fail', lost_fight: 'fail', line_caught: 'drama', caught: 'drama', thief: 'drama', frisk: 'drama', cart_crash: 'scratch', ko: 'bell', miss: 'cricket', dead: 'cricket', win: 'dhol', fair_win: 'dhol', mission_win: 'dhol', dare_win: 'dhol', dance: 'dhol', intro: 'dhol', holi: 'dhol', chatter: 'rim', reply: 'rim', ticket: 'rim', selfie: 'rim', shop: 'rim', style: 'rim' };
const punchline = id => { const s = PUNCH[id.replace(/(_\d+)?(_f)?$/, '')]; if (s) sfx(s); };
const duck = on => { if (ctx && !muted) master.gain.setTargetAtTime(on ? .3 : LOUD, ctx.currentTime, .12); }; // quieter park while someone talks
const clips = {}; let talkingNow;
const clip = id => clips[id] ??= fetch(`./assets/voice/${id}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).catch(() => null);
export async function speak(line, done, side = 0, far = 0) { // side: -1 left to 1 right; far: metres away
  const b = ctx && !muted && await clip(line.id);
  if (!b || muted) return speakDevice(line, done);
  talkingNow = ctx.createBufferSource(); talkingNow.buffer = b; const v = ctx.createGain(), p = ctx.createStereoPanner(); v.gain.value = Math.max(.6, Math.min(1, 1.2 - far / 50)); p.pan.value = side * .7; talkingNow.connect(v).connect(p).connect(voice); duck(true);
  talkingNow.onended = () => { talkingNow = null; duck(false); punchline(line.id); done(); }; talkingNow.start();
}
function speakDevice(line, done) {
  const v = pickVoice(globalThis.speechSynthesis?.getVoices() || [], line.who);
  if (!v || muted) return setTimeout(done, 1200 + line.ro.length * 48); // subtitles only
  const u = new SpeechSynthesisUtterance(/^hi/i.test(v.lang) ? line.hi : line.ro);
  u.voice = v; u.lang = v.lang; [u.pitch, u.rate] = GOOD.test(v.name) && VOICE[line.who] || [1, .88]; duck(true);
  let over = false; const end = () => { if (!over) { over = true; clearTimeout(t); duck(false); done(); } };
  const t = setTimeout(end, 9000); // some browsers never fire onend
  u.onend = u.onerror = end;
  speechSynthesis.speak(u);
}
