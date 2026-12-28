// The sky goes round every 15 minutes: sun, clouds, rain, sun again, golden evening, night, dawn.
// It follows the real clock, so friends in one game see the same sky without sending anything.
import * as THREE from 'three';
const ROUND = 900, STEPS = [[0, 'sun'], [150, 'sun'], [195, 'cloud'], [235, 'cloud'], [255, 'rain'], [345, 'rain'], [370, 'cloud'], [410, 'sun'], [470, 'sun'], [510, 'gold'], [560, 'gold'], [610, 'night'], [830, 'night'], [870, 'gold'], [900, 'sun']];
const LOOK = {
  sun: { sun: 4.4, env: 1.75, sky: 2.1, near: 25, far: 520, rain: 0, light: '#fff0d8', fog: '#cfdde8', top: '#1257b4', cover: .43, glow: 1.5 },
  cloud: { sun: 1.7, env: 1.4, sky: 1.25, near: 20, far: 420, rain: 0, light: '#e6ebf2', fog: '#a9b6c2', top: '#6f8da8', cover: .62, glow: 1.1 },
  rain: { sun: .7, env: .95, sky: .75, near: 40, far: 260, rain: 1, light: '#cfd8e6', fog: '#7f8c99', top: '#56636f', cover: .72, glow: .6 },
  gold: { sun: 4.2, env: 1.3, sky: 1.6, near: 15, far: 430, rain: 0, light: '#ffb066', fog: '#f0c39a', top: '#2f62ad', cover: .5, glow: 1.5 },
  night: { sun: 1.15, env: .46, sky: .16, near: 60, far: 380, rain: 0, lamp: 1, light: '#8fb0ff', fog: '#0c1526', top: '#03060f', cover: .42, glow: .12 },
};
export function weatherAt(seconds) {
  const t = ((seconds % ROUND) + ROUND) % ROUND, i = STEPS.findIndex((s, k) => t < STEPS[k + 1][0]), [t0, a] = STEPS[i], [t1, b] = STEPS[i + 1], x = (t - t0) / (t1 - t0), k = x * x * (3 - 2 * x), out = { a, b, k };
  for (const n of ['sun', 'env', 'sky', 'near', 'far', 'rain', 'cover', 'glow']) out[n] = LOOK[a][n] + (LOOK[b][n] - LOOK[a][n]) * k;
  out.lamp = (LOOK[a].lamp || 0) * (1 - k) + (LOOK[b].lamp || 0) * k; return out;
}
export function buildWeather(scene, sun, few, sky) {
  const mixed = (to, n, w) => to.set(LOOK[w.a][n]).lerp(c.set(LOOK[w.b][n]), w.k);
  const H = 14, n = few ? 350 : 900, p = new Float32Array(n * 2 * 6), g = new THREE.BufferGeometry(), c = new THREE.Color();
  for (let i = 0; i < n * 2; i++) { const j = i % n, r = 1.5 + 17 * Math.sqrt((j * .618034) % 1), a = j * 2.399963, y = (j * .754877) % 1 * H + (i < n ? 0 : H), x = Math.cos(a) * r, z = Math.sin(a) * r; p.set([x, y, z, x + .04, y + .5, z], i * 6); } // two equal storeys, so sliding by one looks endless
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const drops = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dbe9f5', transparent: true, opacity: .5, depthWrite: false })); drops.frustumCulled = false; scene.add(drops);
  return (camera, indoors, force) => {
    const now = Date.now() / 1000, w = weatherAt(force ?? now);
    sun.color.set(LOOK[w.a].light).lerp(c.set(LOOK[w.b].light), w.k); scene.fog.color.set(LOOK[w.a].fog).lerp(c.set(LOOK[w.b].fog), w.k); scene.fog.near = w.near; scene.fog.far = w.far;
    mixed(sky.top.value, 'top', w); mixed(sky.low.value, 'fog', w); mixed(sky.sunny.value, 'light', w).multiplyScalar(w.glow); sky.cover.value = w.cover; sky.dark.value = w.lamp; sun.intensity = indoors ? 0 : w.sun; scene.environmentIntensity = indoors || w.env;
    drops.visible = w.rain > .02 && !indoors; drops.material.opacity = .5 * w.rain; drops.position.set(camera.position.x, camera.position.y - H * .7 - (now * 17) % H, camera.position.z);
    return w;
  };
}
