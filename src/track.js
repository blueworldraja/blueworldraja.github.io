import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const TOP = 24, G = 9.8, N = 900;
const LOOP = { x: -16, y: 2.5, z: -69, r: 6.5 };

const pts = [V(-20, 2, -44), V(-5, 2, -44), V(12, 2, -44), V(28, 2, -45), V(41, 2.5, -52), V(46, 3, -65), V(43, 4, -79), V(33, 6, -88), V(20, 11, -91), V(6, 18, -91), V(-6, 23, -91), V(-13, TOP, -91), V(-20, 20.5, -91), V(-27, 11, -91), V(-34, 4.5, -90), V(-44, 3, -85), V(-49, 3.5, -77), V(-44, 3, -70), V(-32, 2.5, -69)];
for (let i = 0; i <= 8; i++) {
  const a = i / 8 * Math.PI * 2;
  pts.push(V(LOOP.x + LOOP.r * Math.sin(a), LOOP.y + LOOP.r * (1 - Math.cos(a)), LOOP.z - i / 8 * 4));
}
pts.push(V(-2, 2.8, -73), V(9, 4.2, -73), V(20, 3.5, -72), V(29, 4, -67), V(29, 4.5, -60), V(20, 4.5, -57), V(4, 4, -57), V(-14, 3.5, -57), V(-28, 3, -56), V(-35, 2.5, -50.5), V(-30, 2.1, -45));

export const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
curve.arcLengthDivisions = 2000;
export const length = curve.getLength();

const P = [], T = [];
for (let i = 0; i < N; i++) { P.push(curve.getPointAt(i / N)); T.push(curve.getTangentAt(i / N)); }
export const crest = P.reduce((b, p, i) => p.y > P[b].y ? i : b, 0) / N;
const LIFT = 0.13;

export function speedAt(u) {
  u = ((u % 1) + 1) % 1;
  const y = P[Math.floor(u * N) % N].y;
  if (u < LIFT) return 6;
  if (u < crest + 0.004) return 7;
  const v = 0.8 * Math.sqrt(2 * G * Math.max(0, TOP - y) + 9);
  return u > 0.93 ? Math.max(5, v * (1 - (u - 0.93) / 0.07 * 0.8)) : v; // brakes
}

// The rider's "up" is felt gravity: it banks the turns and flips over in the loop by itself.
const raw = P.map((p, i) => {
  const a = T[(i + 6) % N].clone().sub(T[(i - 6 + N) % N]).multiplyScalar(N / (12 * length));
  const up = a.multiplyScalar(speedAt(i / N) ** 2).add(V(0, G, 0));
  return up.addScaledVector(T[i], -up.dot(T[i])).normalize();
});
export const frames = raw.map((_, i) => {
  const up = V(0, 0, 0);
  for (let k = -10; k <= 10; k++) up.add(raw[(i + k + N) % N]);
  up.addScaledVector(T[i], -up.dot(T[i])).normalize();
  return { p: P[i], t: T[i], up, side: V(0, 0, 0).crossVectors(up, T[i]) };
});

const m = new THREE.Matrix4(), q2 = new THREE.Quaternion();
const quats = frames.map(f => new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(f.side, f.up, f.t)));
export function place(obj, u) {
  const x = ((u % 1) + 1) % 1 * N, i = Math.floor(x) % N, j = (i + 1) % N, k = x - Math.floor(x);
  obj.position.lerpVectors(P[i], P[j], k);
  obj.quaternion.copy(quats[i]).slerp(q2.copy(quats[j]), k);
}
