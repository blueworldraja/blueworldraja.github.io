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
