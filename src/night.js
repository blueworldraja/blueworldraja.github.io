// After dark: street lamps, strings of bulbs on rides, trees and buildings, lit signs, and fireworks over the castle.
import * as THREE from 'three';
import { LAMPS, SIGNS, RINGS, nightWindows } from './world.js';

export const glowMap = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.18, '#ffffffc0'); g.addColorStop(.5, '#ffffff30'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const NEON = ['#ff3b5c', '#ffd23f', '#37b6ff', '#3dff9a', '#ff6af0', '#ff8a2a'];
// One cloud of round lights; the shader lets them twinkle and run, so nothing is worked out per bulb.
function bulbs(list, size) {
  const g = new THREE.BufferGeometry(), c = new THREE.Color();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.flatMap(b => b[0])), 3)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(list.flatMap(b => c.set(b[1]).toArray())), 3)); g.setAttribute('at', new THREE.BufferAttribute(new Float32Array(list.map((b, i) => b[2] ?? i * .37)), 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { on: { value: 0 }, t: { value: 0 }, map: { value: glowMap }, size: { value: size } },
    vertexShader: 'attribute vec3 tint; attribute float at; uniform float on, t, size; varying vec3 c; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); float k = at < 0. ? 1. : .55 + .45 * sin(t * 4. + at); c = tint * k * on * 1.5 * smoothstep(260., 60., -p.z); gl_Position = projectionMatrix * p; gl_PointSize = clamp(size * projectionMatrix[1][1] / -p.z, 5., 180.); }',
    fragmentShader: 'uniform sampler2D map; varying vec3 c; void main() { float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(c * a, a); }' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.visible = false; return p;
}
export function buildNight(scene, rides, few, sfx) {
  const list = [], ring = (x, y, z, r, n, up) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; list.push([up ? [x + Math.cos(a) * r, y + Math.sin(a) * r, z] : [x + Math.cos(a) * r, y, z + Math.sin(a) * r], NEON[i % 6]]); } }, line = (a, b, n, col) => { for (let i = 0; i <= n; i++) { const k = i / n; list.push([[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * 3.1416) * (a[3] || 0), a[2] + (b[2] - a[2]) * k], col || NEON[i % 6]]); } };
  for (const z of [34, 26, 47, 62]) line([-10, 4.1, z, .7], [10, 4.1, z], 26); // bunting
  for (const s of [-1, 1]) { line([s * 6 - 1.3, 8.7, 41.8], [s * 6 + 1.3, 8.7, 41.8], 8, '#ffd23f'); for (const e of [-1.4, 1.4]) line([s * 6 + e, .8, 41.8], [s * 6 + e, 8.5, 41.8], 18, '#37b6ff'); } line([-4.6, 7.5, 41], [4.6, 7.5, 41], 20, '#ffd23f');
  ring(0, .9, 14, 5.2, 40); ring(40, 7.6, 10, 11.7, 70);
  { const X = 20, Z = -87; for (const s of [-1, 1]) for (const [dx, dz, y, r] of [[11, 5, 9.4, 1.5], [11, -3.4, 8.4, 1.3], [8.4, 3, 13.5, 1.1], [4.4, 2.6, 18.1, .9]]) { ring(X + s * dx, y, Z + dz, r * 1.3, 12); line([X + s * dx, y + .3, Z + dz + r], [X + s * dx, y + r * 3.7, Z + dz], 7, '#ff6af0'); } for (const [w, y, d] of [[11.2, 5.8, 5.8], [8.7, 10.8, 3.8]]) line([X - w, y, Z + d], [X + w, y, Z + d], 40, '#ffd23f'); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) line([-65 + s * (8.8 - i * .87), 1 + i, -29 - i * .87], [-65 + s * (8.8 - (i + 1) * .87), 1 + i + 1, -29 - (i + 1) * .87], 3, '#ffd23f'); // pyramid edges
  for (let i = 0; i < 6; i++) line([51.1, 3.4, -11.3 - i * 8.6], [51.1, 3.4, -16.7 - i * 8.6], 9);
  for (const [x, z, r] of RINGS) ring(x, 1.18, z, r, Math.round(r * 4)); // ride fences
  for (const r of rides) if (!r.dark && r.id !== 'boat') { const d = r.door; line([d.x - 1.45, 3, d.z], [d.x + 1.45, 3, d.z], 8, '#3dff9a'); }
  const strings = bulbs(list, 330), lamps = bulbs(LAMPS.map(([x, z]) => [[x, 4.2, z], '#ffc66a', -1]), few ? 900 : 1500); // tint is multiplied by size on screen
  const own = rides.filter(r => !r.dark).flatMap(r => r.seats.flatMap((s, i) => r.id === 'wheel' ? [0, .25, .5, .75].map(k => ({ r, s, i: i * 4 + k * 4, k, n: r.seats[(i + 2) % r.seats.length] })) : [{ r, s, i }])), moving = bulbs(own.map(o => [[0, -50, 0], NEON[o.i % 6]]), 520), mp = moving.geometry.attributes.position; scene.add(strings, lamps, moving);
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowMap, color: '#ffb45a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -6 }), LAMPS.length), m = new THREE.Matrix4(); LAMPS.forEach(([x, z], i) => pool.setMatrixAt(i, m.makeTranslation(x, .09, z))); pool.visible = false; pool.frustumCulled = false; scene.add(pool);
  const near = Array.from({ length: few ? 1 : 3 }, () => { const l = new THREE.PointLight('#ffc27a', 0, 22, 1.4); scene.add(l); return l; }); // the lamps closest to you really light people up
  const flood = few ? null : new THREE.PointLight('#ff9ad8', 0, 46, 1.1); if (flood) { flood.position.set(20, 9, -70); scene.add(flood); } // the castle, washed in pink
  // ---------- fireworks ----------
  const N = few ? 260 : 520, fg = new THREE.BufferGeometry(), fp = new Float32Array(N * 3).fill(-99), fc = new Float32Array(N * 3), fl = new Float32Array(N), fv = new Float32Array(N * 3), tint = new Float32Array(N * 3); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
  const sky = new THREE.Points(fg, new THREE.PointsMaterial({ size: 1.5, map: glowMap, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sky.frustumCulled = false; sky.visible = false; scene.add(sky);
  let fi = 0, fireT = 3, shells = []; const c = new THREE.Color();
  const burst = (x, y, z) => { const a = new THREE.Color(NEON[Math.random() * 6 | 0]), b = new THREE.Color(NEON[Math.random() * 6 | 0]), n = few ? 60 : 110, v = 9 + Math.random() * 6, flat = Math.random() < .25; for (let i = 0; i < n; i++) { const k = fi++ % N, u = Math.random() * 2 - 1, t = Math.random() * 6.283, q = Math.sqrt(1 - u * u), s = v * (flat ? 1 : .85 + Math.random() * .3); fp.set([x, y, z], k * 3); fv.set([Math.cos(t) * (flat ? 1 : q) * s, flat ? Math.sin(t) * s : u * s, flat ? 0 : Math.sin(t) * q * s], k * 3); (i % 3 ? a : b).toArray(tint, k * 3); fl[k] = 1.9; } };
  let level = -1, partyT = 0;
  const step = (dt, time, w, camera, playing) => {
    const on = w.lamp; if (Math.abs(on - level) > .004) { level = on; for (const s of SIGNS) s.emissiveIntensity = s.userData.glow + on * .75; nightWindows(on); pool.material.opacity = on * .5; pool.visible = lamps.visible = strings.visible = moving.visible = on > .01; for (const p of [strings, lamps, moving]) p.material.uniforms.on.value = on; }
    if (on > .01) {
      for (const p of [strings, moving]) p.material.uniforms.t.value = time;
      own.forEach((o, i) => { if (o.r.G && !o.r.G.visible) return mp.setY(i, -50); const e = o.s.matrixWorld.elements; if (o.k) { const f = o.n.matrixWorld.elements; mp.setXYZ(i, e[12] + (f[12] - e[12]) * o.k, e[13] + 1.15 + (f[13] - e[13]) * o.k, e[14] + (f[14] - e[14]) * o.k); } else mp.setXYZ(i, e[12], e[13] + 1.15, e[14]); }); mp.needsUpdate = true;
      const L = [...LAMPS].sort((a, b) => (a[0] - camera.position.x) ** 2 + (a[1] - camera.position.z) ** 2 - (b[0] - camera.position.x) ** 2 - (b[1] - camera.position.z) ** 2); near.forEach((l, i) => { l.position.set(L[i][0], 3.9, L[i][1]); l.intensity = 34 * on; });
      if (flood) { flood.intensity = 95 * on; flood.color.setHSL(.8 + .12 * Math.sin(time * .3), .9, .62); }
    } else { if (flood) flood.intensity = 0; } if (on <= .01) near.forEach(l => { l.intensity = 0; });
    partyT -= dt; if ((on > .85 || partyT > 0) && playing && (fireT -= dt) < 0) { fireT = shells.length ? .7 + Math.random() * 1.6 : 1 + Math.random() * 3; if (Math.random() < .12) fireT = 9; shells.push({ x: 20 + Math.random() * 60 - 30, z: -120 + Math.random() * 24, y: 4, top: 34 + Math.random() * 20 }); }
    for (const s of shells) { s.y += (s.top + 6 - s.y) * dt * 1.5; const k = fi++ % N; fp.set([s.x, s.y, s.z], k * 3); fv.fill(0, k * 3, k * 3 + 3); tint.set([1, .8, .4], k * 3); fl[k] = .5; if (s.y >= s.top) { s.gone = true; burst(s.x, s.y, s.z); sfx('firework'); } } shells = shells.filter(s => !s.gone);
    let any = false; for (let k = 0; k < N; k++) { if (fl[k] <= 0) continue; any = true; fl[k] -= dt; const j = k * 3, d = Math.exp(-dt * 1.3); fv[j] *= d; fv[j + 1] = fv[j + 1] * d - 3.2 * dt; fv[j + 2] *= d; fp[j] += fv[j] * dt; fp[j + 1] += fv[j + 1] * dt; fp[j + 2] += fv[j + 2] * dt; const b = Math.max(0, Math.min(1, fl[k] / 1.2)) * (fl[k] < .8 ? .6 + Math.random() * .8 : 1) * 1.6; for (let q = 0; q < 3; q++) fc[j + q] = tint[j + q] * b; }
    sky.visible = any; if (any) fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true;
  };
  step.party = secs => { partyT = secs; fireT = 0; };
  return step;
}
