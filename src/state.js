// Game rules with no rendering, so they can be tested in node.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const newMeters = () => ({ fear: 0, dizzy: 0, breath: 1 });

// thrill and spin are 0..1 and come from the ride. Closing eyes: less fear, more dizziness.
export function stepMeters(m, { thrill = 0, spin = 0, scream = false, eyes = false, rest = false }, dt) {
  const screaming = scream && m.breath > 0;
  m.breath = clamp(m.breath + (screaming ? -dt / 3 : dt / 5));
  const t = eyes ? thrill * 0.5 : thrill, s = eyes ? spin * 1.5 : spin;
  m.fear = clamp(m.fear + (t * 13 - 5 - (screaming ? 14 : 0)) * dt, 0, 100);
  m.dizzy = clamp(m.dizzy + (s * 5 - (rest ? 12 : 1)) * dt, 0, 100);
  return screaming;
}

export const dizzyLevel = d => d >= 80 ? 'ulti' : d >= 45 ? 'stagger' : 'ok';

// Cutting the line: one place ahead, or caught and sent to the back.
export const cutLine = (index, last, rnd) => rnd < 0.3 ? { index: last, caught: true } : { index: Math.max(0, index - 1), caught: false };
// Phones have little graphics memory: halve big pictures before they are sent to the graphics chip.
export const PHONE = globalThis.matchMedia?.('(pointer: coarse)').matches || new URLSearchParams(globalThis.location?.search).has('touch');
export function shrink(t) {
  const i = t.image; if (!PHONE || !i || i.width < 1000) return t; const c = document.createElement('canvas'); c.width = i.width / 2; c.height = i.height / 2; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; return t;
}
