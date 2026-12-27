// Effects and music are synthesised here. Speech is recorded; a line without a recording uses the device's Hindi voice.
import { LINES } from './lines.js';
let ctx, master, wind, rain, crowd, noiseBuf, muted = false;
export function startAudio() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = .6; master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  wind = noise('bandpass', 500, .6); crowd = noise('bandpass', 420, 1.4); crowd.g.gain.value = .035;
  rain = noise('highpass', 1800, .3);
  tune();
  (async () => { for (const l of Object.values(LINES).flat()) if (!await clip(l.id)) return; })(); // none recorded yet: stop at the first miss
}
function noise(type, freq, q, stop) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
  s.connect(f).connect(g).connect(master); s.start(); if (stop) s.stop(stop);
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
export function sfx(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (name === 'coin') { tone('square', 1320, t, .1, .08); tone('square', 1760, t + .08, .25, .08); }
  if (name === 'tear') { const n = noise('highpass', 1800, .8, t + .5); n.g.gain.setValueAtTime(0, t); for (let i = 0; i < 14; i++) { n.g.gain.setValueAtTime(.25 + Math.random() * .3, t + i * .03); n.g.gain.setValueAtTime(.05, t + i * .03 + .015); } n.g.gain.setValueAtTime(0, t + .44); }
  if (name === 'thunder') { const n = noise('lowpass', 160, .4, t + 3.2); n.g.gain.setValueAtTime(.001, t); n.g.gain.exponentialRampToValueAtTime(.9, t + .15); n.g.gain.exponentialRampToValueAtTime(.001, t + 3); }
  if (name === 'clap') { const n = noise('bandpass', 1900, .7, t + .12); n.g.gain.setValueAtTime(.9, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .1); }
  if (name === 'splash') { const n = noise('bandpass', 1400, .5, t + .7); n.g.gain.setValueAtTime(.5, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .65); n.f.frequency.linearRampToValueAtTime(500, t + .6); }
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
function tune() { // small original mela tune, louder near the plaza
  music = ctx.createGain(); music.gain.value = .3; music.connect(master);
  const mel = [0, 4, 7, 4, 9, 7, 4, 2, 0, 2, 4, 7, 5, 4, 2, -1, 0, 4, 7, 12, 11, 9, 7, 5, 4, 5, 7, 4, 2, -1, 0, null], b = .27;
  let i = 0, at = ctx.currentTime + .1;
  setInterval(() => {
    if (ctx.currentTime > at + 1) at = ctx.currentTime + .1; // tab was in the background
    while (at < ctx.currentTime + .5) {
      const n = mel[i % 32]; if (n !== null) tone('triangle', 392 * 2 ** (n / 12), at, b * .9, .12, music);
      if (i % 2 === 0) tone('sine', i % 4 ? 147 : 98, at, .2, .22, music);
      at += b; i++;
    }
  }, 150);
}
export function setMusic(v) { if (ctx) music.gain.setTargetAtTime(v, ctx.currentTime, .4); }
export function toggleMute() { muted = !muted; if (ctx) master.gain.value = muted ? 0 : .6; if (muted) { talkingNow?.stop(); globalThis.speechSynthesis?.cancel(); } return muted; }

// Only the better voices can take a pitch change; the basic ones start to lisp, so they stay plain and a bit slow.
const VOICE = { golu: [1.1, 1.05], pintu: [1.03, 1.08], lala: [.96, 1], bablu: [.92, 1.02], guard: [.88, .95], clerk: [.95, 1], nimbu: [1, 1.02], uncle: [.9, .93], aunty: [1.06, 1], ladka: [1.05, 1.05], player: [1, 1] };
const GOOD = /natural|premium|enhanced|google|online/i, MEN = /rishi|aman|madhur|hemant|prabhat|ravi|\bmale\b/i;
// Women speak with a Hindi woman's voice. Men need a man's voice: a Hindi one, else an Indian English one reading the Roman text, else subtitles only.
export function pickVoice(voices, who) {
  const man = who !== 'aunty' && who !== 'didi', good = l => l.sort((a, b) => GOOD.test(b.name) - GOOD.test(a.name))[0], fit = re => good(voices.filter(v => re.test(v.lang) && MEN.test(v.name) === man));
  return fit(/^hi/i) || (man ? fit(/^en.IN/i) : undefined);
}
const duck = on => { if (ctx && !muted) master.gain.setTargetAtTime(on ? .2 : .6, ctx.currentTime, .12); }; // quieter park while someone talks
const clips = {}; let talkingNow;
const clip = id => clips[id] ??= fetch(`./assets/voice/${id}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).catch(() => null);
export async function speak(line, done) {
  const b = ctx && !muted && await clip(line.id);
  if (!b || muted) return speakDevice(line, done);
  talkingNow = ctx.createBufferSource(); talkingNow.buffer = b; talkingNow.connect(ctx.destination); duck(true);
  talkingNow.onended = () => { talkingNow = null; duck(false); done(); }; talkingNow.start();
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
