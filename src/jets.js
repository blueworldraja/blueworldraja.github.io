// After dark the fountain by the gate dances: rings of coloured water that change pattern every few seconds.
import * as THREE from 'three';
export function buildJets(scene, x, z, y, few) {
  const RINGS = few ? [[4.2, 14]] : [[2.9, 14], [4.4, 24]], n = RINGS.reduce((s, r) => s + r[1], 0), P = 18, N = n * P;
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85 }), N), M = new THREE.Matrix4(), C = new THREE.Color(); m.frustumCulled = false; m.visible = false; for (let i = 0; i < N; i++) { m.setMatrixAt(i, M); m.setColorAt(i, C); } scene.add(m);
  const SHOWS = [(a, t) => .5 + .5 * Math.sin(a * 2 + t * 2.4), (a, t) => .5 + .5 * Math.sin(t * 3), (a, t) => Math.max(0, Math.sin(a - t * 2.6)), (a, t) => Math.abs(Math.sin(a * 3)) * (.6 + .4 * Math.sin(t * 4))]; let level = 0;
  return { m, step(dt, t, on, cam) {
    level += ((on ? 1 : 0) - level) * Math.min(1, dt); m.visible = level > .02 && Math.hypot(cam.x - x, cam.z - z) < 75; if (!m.visible) return; const s = t / 7, a0 = SHOWS[(s | 0) % 4], k = Math.min(1, s % 1 * 4); let i = 0; // the next pattern is blended in at the start of its turn
    RINGS.forEach(([r, c], q) => { for (let j = 0; j < c; j++) { const a = j / c * 6.2832, prev = SHOWS[((s | 0) + 3) % 4], h = level * (.5 + (q ? 2 : 3.1) * (a0(a, t) * k + prev(a, t) * (1 - k))); C.setHSL((t * .05 + j / c * .5 + q * .3) % 1, 1, .5); for (let p = 0; p < P; p++) { const u = (p / P + t * .9 + j * .13) % 1, d = r - (q ? .9 : .5) * u; M.makeScale(1, 2.4, 1).setPosition(x + Math.cos(a) * d, y + 4 * h * u * (1 - u), z + Math.sin(a) * d); m.setMatrixAt(i, M); m.setColorAt(i++, C); } } });
    m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  } };
}
