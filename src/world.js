import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
import { box, circle, circles, rail as railBox, rim } from './collide.js';
import { shrink, PHONE } from './state.js';
import { weathered } from './look.js';
import { carModel } from './traffic.js';

// ---------- materials ----------
const paint = (draw, w = 512, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o });
const mats = { plain: std({}), metal: std({ roughness: .38, metalness: .15 }), glass: std({ roughness: .06, metalness: .85 }) };
mats.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
const size = { glow: 1, plain: 1, metal: 1, glass: 1 }; // metres covered by one texture tile
const loader = new THREE.TextureLoader();
for (const [k, file, s, gain, rough] of [['pave', 'brick_pavement_02', 2.6, 2.5, .9], ['path', 'pavement_02', 3, 1.7, .9], ['road', 'asphalt_02', 5, 1.2, .95], ['grass', 'leafy_grass', 4, 1.5, 1], ['wall', 'painted_plaster_wall', 3, 2.9, .85], ['stone', 'castle_brick_02_white', 3, 2.6, .9], ['rock', 'castle_brick_07', 5, 1.9, .95], ['roof', 'clay_roof_tiles_02', 2.4, 1.6, .8], ['wood', 'wood_planks', 2, 1.6, .7]]) {
  const t = n => { const x = loader.load(`./assets/tex/${file}_${n}.webp`, shrink); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; return x; };
  const map = t('diff'); map.colorSpace = THREE.SRGBColorSpace;
  mats[k] = std({ map, normalMap: t('nor'), roughness: rough }); mats[k].color.setScalar(gain); size[k] = s; weathered(mats[k], /pave|path|road|grass/.test(k) ? 'ground' : 'wall');
}
for (const k of ['plain', 'metal']) weathered(mats[k], 'part');
const leaves = (g, w, solid) => {
  if (solid) { g.fillStyle = '#23421b'; g.fillRect(0, 0, w, w); }
  for (let i = 0; i < (solid ? 900 : 260); i++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * w * .46, x = solid ? rnd() * w : w / 2 + Math.cos(a) * d, y = solid ? rnd() * w : w / 2 + Math.sin(a) * d;
    g.save(); g.translate(x, y); g.rotate(rnd() * 6.283); g.fillStyle = `hsl(${88 + rnd() * 26} ${38 + rnd() * 18}% ${20 + rnd() * 24}%)`; g.beginPath(); g.ellipse(0, 0, w * .034, w * .015, 0, 0, 7); g.fill(); g.restore();
  }
};
mats.leaf = std({ map: paint((g, w) => leaves(g, w)), alphaTest: .4, side: THREE.DoubleSide, roughness: .8 }); mats.leaf.color.setScalar(1.5);
// One palm leaf: a rib with thin leaflets, hanging in a curve.
mats.frond = std({ map: paint((g, w, h) => { g.lineCap = 'round'; for (let i = 0; i < 74; i++) { const x = 10 + i / 74 * (w - 40), k = Math.sin(Math.min(1, i / 74 + .12) * 3.05) * h * .46; for (const s of [-1, 1]) { g.strokeStyle = `hsl(${82 + rnd() * 22} ${42 + rnd() * 14}% ${24 + rnd() * 16}%)`; g.lineWidth = 5; g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + k * .4, h / 2 + s * k * .6, x + k * .75, h / 2 + s * k); g.stroke(); } } g.strokeStyle = '#8a9a4a'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w - 24, h / 2); g.stroke(); }, 512, 192), alphaTest: .35, side: THREE.DoubleSide, roughness: .7 }); mats.frond.color.setScalar(1.7);
mats.hedge = std({ map: paint((g, w) => leaves(g, w, 1)), roughness: .95 }); mats.hedge.color.setScalar(1.4); size.hedge = 1.4;
mats.flats = std({ map: paint((g, w) => { g.fillStyle = '#e6ded0'; g.fillRect(0, 0, w, w); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const X = x * w / 3 + 34, Y = y * w / 3 + 36; g.fillStyle = '#b9ae9c'; g.fillRect(X - 6, Y - 10, 116, 112); g.fillStyle = rnd() > .3 ? '#2c3a45' : '#50606a'; g.fillRect(X, Y, 104, 90); g.fillStyle = '#d7cdbb'; g.fillRect(X + 49, Y, 5, 90); g.fillStyle = '#8f8574'; g.fillRect(X - 10, Y + 94, 124, 9); } }) }); size.flats = 9;
// Windows that light up after dark: a black picture with some panes lit, used as the glow of the same walls.
const panes = (m, cols, rows, box) => { m.emissive = new THREE.Color('#fff'); m.emissiveIntensity = 0; m.emissiveMap = paint((g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (rnd() > .45) { g.fillStyle = ['#ffd890', '#ffc060', '#cfe4ff'][rnd() * 3 | 0]; g.fillRect(...box(x, y, w)); } }); };
panes(mats.flats, 3, 3, (x, y, w) => [x * w / 3 + 34, y * w / 3 + 36, 104, 90]);
export const nightWindows = on => { mats.flats.emissiveIntensity = on * .8; mats.hotel.emissiveIntensity = on * .8; };
mats.hotel = std({ map: paint((g, w) => { g.fillStyle = '#f6f7f8'; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) { g.fillStyle = '#2b7fa6'; g.fillRect(0, y * w / 4 + 34, w, 62); g.fillStyle = '#f6f7f8'; for (let x = 0; x < 8; x++) g.fillRect(x * w / 8, y * w / 4 + 34, 5, 62); g.fillStyle = '#7fc0d8'; g.fillRect(0, y * w / 4 + 34, w, 8); } }), roughness: .4 }); size.hotel = 13; panes(mats.hotel, 8, 4, (x, y, w) => [x * w / 8 + 5, y * w / 4 + 42, w / 8 - 5, 54]);

// Water: small moving waves worked out in the shader, deep in the middle, pale and foamy at the edge. uv = place on a disc of radius 1.
export const tide = { value: 0 };
export function waterMat(deep, shallow, opacity) {
  const m = new THREE.MeshStandardMaterial({ roughness: .09, transparent: opacity < 1, opacity }); m.defines = { USE_UV: '' };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tide, deep: { value: new THREE.Color(deep) }, pale: { value: new THREE.Color(shallow) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSea;').replace('#include <project_vertex>', '#include <project_vertex>\nvSea = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSea; uniform float tide; uniform vec3 deep, pale;
float hs(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 17.); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }
float sea(vec2 p) { return vn(p * .8 + vec2(tide * .45, tide * .2)) + .5 * vn(mat2(.8, .6, -.6, .8) * p * 1.9 - vec2(tide * .5, -tide * .35)) + .22 * vn(mat2(.6, -.8, .8, .6) * p * 4.6 + tide * .8); }`)
      .replace('#include <color_fragment>', `float rim = length(vUv), far = length(cameraPosition - vSea), wv = sea(vSea.xz);
float net = 1. - abs(vn(vSea.xz * 1.7 + tide * .3) - vn(vSea.xz * 1.7 + 9. - tide * .25)) * 5.;
diffuseColor.rgb = mix(deep, pale, clamp(smoothstep(.55, 1., rim) + (wv - .86) * .35, 0., 1.));
diffuseColor.rgb += pale * max(net, 0.) * max(net, 0.) * .35 / (1. + far * .05);
float foam = smoothstep(.955, 1., rim + (wv - .86) * .05); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .95, .95), foam * .7); diffuseColor.a = max(diffuseColor.a, foam * .8);`)
      .replace('#include <normal_fragment_maps>', `float amp = .3 / (1. + far * .03); vec2 dh = vec2(sea(vSea.xz + vec2(.07, 0)) - wv, sea(vSea.xz + vec2(0, .07)) - wv) / .07;
normal = normalize((viewMatrix * vec4(-dh.x * amp, 1., -dh.y * amp, 0.)).xyz);`);
  };
  return m;
}
const unit = new THREE.BoxGeometry(1, 1, 1);
// A box with its edges taken off. The flat sides keep flat normals, so the narrow edge catches the light like a real painted corner.
function soft(w, h, d) {
  const r = Math.min(.035, Math.min(w, h, d) * .28), S = [w / 2, h / 2, d / 2], P = [], N = [], at = (s, a) => S.map((v, i) => s[i] * (i === a ? v : v - r)), put = (list, out) => { // list: [signs, axis] corners of one flat piece
    const p = list.map(([s, a]) => at(s, a)), n = list.map(([s, a]) => [0, 1, 2].map(i => i === a ? s[i] : 0)), u = p[1].map((v, i) => v - p[0][i]), v = p[2].map((q, i) => q - p[0][i]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], flip = c[0] * out[0] + c[1] * out[1] + c[2] * out[2] < 0;
    for (const t of list.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) for (const k of flip ? [t[0], t[2], t[1]] : t) { P.push(...p[k]); N.push(...n[k]); } }, sg = (a, x, b, y, c, z) => { const s = [0, 0, 0]; s[a] = x; s[b] = y; s[c] = z; return s; };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const x of [-1, 1]) { put([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => [sg(a, x, b, y, c, z), a]), sg(a, x, b, 0, c, 0)); for (const y of [-1, 1]) put([[sg(a, x, b, y, c, -1), a], [sg(a, x, b, y, c, 1), a], [sg(a, x, b, y, c, 1), b], [sg(a, x, b, y, c, -1), b]], sg(a, x, b, y, c, 0)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) put([0, 1, 2].map(a => [[x, y, z], a]), [x, y, z]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return g;
}
// Things that never move again: one mesh per material, however many parts they had.
export function bake(...list) {
  const by = new Map(), all = new THREE.Group(); for (const o of list) { o.updateMatrixWorld(true); o.traverse(m => { if (m.isMesh) by.set(m.material, [...by.get(m.material) || [], m.geometry.clone().applyMatrix4(m.matrixWorld)]); }); }
  for (const [mat, l] of by) { const m = new THREE.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], mat); m.castShadow = m.receiveShadow = true; all.add(m); } return all;
}
// A boulder with flat broken faces, sitting on a wide base.
export function boulder(r, seed = 0) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3(), D = Array.from({ length: 11 }, (_, i) => new THREE.Vector3(Math.sin(i * 2.4 + seed), Math.cos(i * 1.7 + seed * 2) * .8 + .15, Math.cos(i * 2.4 + seed * 1.3)).normalize());
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let k = 1; for (const d of D) { const t = v.dot(d); if (t > .1) k = Math.min(k, .8 / t); } v.multiplyScalar(k * r); p.setXYZ(i, v.x * 1.12, v.y * .82, v.z); } g.deleteAttribute('normal'); return toCreasedNormals(g, .35);
}
// Collects coloured shapes and turns them into one mesh per material.
export class Batch {
  constructor(m = 'plain') { this.m = m; this.parts = {}; }
  use(m) { this.m = m; return this; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new THREE.Color(color), n = g.attributes.position.count, s = size[this.m];
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (s) { // texture laid on in metres, from whichever side each triangle faces
      const p = g.attributes.position.array, uv = new Float32Array(n * 2);
      for (let t = 0; t < n; t += 3) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.subarray(t * 3, t * 3 + 9), ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
        const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
        for (let k = t; k < t + 3; k++) { const X = p[k * 3], Y = p[k * 3 + 1], Z = p[k * 3 + 2]; uv[k * 2] = (nx > ny && nx > nz ? Z : X) / s; uv[k * 2 + 1] = (ny >= nx && ny > nz ? Z : Y) / s; }
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    (this.parts[this.m] ??= []).push(g); return this;
  }
  box(color, w, h, d, x, y, z, rx, ry, rz) { return this.add(!PHONE && (this.m === 'plain' || this.m === 'metal') && Math.min(w, h, d) >= .05 && Math.max(w, h, d) < 9 ? soft(w, h, d) : unit.clone().scale(w, h, d), color, x, y, z, rx, ry, rz); }
  // A side view [z, y] pulled out to a width, with rounded edges: car bodies, cabins, seats.
  slab(color, pts, width, x = 0, y = 0, z = 0, r = .06, curve = false) {
    const s = new THREE.Shape(), v = pts.map(p => new THREE.Vector2(p[0], p[1])); if (curve) { s.moveTo(v[0].x, v[0].y); s.splineThru([...v.slice(1), v[0]]); } else s.setFromPoints(v);
    const g = new THREE.ExtrudeGeometry(s, { depth: width - r * 2, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: PHONE ? 1 : 3, curveSegments: 5, steps: 1 }); g.translate(0, 0, r - width / 2).rotateY(-Math.PI / 2); return this.add(toCreasedNormals(g, .7), color, x, y, z);
  }
  // An open tub with a thick rolled rim: low at the front, high behind the back. w, l: half sizes.
  shell(color, trim, { w = .68, l = .95, z = .28, low = .28, high = .62, floor = -.3 } = {}) {
    const n = 32, rows = [[.02, floor - .08], [.72, floor - .08], [.9, floor], [1, floor + .16], [1.02, null, -.04], [1, null, .015], [.955, null, .035], [.91, null, .015], [.895, null, -.05], [.88, floor + .12], [.8, floor + .02], [.02, floor + .02]], make = (from, to, col) => {
      const p = [], ix = []; for (let i = from; i <= to; i++) for (let k = 0; k <= n; k++) { const a = k / n * 6.28319, c = Math.cos(a), s = Math.sin(a), q = .62, X = Math.sign(c) * Math.abs(c) ** q, Z = Math.sign(s) * Math.abs(s) ** q, [f, y0, dy] = rows[i], b = Math.max(0, Math.min(1, (-Z - .1) / .6)), top = low + (high - low) * b * b * (3 - 2 * b); p.push(X * w * f, y0 ?? top + dy, z + Z * l * f - (y0 === null ? b * .06 : 0)); }
      for (let i = 0; i < to - from; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return this.add(g, col); };
    make(0, 4, color); make(4, 8, trim); return make(8, 11, color);
  }
  // One smooth skin along a bent line of [x, y, z, half width, half height]: necks, tails, legs, whole animals.
  loft(color, pts, x = 0, y = 0, z = 0, seg = PHONE ? 10 : 18) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), n = (pts.length - 1) * (PHONE ? 3 : 6), P = [], ix = [], T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), o = new THREE.Vector3(), cub = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i <= n; i++) { const f = i / n * (pts.length - 1), k = Math.min(pts.length - 2, f | 0), q = j => pts[Math.max(0, Math.min(pts.length - 1, j))], w = cub(q(k - 1)[3], q(k)[3], q(k + 1)[3], q(k + 2)[3], f - k), h = cub(...[-1, 0, 1, 2].map(j => q(k + j)[4] ?? q(k + j)[3]), f - k); c.getPoint(i / n, o); c.getTangent(i / n, T); S.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); U.crossVectors(T, S); for (let a = 0; a <= seg; a++) { const A = a / seg * 6.28319, C = Math.cos(A) * Math.max(.002, w), B = Math.sin(A) * Math.max(.002, h); P.push(o.x + S.x * C + U.x * B, o.y + S.y * C + U.y * B, o.z + S.z * C + U.z * B); } }
    for (let i = 0; i < n; i++) for (let a = 0; a < seg; a++) { const k = i * (seg + 1) + a, m = k + seg + 1; ix.push(k, k + 1, m, m, k + 1, m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return this.add(g, color, x, y, z);
  }
  cyl(color, a, b, h, x, y, z, seg = 14, rx, ry, rz) { return this.add(new THREE.CylinderGeometry(a, b, h, seg), color, x, y, z, rx, ry, rz); }
  beam(color, a, b, r) { // round bar from a to b
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return this.add(g, color, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  }
  mesh(cast = true) {
    const all = new THREE.Group();
    for (const [k, list] of Object.entries(this.parts)) { const m = new THREE.Mesh(mergeGeometries(list), mats[k]); list.forEach(p => p.dispose()); m.castShadow = cast; m.receiveShadow = true; all.add(m); }
    return all.children.length === 1 ? all.children[0] : all;
  }
}

const board = (t, w, h, x, y, z, ry, glow = .2, alpha) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: glow, transparent: !!alpha, alphaTest: alpha ? .3 : 0 }));
  m.material.userData.glow = glow; SIGNS.push(m.material); m.position.set(x, y, z); m.rotation.y = ry; return m;
};
// What you see through a shop's counter window: shelves with goods, a lamp, a menu.
export const inside = (w, h, x, y, z, ry, col = '#e8a33a', k = 0) => board(paint((g, W, H) => {
  const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#f6d9a0'); l.addColorStop(1, '#6b4526'); g.fillStyle = l; g.fillRect(0, 0, W, H); const G = ['#c4302b', '#e8a33a', '#3f9b56', '#2c7fc6', '#f4ecd8', '#8a4aa8', '#d86a2a'];
  for (let r = 0; r < 3; r++) { const Y = H * (.3 + r * .27); g.fillStyle = '#4a2d18'; g.fillRect(0, Y, W * .72, H * .03); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, Y + H * .03, W * .72, H * .05); for (let i = 0; i < 15; i++) { const X = W * (.015 + i * .047), bh = H * (.1 + (i * 7 + r * 3 + k) % 4 * .025), bw = W * .034; g.fillStyle = G[(i * 3 + r + k) % 7]; g.fillRect(X, Y - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(X + bw * .15, Y - bh, bw * .16, bh); g.fillStyle = '#f7f2e4'; g.fillRect(X, Y - bh * .6, bw, bh * .28); } }
  g.fillStyle = '#1f2b22'; g.fillRect(W * .76, H * .12, W * .2, H * .6); g.strokeStyle = '#c9a26a'; g.lineWidth = 6; g.strokeRect(W * .76, H * .12, W * .2, H * .6); g.fillStyle = col; g.fillRect(W * .79, H * .18, W * .14, H * .06); g.fillStyle = '#e8efe4'; for (let i = 0; i < 6; i++) { g.fillRect(W * .785, H * (.3 + i * .065), W * (.07 + i * 3 % 4 * .012), H * .018); g.fillRect(W * .92, H * (.3 + i * .065), W * .025, H * .018); }
  const b = g.createRadialGradient(W * .4, 0, 0, W * .4, 0, H); b.addColorStop(0, 'rgba(255,236,180,.75)'); b.addColorStop(1, 'rgba(255,236,180,0)'); g.fillStyle = b; g.fillRect(0, 0, W, H);
}, 768, 768 * h / w | 0), w, h, x, y, z, ry, .4);
const FONT = '"Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';
export function sign(lines, w, h, bg, fg, x, y, z, ry = 0) {
  const k = Math.min(160, 1024 / w);
  return board(paint((g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = H * .035; g.strokeRect(g.lineWidth * 1.5, g.lineWidth * 1.5, W - 3 * g.lineWidth, H - 3 * g.lineWidth);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((t, i) => { let s = H / lines.length * .6; g.font = `800 ${s}px ${FONT}`; s *= Math.min(1, W * .86 / g.measureText(t).width); g.font = `800 ${s}px ${FONT}`; g.fillText(t, W / 2, H * (i + .54) / lines.length); });
  }, w * k, h * k), w, h, x, y, z, ry);
}

// Our own logo: a Kanpuri frog in aviators and a red gamcha. Not the real park's mascot.
export function drawLogo(g, W, H) {
  const u = W / 100, cx = W / 2, cy = H * .36, ball = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx + x * u, cy + y * u, rx * u, ry * u, 0, 0, 7); g.fill(); };
  g.clearRect(0, 0, W, H);
  ball(0, 1, 21, 19, '#0b3d91'); ball(0, 1, 19.4, 17.4, '#39b6ef');
  ball(-8, -11, 6, 6, '#3f9b35'); ball(8, -11, 6, 6, '#3f9b35'); ball(0, 0, 16, 11.5, '#4db33f'); ball(0, 4.5, 13.5, 6.5, '#c9ec9b');
  g.strokeStyle = '#1d4d18'; g.lineWidth = u; g.beginPath(); g.ellipse(cx, cy + 1.6 * u, 11 * u, 6 * u, 0, .25, Math.PI - .25); g.stroke();
  for (const s of [-1, 1]) { g.fillStyle = '#14181f'; g.beginPath(); g.roundRect(cx + (s > 0 ? 1.3 : -13.3) * u, cy - 13 * u, 12 * u, 8.6 * u, [2 * u, 2 * u, 5 * u, 5 * u]); g.fill(); ball(s * 7.3 - 2.6, -10.8, 2, 1, '#6f8296'); }
  g.fillStyle = '#14181f'; g.fillRect(cx - 2 * u, cy - 12 * u, 4 * u, 1.3 * u);
  g.fillStyle = '#d3222f'; g.beginPath(); g.moveTo(cx - 14 * u, cy + 8 * u); g.quadraticCurveTo(cx, cy + 16 * u, cx + 14 * u, cy + 8 * u); g.lineTo(cx + 11 * u, cy + 14 * u); g.quadraticCurveTo(cx, cy + 20 * u, cx - 11 * u, cy + 14 * u); g.fill();
  g.font = `900 ${15.5 * u}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const y = cy + 23 * u; g.strokeStyle = '#0b3d91'; g.lineWidth = 5.4 * u; g.strokeText('BLUE WORLD', cx, y, 92 * u); g.strokeStyle = '#39b6ef'; g.lineWidth = 2.4 * u; g.strokeText('BLUE WORLD', cx, y, 92 * u); g.fillStyle = '#fff'; g.fillText('BLUE WORLD', cx, y, 92 * u);
}

// A green ENTRY board and a mat with arrows, the same at every ride. posts = false when something already stands there.
let entry = null;
export function wayIn(scene, x, z, posts = true, deep = 2.4) {
  entry ??= { s: sign(['ENTRY'], 1.7, .46, '#1a8a3c', '#fff', 0, 0, 0), m: new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, map: paint((g, w) => { g.fillStyle = '#1a8a3c'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 34; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(130, 210 + i * 130); g.lineTo(256, 90 + i * 130); g.lineTo(382, 210 + i * 130); g.stroke(); } }, 512) })) };
  const s = entry.s.clone(), k = entry.s.clone(), m = entry.m.clone(); s.position.set(x, 2.68, z + .06); k.position.set(x, 2.68, z - .06); k.rotation.y = Math.PI; m.position.set(x, .06, z + (posts ? .9 : 1.5)); m.scale.z = deep / 2.4; scene.add(s, k, m);
  if (posts) { const b = new Batch('metal'); for (const e of [-1, 1]) { circle(x + e * 1.45, z, .1, 2.8); b.cyl('#1a8a3c', .07, .07, 2.95, x + e * 1.45, 1.47, z, 10).add(new THREE.SphereGeometry(.12, 10, 8), '#f2c230', x + e * 1.45, 3, z); } scene.add(b.beam('#1a8a3c', [x - 1.45, 2.93, z], [x + 1.45, 2.93, z], .05).mesh()); }
}
// Round fence with a way in, and the round floor inside it.
export function ringFence(scene, x, z, r, floor, middle, h = 6) {
  RINGS.push([x, z, r]); rim(x, z, r, 1.45); if (middle) circle(x, z, middle, h); if (floor) DECKS.push({ x, z, r, h: floor });
  const b = new Batch('metal'), a = Math.asin(1.45 / r), len = Math.PI * 2 - a * 2; for (const y of [.55, 1.05]) b.add(new THREE.TorusGeometry(r, .04, 6, 60, len).rotateZ(Math.PI / 2 + a).rotateX(Math.PI / 2), '#f2c230', x, y, z);
  const n = Math.round(len * r / 1.3); for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + a + len * i / n; b.cyl(i % 2 ? '#e8503a' : '#f7f1e0', .05, .05, 1.1, x + Math.cos(t) * r, .55, z + Math.sin(t) * r, 8); } scene.add(b.mesh()); wayIn(scene, x, z + r + .9); // clear of swinging feet
}
// Stairs you can climb, from the ground at z1 up to height h at z0 (or from x1 to x0 when across).
export function stairs(b, x0, z0, x1, z1, h, c = '#c98a5a', across = false) {
  DECKS.push({ x0, z0, x1, z1, h: 0, to: h, across }); const n = Math.max(3, Math.round(h / .24)), L = across ? x1 - x0 : z1 - z0, w = across ? z1 - z0 : x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = L / n;
  for (let i = 0; i < n; i++) { const y = h * (i + .5) / n, t = (i + .5) * d; if (across) b.box(c, d * 1.1, .1, w, x1 - t, y, cz); else b.box(c, w, .1, d * 1.1, cx, y, z1 - t); }
  for (const s of [0, 1]) { if (across) { const z = s ? z1 : z0; railBox(x0, z - .06, x1, z + .06); b.beam('#f2c230', [x1, 1, z], [x0, h + 1, z], .045).beam('#dfe5ea', [x1, 0, z], [x0, h - .05, z], .09); for (let i = 0; i <= L; i += 1.4) b.beam('#dfe5ea', [x1 - i, h * i / L, z], [x1 - i, h * i / L + 1, z], .03); } else { const x = s ? x1 : x0; railBox(x - .06, z0, x + .06, z1); b.beam('#f2c230', [x, 1, z1], [x, h + 1, z0], .045).beam('#dfe5ea', [x, 0, z1], [x, h - .05, z0], .09); for (let i = 0; i <= L; i += 1.8) b.beam('#dfe5ea', [x, h * i / L, z1 - i], [x, h * i / L + 1, z1 - i], .03); } }
  if (!across) for (let i = 6; i < L; i += 7) for (const x of [x0, x1]) b.cyl('#dfe5ea', .09, .11, h * i / L, x, h * i / L / 2, z1 - i, 8);
}
// Handrail along the edge of a deck. Jump over it if you dare.
export function edge(b, x0, z0, x1, z1, y) { railBox(Math.min(x0, x1) - .06, Math.min(z0, z1) - .06, Math.max(x0, x1) + .06, Math.max(z0, z1) + .06); for (const k of [.55, 1.05]) b.beam('#f2c230', [x0, y + k, z0], [x1, y + k, z1], .04); const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.3)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; b.beam('#dfe5ea', [x, y, z], [x, y + 1.05, z], .035); } }

export const BINS = [[-9, 30], [9, 4], [-16, -19], [-16, -46], [-23, -101.5], [-8, -101.5], [34, -14], [44, -60], [-27, 31.6], [-64, 17], [-92, -4], [72, -100], [112, -112]];
export const BENCHES = [[-9, 20, Math.PI / 2], [9, 20, -Math.PI / 2], [-9, 9, Math.PI / 2], [-15.6, -23, Math.PI / 2], [-15.6, -50, Math.PI / 2], [42, -38, Math.PI / 2], [-28, -102.6, 0], [-66, 32, Math.PI], [-84, -6, 0], [90, -101.5, 0], [120, -112, 0], [60, -168, -Math.PI / 2], [-22, -176, 0], [-84, -119, 0], [131, -63.6, Math.PI], [60, -206, -Math.PI / 2], [-72, -24, 0]];
// The park is lit by its sky, so nothing is drawn before the sky is here.
const sky = await new THREE.TextureLoader().loadAsync('./assets/tex/sky.webp').then(shrink).catch(() => null);
// Pools are real hollows: rz = depth of the oval, d = how deep the middle is.
export const POOLS = [{ id: 'raindance', x: 80, z: -84, r: 8, rz: 8, d: .2 }, { id: 'rainy', x: 101, z: -64, r: 7, rz: 7, d: .5 }, { id: 'splash', x: 101, z: -86, r: 8, rz: 8, d: 1 }, { id: 'waterfall', x: 138, z: -196, r: 8, rz: 8, d: 1.3 }, { id: 'wavepool', x: 131, z: -80, r: 17, rz: 14, d: 1.4 }];
// Floors above the ground: {x0,z0,x1,z1,h} flat, with to = the height at the far end (z0, or x0 when across) for stairs, or {x,z,r,h} round.
export const DECKS = [];
export function floorAt(x, z, y = 0) { // y = how high you are now: you do not pop up through a floor above your head
  let top = null;
  for (const d of DECKS) { if (d.r ? Math.hypot(x - d.x, z - d.z) > d.r : x < d.x0 || x > d.x1 || z < d.z0 || z > d.z1) continue; const h = d.to === undefined ? d.h : d.h + (d.to - d.h) * (d.across ? (d.x1 - x) / (d.x1 - d.x0) : (d.z1 - z) / (d.z1 - d.z0)); if (h <= y + .75 && (top === null || h > top)) top = h; }
  if (top !== null) return top;
  for (const p of POOLS) { const k = Math.hypot((x - p.x) / p.r, (z - p.z) / p.rz); if (k < 1) return -p.d * Math.min(1, (1 - k) / .45); } return 0; }
export const LAKES = [[8, -39, 17, 19], [20, -84, 25, 16], [0, 14, 4.8, 4.8]];
export const STALL = { x: 14.5, z: 1 };
export const BOUNDS = { x0: -142, x1: 154, z0: -242, z1: 74 };

export const LAWNS = [], RINGS = [], PATHS = [], LAMPS = [], SIGNS = [];
const card = new THREE.PlaneGeometry(1, 1), P = new THREE.Vector3();
// A flower: five petals in a cup round a yellow middle.
const petals = (() => { const v = []; for (let i = 0; i < 5; i++) { const a = i * 1.2566, at = (t, r, y) => [Math.cos(a + t) * r, y, Math.sin(a + t) * r], o = [0, 0, 0], l = at(-.45, .062, .03), t = at(0, .115, .035), r = at(.45, .062, .03); v.push(...o, ...t, ...l, ...o, ...r, ...t); if (!PHONE) v.push(...o, ...l, ...t, ...o, ...t, ...r); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); return g; })(), heart = PHONE ? new THREE.TetrahedronGeometry(.04) : new THREE.OctahedronGeometry(.032);
export const bloom = (b, color, x, y, z) => b.use('plain').add(petals, color, x, y, z, rnd() * .7 - .35, rnd() * 6, rnd() * .7 - .35).add(heart, '#e8b020', x, y + .02, z);
export const addTree = (b, x, z, s = 1, y0 = 0) => {
  if (!y0) circle(x, z, .32 * s, 2.4 * s);
  b.use('wood').cyl('#e6cdac', .13 * s, .24 * s, 2.8 * s, x, y0 + 1.4 * s, z, 9);
  for (const k of [0, 1, 2]) b.beam('#e6cdac', [x, y0 + 2.2 * s, z], [x + Math.cos(k * 2.1) * s, y0 + 3.6 * s, z + Math.sin(k * 2.1) * s], .07 * s);
  b.use('leaf');
  for (let i = 0; i < 34; i++) { // leaf cards around a crown, lit as one round mass
    const a = rnd() * 6.283, e = Math.acos(1 - rnd() * 1.75), r = (.75 + rnd() * .35) * s;
    P.set(Math.sin(e) * Math.cos(a) * 1.75 * r, Math.cos(e) * 1.35 * r, Math.sin(e) * Math.sin(a) * 1.75 * r);
    const g = card.clone().scale(2.1 * s, 2.1 * s, 1).rotateX(rnd() * 3).rotateY(rnd() * 6), q = P.clone().normalize(); q.y += .35; q.normalize();
    for (let k = 0; k < 4; k++) g.attributes.normal.setXYZ(k, q.x, q.y, q.z);
    b.add(g, ['#ffffff', '#e6f2c8', '#cfe3b4'][i % 3], x + P.x, y0 + 4 * s + P.y, z + P.z);
  }
};
const frond = new THREE.PlaneGeometry(2.9, 1, 6, 2).rotateX(-Math.PI / 2).translate(1.45, 0, 0); { const p = frond.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -Math.abs(p.getZ(i)) * .35); }
export const addPalm = (b, x, z) => {
  b.use('wood').cyl('#a08a70', .13, .22, 6, x, 3, z, 9); circle(x, z, .3, 6); b.use('frond');
  for (let i = 0; i < 15; i++) { const g = frond.clone(), p = g.attributes.position, lift = i % 3 * .45; for (let k = 0; k < p.count; k++) { const d = p.getX(k); p.setY(k, p.getY(k) + d * lift - d * d * (.2 + (i % 3) * .035)); } g.computeVertexNormals(); b.add(g, ['#fff', '#eaf6c8', '#dfe8a8'][i % 3], x, 6, z, 0, i * 2.4 + x); }
  b.use('wood'); for (let i = 0; i < 4; i++) b.add(new THREE.SphereGeometry(.13, 8, 6), '#7a5a34', x + Math.cos(i * 1.6) * .2, 5.85, z + Math.sin(i * 1.6) * .2);
};
// What stands on each food-street counter: c = Batch, X/Y = counter, z = middle of the shop. Counter runs along z, customers at -x.
const orb = (r, a = 1, b = 1, c = 1) => new THREE.SphereGeometry(r, 14, 10).scale(a, b, c), GOODS = [
  (b, X, Y, z) => { b.use('metal').cyl('#3a3a40', .42, .26, .16, X, Y + .08, z - 1.5, 26); b.use('plain'); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = i < 9 ? .26 : i < 14 ? .15 : .03; b.add(new THREE.ConeGeometry(.095, .13, 3), i % 3 ? '#d08a3a' : '#bd7429', X + Math.cos(a) * r, Y + .2 + (i < 9 ? 0 : i < 14 ? .1 : .19), z - 1.5 + Math.sin(a) * r, i % 2 * .5, i); }
    b.use('metal').add(orb(.2, 1, .85, 1), '#c9d1da', X, Y + .18, z - .3).cyl('#c9d1da', .09, .13, .1, X, Y + .36, z - .3, 18).beam('#c9d1da', [X - .1, Y + .15, z - .3], [X - .36, Y + .32, z - .3], .03).add(new THREE.TorusGeometry(.15, .016, 8, 20, 3.14), '#22262c', X, Y + .36, z - .3, 0, Math.PI / 2); b.use('plain'); for (let i = 0; i < 10; i++) b.cyl('#a5562a', .055, .04, .1, X - .12 + (i % 2) * .22, Y + .05, z + .4 + (i >> 1) * .17, 12).cyl('#c98a5a', .046, .046, .01, X - .12 + (i % 2) * .22, Y + .092, z + .4 + (i >> 1) * .17, 12); for (let i = 0; i < 3; i++) b.use('glass').cyl('#dfe9ee', .11, .11, .3, X, Y + .15, z + 1.5 + i * .3, 16).use('plain').cyl(['#c98a3a', '#e8c070', '#7a4a2a'][i], .095, .095, .22, X, Y + .12, z + 1.5 + i * .3, 14); },
  (b, X, Y, z) => { b.use('plain'); for (let i = 0; i < 8; i++) { const Z = z - 2.1 + i * .36, q = Y + .02; b.cyl('#f4f1e6', .16, .13, .02, X, q, Z, 18).cyl('#c98a3a', .115, .11, .05, X, q + .035, Z, 18).cyl('#4a2a18', .12, .12, .035, X, q + .08, Z, 18).cyl('#6fb84a', .135, .125, .015, X, q + .105, Z, 12).box('#ffc62a', .2, .012, .2, X, q + .118, Z, 0, i).add(orb(.118, 1, .72, 1), '#d89a4a', X, q + .125, Z); for (let k = 0; k < 7; k++) b.add(orb(.008), '#fff3d0', X + Math.cos(k * 2.4) * .06, q + .2, Z + Math.sin(k * 2.4) * .06); } for (let i = 0; i < 4; i++) { const Z = z + 1.1 + i * .34; b.box('#d8232f', .14, .16, .18, X, Y + .08, Z); for (let k = 0; k < 9; k++) b.box('#ffd45a', .018, .16, .018, X - .045 + k % 3 * .045, Y + .2 + k % 2 * .02, Z - .055 + (k / 3 | 0) * .055, (k % 3 - 1) * .15); } b.cyl('#c4161c', .045, .05, .2, X - .2, Y + .1, z + .85, 14).cyl('#ffd23f', .045, .05, .2, X + .05, Y + .1, z + .85, 14); },
  (b, X, Y, z) => { for (let i = 0; i < 4; i++) { const Z = z - 2 + i * .68; b.use('metal').cyl('#c9d1da', .27, .22, .26, X, Y + .13, Z, 24).add(new THREE.TorusGeometry(.27, .014, 8, 26).rotateX(Math.PI / 2), '#eef2f5', X, Y + .26, Z).use('plain').cyl(['#c4641a', '#8a5a2a', '#d8a83a', '#3f7a30'][i], .25, .25, .02, X, Y + .235, Z, 22); for (let k = 0; k < 8; k++) b.add(orb(.035, 1, .7, 1), ['#f4efe0', '#5a2f1a', '#e8d070', '#f4efe0'][i], X + Math.cos(k * 2.4) * .15, Y + .25, Z + Math.sin(k * 2.4) * .15); } b.use('metal').cyl('#c9d1da', .24, .24, .02, X, Y + .01, z + 1, 24).use('plain'); for (let k = 0; k < 9; k++) b.cyl(k % 2 ? '#e8c890' : '#dcb676', .19, .19, .016, X + Math.sin(k) * .02, Y + .03 + k * .018, z + 1, 20); for (const Z of [1.6, 2.15]) { b.use('metal').cyl('#d9dfe6', .25, .23, .025, X, Y + .012, z + Z, 26).use('plain'); for (let k = 0; k < 4; k++) b.cyl(['#c4641a', '#f4f1e6', '#3f7a30', '#d8a83a'][k], .06, .05, .04, X + Math.cos(k * 1.57 + .8) * .13, Y + .04, z + Z + Math.sin(k * 1.57 + .8) * .13, 14); } },
  (b, X, Y, z) => { b.use('plain'); const heap = (Z, c, r, n = 3) => { for (let l = 0; l < n; l++) for (let i = 0; i < n - l; i++) for (let k = 0; k < n - l; k++) b.add(orb(r), c, X + (i - (n - l - 1) / 2) * r * 1.9, Y + r + l * r * 1.5, z + Z + (k - (n - l - 1) / 2) * r * 1.9); }; heap(-2, '#ff8a1a', .085); heap(-1.35, '#d8202c', .08); heap(-.75, '#ffd23f', .085); for (let i = 0; i < 2; i++) { b.add(orb(.2, 1, .95, 1.15), '#2f7a34', X, Y + .19, z - .1 + i * .48); for (let k = 0; k < 6; k++) b.add(new THREE.TorusGeometry(.197, .011, 5, 22, 3.14).scale(1.02, .97, 1.15).rotateX(0).rotateY(k * .52), '#1a4a20', X, Y + .19, z - .1 + i * .48); } for (let i = 0; i < 3; i++) { const Z = z + .95 + i * .3; b.add(orb(.09, 1, 1.5, 1), '#d89a2a', X, Y + .13, Z); for (let k = 0; k < 7; k++) b.add(new THREE.ConeGeometry(.022, .2, 5), '#3f8a30', X + Math.cos(k * .9) * .03, Y + .33, Z + Math.sin(k * .9) * .03, Math.sin(k * .9) * .4, 0, -Math.cos(k * .9) * .4); } for (let i = 0; i < 5; i++) b.use('glass').cyl('#eef6fa', .055, .042, .19, X - .1, Y + .095, z + 1.75 + i * .15, 14).use('plain').cyl(['#ff8a1a', '#e23a58', '#ffd23f', '#6fb84a', '#d8202c'][i], .049, .038, .15, X - .1, Y + .08, z + 1.75 + i * .15, 12).cyl('#fff', .006, .006, .24, X - .09, Y + .17, z + 1.76 + i * .15, 6, .1); },
  (b, X, Y, z) => { const C = ['#e2374f', '#2f8fe0', '#39b36a', '#f2c230', '#22262c', '#f4f4f4']; for (let i = 0; i < 6; i++) { const Z = z - 2.1 + i * .36; b.use('plain').cyl('#e9dccb', .05, .09, .14, X, Y + .07, Z, 12).add(orb(.1, 1, 1.2, .9), '#e9dccb', X, Y + .24, Z).use('metal').add(new THREE.SphereGeometry(.112, 16, 8, 0, 6.3, 0, 1.5), C[i], X, Y + .27, Z).cyl(C[i], .085, .085, .012, X - .12, Y + .28, Z, 16); } for (let i = 0; i < 9; i++) { const Z = z + .35 + (i % 5) * .4, y = Y + .08 + (i / 5 | 0) * .17; b.use('metal'); for (const s of [-1, 1]) b.add(orb(.045, .25, .8, 1), ['#111418', '#5a2a1a', '#1a3a6a', '#7a1a3a'][i % 4], X - .12, y, Z + s * .055).beam('#c9a23a', [X - .12, y + .02, Z + s * .1], [X + .02, y + .02, Z + s * .1], .005); b.beam('#c9a23a', [X - .125, y + .01, Z - .015], [X - .125, y + .01, Z + .015], .006); } b.use('wood').box('#8a5a34', .1, .02, 2, X + .02, Y + .16, z + 1.1); },
  (b, X, Y, z) => { b.use('metal'); for (const a of [0, 2.1, 4.2]) b.beam('#22262c', [X, Y + .42, z - 1.4], [X + Math.cos(a) * .22, Y, z - 1.4 + Math.sin(a) * .22], .014); b.box('#1b1d20', .16, .19, .27, X, Y + .53, z - 1.4).box('#1b1d20', .1, .06, .1, X, Y + .65, z - 1.4).cyl('#2b2f35', .075, .085, .17, X - .15, Y + .52, z - 1.4, 22, 0, 0, Math.PI / 2).cyl('#6a8ab8', .058, .058, .01, X - .24, Y + .52, z - 1.4, 20, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { const Z = z - .6 + i * .48; b.use('wood').box(['#8a5a34', '#c9973a', '#3a2418'][i % 3], .03, .4, .34, X + .05, Y + .2, Z, 0, 0, -.2).use('plain').box(['#8fc4e0', '#f2c6b8', '#bfe0a8'][i % 3], .012, .32, .26, X + .035, Y + .2, Z, 0, 0, -.2).add(orb(.055, .2, 1.1, .9), '#a86f4a', X + .02, Y + .25, Z).add(orb(.1, .15, .7, 1), ['#d8232f', '#1c5fc0', '#7a2fa0'][i % 3], X + .035, Y + .11, Z); } b.beam('#22262c', [X - .3, 2.75, z - 2.4], [X - .3, 2.75, z + 2.4], .006); for (let i = 0; i < 12; i++) b.box('#fff', .008, .2, .16, X - .3, 2.63, z - 2.2 + i * .4).box(['#8fc4e0', '#f2c230', '#f07ab8', '#6fb84a'][i % 4], .012, .13, .13, X - .3, 2.645, z - 2.2 + i * .4); }];
// Tufts of thin blades that bend in the wind.
export function grow(scene, lawns) {
    const v = [], col = [], root = new THREE.Color('#5f8432'), tip = new THREE.Color('#b9d86a'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .02 + i * .013, x = Math.cos(a) * r, z = Math.sin(a) * r, c = Math.cos(a * 1.7) * .007, s = Math.sin(a * 1.7) * .007, h = .07 + (i * 7 % 5) * .016; v.push(x - c, 0, z - s, x + c, 0, z + s, x * 2.6, h, z * 2.6); col.push(...root.toArray(), ...root.toArray(), ...tip.toArray()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => +(i % 3 === 1)), 3));
    const m = std({ side: THREE.DoubleSide, roughness: .9 }), o = new THREE.Object3D(); m.onBeforeCompile = s => { s.uniforms.tide = tide; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tide;').replace('#include <project_vertex>', 'float sway = transformed.y * transformed.y * 3.; transformed.x += sway * (sin(tide * 1.7 + instanceMatrix[3].x * .6 + instanceMatrix[3].z * .3) + .5 * sin(tide * 4.1 + instanceMatrix[3].z * 2.)); \n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
    for (const [x0, z0, x1, z1] of lawns) for (let x = x0; x < x1; x += 20) for (let z = z0; z < z1; z += 20) { const X = Math.min(20, x1 - x), Z = Math.min(20, z1 - z), n = X * Z * (PHONE ? 5 : 22) | 0; if (!n) continue; const t = new THREE.InstancedMesh(g, m, n); for (let i = 0; i < n; i++) { o.position.set(x + .15 + Math.random() * (X - .3), .07, z + .15 + Math.random() * (Z - .3)); o.rotation.y = Math.random() * 6; o.scale.set(1.1, .7 + Math.random() * .8, 1.1); o.updateMatrix(); t.setMatrixAt(i, o.matrix); } t.receiveShadow = true; t.computeBoundingSphere(); t.userData.far = PHONE ? 32 : 60; scene.add(t); }
  }
export function buildWorld(scene) {
  const b = new Batch(), ground = new Batch('pave'), moving = [];
  const flat = (m, x0, z0, x1, z1, y, col = '#fff') => { if (m === 'path') PATHS.push([x0, z0, x1, z1]); ground.use(m).add(new THREE.PlaneGeometry(x1 - x0, z1 - z0), col, (x0 + x1) / 2, y, (z0 + z1) / 2, -Math.PI / 2); };
  const holed = (m, x0, z0, x1, z1, y, col) => { const s = new THREE.Shape([[x0, -z0], [x1, -z0], [x1, -z1], [x0, -z1]].map(p => new THREE.Vector2(...p))); for (const p of POOLS) s.holes.push(new THREE.Path().absellipse(p.x, -p.z, p.r, p.rz, 0, Math.PI * 2)); ground.use(m).add(new THREE.ShapeGeometry(s, 40).rotateX(-Math.PI / 2), col, 0, y, 0); };
  holed('grass', -420, -420, 420, 420, -.3, '#cdbd8c');
  for (const p of POOLS) { const g = new THREE.RingGeometry(0, 1, 40, 8).rotateX(-Math.PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = Math.hypot(a.getX(i), a.getZ(i)); a.setXYZ(i, p.x + a.getX(i) * p.r, k > .999 ? .02 : -p.d * Math.min(1, (1 - k) / .45) - .02, p.z + a.getZ(i) * p.rz); } g.computeVertexNormals(); ground.use('path').add(g, '#a8dcea'); } flat('pave', -140, -240, 64, 72, 0, '#fff'); holed('pave', 64, -240, 152, -50, 0, '#ffbf8a'); flat('path', 44, -110, 150, -103, .035, '#fff1dc'); flat('path', -130, 14.5, -9, 18.6, .025, '#fff1dc'); flat('path', -80, -103, -74, 14.5, .025, '#fff1dc'); flat('path', -92, -222, -86, -72, .025, '#fff1dc'); flat('path', -92, -178, 44, -172, .03, '#fff1dc'); flat('path', 39, -178, 43, -110, .03, '#fff1dc'); flat('path', 66, -176, 150, -170, .03, '#fff1dc'); flat('path', -8, -22, 8, 72, .03, '#fff1dc'); flat('path', 28, -110, 44, -14, .03, '#fff1dc'); flat('path', -90, -110, 44, -103, .035, '#fff1dc'); flat('path', -17, -103, -11, -14, .03, '#fff1dc');
  flat('road', -200, 72, 200, 88, -.05); for (let x = -140; x < 140; x += 8) ground.use('plain').box('#e8e4d8', 3, .02, .18, x, -.03, 80);

  // ---------- plants ----------
  const tree = (x, z, s, y0) => addTree(b, x, z, s, y0), palm = (x, z) => addPalm(b, x, z);
  const hedge = (x0, z0, x1, z1, h = .8) => { box(x0, z0, x1, z1, h); b.use('hedge').box('#fff', x1 - x0, h, z1 - z0, (x0 + x1) / 2, h / 2, (z0 + z1) / 2); };
  const lawn = (x0, z0, x1, z1, trees = 6.5) => {
    flat('grass', x0, z0, x1, z1, .07, '#9cc468'); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; b.use('path');
    for (const s of [0, 1]) { b.box('#f4ead8', w + .3, .22, .3, cx, .02, s ? z1 : z0); b.box('#f4ead8', .3, .22, d - .3, s ? x1 : x0, .02, cz); }
    for (let x = x0 + 2.5; x < x1 - 1.5; x += trees) for (let z = z0 + 2.5; z < z1 - 1.5; z += trees) (rnd() > .25 ? tree : palm)(x + rnd() * 1.6, z + rnd() * 1.6, .8 + rnd() * .5);
    b.use('leaf'); for (let i = 0; i < w * d / 7; i++) { const x = x0 + .7 + rnd() * (w - 1.4), z = rnd() > .5 ? z0 + .7 : z1 - .7; b.add(card.clone().scale(.6, .5, 1).rotateY(rnd() * 6), ['#fff', '#e9ffd0'][i % 2], x, .28, z); if (i % 2) for (let k = 0; k < 3; k++) bloom(b, ['#e23a58', '#f6c23a', '#fff', '#c060d8'][(i >> 1) % 4], x + rnd() * .5 - .25, .4 + rnd() * .16, z + rnd() * .3 - .15).use('leaf'); }
    LAWNS.push([x0, z0, x1, z1]);
  };
  for (const r of [[-128, 33.4, -12, 37.2], [12, 28, 28, 37], [-139, -76, -134, 36], [-118, -60, -94, -44], [-60, 52, -22, 69], [22, 52, 60, 69], [-76, -74, -58, -50], [51, -73, 62, -66]]) lawn(...r);
  hedge(-9.6, -11, -9, 1); hedge(9, -11, 9.6, -2); hedge(-128, 37.6, -12, 38.6, 1.1); hedge(12, 37.6, 56, 38.6, 1.1);

  // ---------- park wall and railings ----------
  const wall = (x0, z0, x1, z1) => { box(x0, z0, x1, z1, 3.2); const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; b.use('wall').box('#8fc4e8', w, 3, d, cx, 1.5, cz).box('#fff6e4', w + .16, .22, d + .16, cx, 3.1, cz).use('stone').box('#d8c8b0', w + .1, .7, d + .1, cx, .35, cz); };
  wall(-140.4, -240.4, 152.4, -239.6); wall(-140.4, -240, -139.6, 40); wall(63.6, -240, 64.4, -111); wall(63.6, -102, 64.4, 40); wall(64, -50.4, 152.4, -49.6); wall(151.6, -240, 152.4, -50);
  b.use('metal'); for (const z of [-111, -102]) { box(63, z - .6, 65, z + .6, 6); b.box('#1c5fc0', 1.4, 6, 1.2, 64, 3, z).add(new THREE.SphereGeometry(.7, 14, 10), '#f2c230', 64, 6.5, z); } b.box('#1c5fc0', 1, 1.6, 9, 64, 5.6, -106.5); scene.add(sign(['FAIRY LAND WATER WORLD'], 7.6, 1.2, '#1a9fc4', '#fff', 63.4, 5.6, -106.5, -Math.PI / 2), sign(['EXIT TO PARK'], 7.6, 1.2, '#1a9fc4', '#fff', 64.6, 5.6, -106.5, Math.PI / 2));
  for (const [x0, x1] of [[-140, -7], [7, 64]]) { // front: blue iron railing on a stone base
    box(x0, 39.7, x1, 40.3, 2.6); const w = x1 - x0; b.use('stone').box('#d9cbb8', w, .7, .55, x0 + w / 2, .35, 40);
    b.use('metal'); for (let x = x0 + .3; x < x1; x += .42) b.box('#1f6fd0', .05, 1.9, .05, x, 1.6, 40); for (const y of [.95, 2.4]) b.box('#1f6fd0', w, .07, .07, x0 + w / 2, y, 40);
    for (let x = x0 + 4; x < x1; x += 8) b.use('stone').box('#efe0c8', .7, 2.8, .7, x, 1.4, 40).use('metal').add(new THREE.SphereGeometry(.3, 14, 10), '#f2c230', x, 3.05, 40);
  }
  const rail = (x0, z0, x1, z1, col = '#c9d1da') => {
    box(Math.min(x0, x1) - .12, Math.min(z0, z1) - .12, Math.max(x0, x1) + .12, Math.max(z0, z1) + .12, 1.1); b.use('metal');
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2));
    for (let i = 0; i <= n; i++) b.cyl('#4a5666', .045, .045, 1.1, x0 + (x1 - x0) * i / n, .55, z0 + (z1 - z0) * i / n, 7);
    for (const y of [.45, 1.05]) b.beam(col, [x0, y, z0], [x1, y, z1], .04);
  };
  rail(-80, 71, 64, 71); rail(-80, 40.4, -80, 71); rail(64, 40.4, 64, 71);

  // ---------- gate ----------
  for (const s of [-1, 1]) {
    box(s * 6 - 1.3, 38.4, s * 6 + 1.3, 41.6, 9);
    b.use('stone').box('#e9d9c4', 2.6, 8.4, 3.2, s * 6, 4.2, 40).use('path').box('#fff', 3, .4, 3.6, s * 6, 8.5, 40).box('#fff', 2.9, .8, 3.5, s * 6, .4, 40);
    for (const dx of [-1, 1]) for (const dz of [-1.25, 1.25]) b.use('stone').cyl('#f0e2cc', .42, .42, 3, s * 6 + dx, 10, 40 + dz, 14).use('metal').cyl('#1c5fc0', .02, .62, 1.8, s * 6 + dx, 12.4, 40 + dz, 14);
    b.use('metal').cyl('#1c5fc0', .03, 1.5, 4, s * 6, 11.4, 40, 18).add(new THREE.SphereGeometry(.2, 10, 8), '#f2c230', s * 6, 13.5, 40).use('glass').box('#23506e', 1, 2.2, .1, s * 6, 5.4, 41.62);
  }
  b.use('stone').box('#e9d9c4', 9.4, 1.1, 1.4, 0, 6.7, 40).use('path').box('#fff', 9.8, .25, 1.7, 0, 7.35, 40);
  const logo = paint(drawLogo, 1024, 768);
  scene.add(board(logo, 8, 6, 0, 9.6, 40.5, 0, .3, 1), board(logo, 8, 6, 0, 9.6, 39.5, Math.PI, .3, 1), sign(['WELCOME · AAIYE HUZOOR'], 8.6, .8, '#0b3d91', '#fff', 0, 6.7, 40.72), sign(['PHIR AANA BHAIYA'], 8.6, .8, '#0b3d91', '#fff', 0, 6.7, 39.28, Math.PI));

  // ticket booth and its line
  box(-17, 41, -11, 45, 4); box(-15.2, 45, -12.8, 45.5, 1.2);
  b.use('wall').box('#fbe3a8', 6, 3.4, 4, -14, 1.7, 43).use('stone').box('#d9cbb8', 6.1, .8, 4.1, -14, .4, 43).use('metal').box('#1c5fc0', 6.8, .22, 5.2, -14, 3.5, 43.3).use('plain').box('#1d2731', 1.9, 1.15, .1, -14, 1.7, 45).use('wood').box('#fff', 2.3, .1, .5, -14, 1.08, 45.2);
  scene.add(inside(1.8, 1.05, -14, 1.7, 45.06, 0, '#1c5fc0', 3));
  scene.add(sign(['TICKET COUNTER', '₹600'], 3.4, 1.1, '#c4161c', '#fff', -14, 2.86, 45.07));
  rail(-15, 46, -15, 54.5); rail(-13, 47.8, -13, 54.5);

  // ---------- water ----------
  const water = waterMat('#0d5a63', '#2f9a93', 1); moving.push(dt => { tide.value += dt; });
  const lake = (x, z, rx, rz, y, kerb, m = 'path') => {
    const g = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(rx, 1, rz), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / rx, p.getZ(i) / rz);
    const w = new THREE.Mesh(g, water); w.position.set(x, y, z); w.receiveShadow = true; scene.add(w);
    if (kerb) { circle(x, z, rx + .35, .7, rz + .35); if (x === 8) circles.at(-1).door = [-10.4, -39.1, -5.3, -36.9]; b.use(m).add(new THREE.TorusGeometry(1, .5 / rx, 8, 72).rotateX(Math.PI / 2).scale(rx + .1, rx * 1.1, rz + .1), kerb, x, .12, z); }
  };
  lake(8, -39, 17, 19, .13, '#f2a7bd', 'wall'); lake(20, -84, 25, 16, .13, '#f4ead8', 'stone');

  // fountain
  circle(0, 14, 5.3, .8); b.use('stone').cyl('#efe2cd', 5.1, 5.3, .75, 0, .37, 14, 40).use('path').add(new THREE.TorusGeometry(5.05, .18, 8, 48).rotateX(Math.PI / 2), '#fff', 0, .76, 14).cyl('#fff', .5, .8, 2.2, 0, 1.1, 14, 20).cyl('#fff', 2, .4, .5, 0, 2.3, 14, 28).cyl('#fff', .22, .35, 1.4, 0, 3.1, 14, 16).cyl('#fff', 1, .2, .35, 0, 3.8, 14, 20); lake(0, 14, 4.85, 4.85, .78);
  // Water from the top bowl: thin streaks that point the way they fall.
  const D = 520, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.012, 6, 6), new THREE.MeshBasicMaterial({ color: '#dff2fa', transparent: true, opacity: .55, depthWrite: false }), D), dm = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3(); drops.frustumCulled = false; scene.add(drops); let ft = 0;
  moving.push(dt => { ft += dt; for (let i = 0; i < D; i++) { const a = i * 2.4, t = (ft * .8 + i * .137) % 1.35, sp = 1.87 + (i % 5) * .38, r = sp * t; way.set(Math.cos(a) * sp, 3.4 - 10 * t, Math.sin(a) * sp); const v = way.length(); dm.position.set(Math.cos(a) * r, Math.max(.8, 4 + 3.4 * t - 5 * t * t), 14 + Math.sin(a) * r); dm.quaternion.setFromUnitVectors(up, way.divideScalar(v)); dm.scale.set(1, 1.5 + v * .55, 1); dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix); } drops.instanceMatrix.needsUpdate = true; });

  // ---------- fairy castle on its island ----------
  { const X = 20, Z = -87; circle(X, Z, 16.4, 1.4); b.use('rock').cyl('#d8cfc0', 15, 16.5, 1.4, X, .4, Z, 30);
    b.use('stone').box('#aebfc6', 22, 5, 9, X, 3, Z + 1).use('wall').box('#f6c9c0', 17, 5, 7, X, 8, Z).box('#fbd9d0', 9, 5, 6, X, 12.6, Z);
    b.use('path').box('#fff', 22.5, .35, 9.5, X, 5.55, Z + 1).box('#fff', 17.5, .3, 7.4, X, 10.6, Z).use('metal').add(new THREE.CylinderGeometry(.6, 6.4, 4, 4), '#2c6fd6', X, 17, Z, 0, Math.PI / 4);
    const tower = (dx, dz, y, h, r) => { b.use(y < 4 ? 'stone' : 'wall').cyl(y < 4 ? '#b9c8cd' : '#f9d6cc', r, r * 1.06, h, X + dx, y + h / 2, Z + dz, 18).use('path').cyl('#fff', r * 1.18, r * 1.02, .5, X + dx, y + h, Z + dz, 18).use('metal').cyl('#2c6fd6', .03, r * 1.25, r * 3.6, X + dx, y + h + .2 + r * 1.8, Z + dz, 18).add(new THREE.SphereGeometry(.16, 8, 6), '#f2c230', X + dx, y + h + .3 + r * 3.6, Z + dz).use('glass').box('#1d3950', r * .5, 1.3, .1, X + dx, y + h * .72, Z + dz + r * 1.02); };
    for (const s of [-1, 1]) { tower(s * 11, 5, .8, 8.6, 1.5); tower(s * 11, -3.4, .8, 7.6, 1.3); tower(s * 8.4, 3, 5.5, 8, 1.1); tower(s * 4.4, 2.6, 10.6, 7.5, .9); }
    tower(0, -1, 14, 9, 1.5); b.use('stone').box('#d6b0a4', 5, 7.4, 1, X, 4.4, Z + 5.8).use('plain').box('#2a1c14', 2.6, 4, .2, X, 2.9, Z + 6.36).cyl('#2a1c14', 1.3, 1.3, .2, X, 4.9, Z + 6.36, 24, Math.PI / 2);
    b.use('glass'); for (let i = -3; i <= 3; i++) if (i) b.box('#1d3950', .8, 1.7, .1, X + i * 2.2, 8.2, Z + 3.56); }

  // ---------- London bridge at the top of the shopping street ----------
  for (const s of [-1, 1]) { const X = 36 + s * 4.6, Z = -64; box(X - 1.5, Z - 1.5, X + 1.5, Z + 1.5, 12); b.use('stone').box('#f0dcc0', 3, 11, 3, X, 5.5, Z).use('path').box('#fff', 3.3, .3, 3.3, X, 7, Z).box('#fff', 3.4, .4, 3.4, X, 11, Z).use('metal').add(new THREE.CylinderGeometry(.05, 1.7, 3.4, 4), '#5c7f96', X, 12.9, Z, 0, Math.PI / 4); for (const a of [-1, 1]) for (const c of [-1, 1]) b.use('stone').cyl('#f0dcc0', .32, .32, 1.8, X + a * 1.35, 12, Z + c * 1.35, 10).use('metal').cyl('#5c7f96', .02, .42, 1.2, X + a * 1.35, 13.5, Z + c * 1.35, 10); b.use('glass').box('#1d3950', 1.1, 2.2, .1, X, 8.8, Z + 1.52).box('#1d3950', 1.1, 2, .1, X, 4.6, Z + 1.52); }
  b.use('metal').box('#3d86c6', 6.4, .5, 1.4, 36, 9.6, -64).box('#3d86c6', 6.4, .3, 1.4, 36, 7.9, -64); for (let i = -2; i <= 2; i++) b.beam('#e9eef2', [36 + i * 1.3 - .6, 8, -63.4], [36 + i * 1.3 + .6, 9.4, -63.4], .06);
  scene.add(sign(['LONDON BRIDGE'], 4.4, .8, '#0b3d91', '#fff', 36, 7.2, -63.2));

  // ---------- pyramid ----------
  box(-74, -47, -56, -29, 9); b.use('stone'); for (let i = 0; i < 20; i++) b.box(['#ecc98c', '#e2b974', '#e8c283'][i % 3], 17.6 - i * .875, .5, 17.6 - i * .875, -65, .25 + i * .5, -38); b.use('metal').add(new THREE.ConeGeometry(.75, .95, 4).rotateY(Math.PI / 4), '#e0a92a', -65, 10.4, -38);
  b.use('plain').box('#2a1c10', 2.2, 2.8, .3, -65, 1.4, -29.15); scene.add(sign(['EGYPT'], 3.4, .8, '#7a4a12', '#ffe9b0', -65, 3.95, -28.3));
  for (const s of [-1, 1]) { const X = -65 + s * 1.75; box(X - .7, -29.4, X + .7, -28.3, 4.4); b.use('path').add(new THREE.CylinderGeometry(.62, .9, 4.4, 4).rotateY(Math.PI / 4).scale(1, 1, .75), '#f0d09a', X, 2.2, -28.9).box('#e2b974', 1.35, .28, .95, X, 4.5, -28.9); // gate towers
    const ox = -65 + s * 4.2, oz = -27.4; circle(ox, oz, .6, 5); b.use('stone').box('#e2b974', 1.1, .5, 1.1, ox, .25, oz).use('path').add(new THREE.CylinderGeometry(.3, .5, 4.6, 4).rotateY(Math.PI / 4), '#f0d09a', ox, 2.8, oz).use('metal').add(new THREE.ConeGeometry(.31, .5, 4).rotateY(Math.PI / 4), '#e0a92a', ox, 5.35, oz); // obelisks
    b.use('plain'); for (let k = 0; k < 7; k++) { const y = 1.1 + k * .5, z = oz + .385 - k * .0155, c = ['#1c5fc0', '#a8321c', '#1a7a4a'][k % 3], q = k % 4; if (q === 0) b.add(new THREE.TorusGeometry(.09, .022, 6, 16), c, ox, y, z); else if (q === 1) b.box(c, .2, .04, .02, ox, y + .06, z).box(c, .2, .04, .02, ox, y - .02, z).box(c, .04, .16, .02, ox, y, z); else if (q === 2) b.add(new THREE.ConeGeometry(.1, .18, 3), c, ox, y, z); else b.add(new THREE.SphereGeometry(.08, 12, 8).scale(1.5, .8, .3), c, ox, y, z).add(new THREE.SphereGeometry(.035, 8, 6), '#fff', ox, y, z + .02); }
    b.use('metal').cyl('#a8811e', .34, .12, .3, X, 4.8, -28.9, 16).use('glow'); for (let k = 0; k < 5; k++) b.add(new THREE.ConeGeometry(.12 - k * .012, .5 + k % 2 * .2, 7), k % 2 ? '#ffb030' : '#ff6a1a', X + Math.cos(k * 1.26) * .12, 5.2, -28.9 + Math.sin(k * 1.26) * .12); } // fire bowls

  // ---------- red fort ----------
  box(-76, -100, -54, -80, 8); b.use('stone').box('#d07a58', 22, 5.4, 20, -65, 2.7, -90); for (const [x, z] of [[-76, -100], [-54, -100], [-76, -80], [-54, -80]]) { circle(x, z, 2.5, 8); b.cyl('#c56c4a', 2.3, 2.6, 7.5, x, 3.75, z, 20); for (let i = 0; i < 10; i++) b.box('#c56c4a', .8, .8, .5, x + Math.cos(i * .628) * 2.1, 7.8, z + Math.sin(i * .628) * 2.1, 0, -i * .628 + 1.57); }
  for (let i = -9; i <= 9; i += 1.5) b.box('#c56c4a', .8, .8, .5, -65 + i, 5.8, -80.2); { const X = -65, Z = -79.9; b.use('wood').box('#8a6a50', 3.4, 3.4, .16, X, 1.7, Z - .02).use('plain').box('#1a100a', .05, 3.3, .02, X, 1.65, Z + .07).use('metal'); for (const y of [.5, 1.6, 2.7]) b.box('#3a3f46', 3.3, .14, .04, X, y, Z + .08); for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) b.add(new THREE.ConeGeometry(.05, .12, 8), '#565e67', X - 1.45 + i * .414, .28 + k * .46, Z + .11, Math.PI / 2); for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(.13, .02, 8, 20), '#c9a23a', X + s * .25, 1.55, Z + .16);
    b.use('path'); for (const s of [-1, 1]) b.box('#f0d8b8', .5, 3.5, .5, X + s * 1.95, 1.75, Z + .05); b.box('#f0d8b8', 4.7, .4, .55, X, 3.65, Z + .05).box('#f0d8b8', 5.4, .22, .7, X, 3.95, Z + .05); for (const s of [-1, 1]) { const x = X + s * 5.4; circle(x, Z + .1, 1.45, 8); b.use('rock').cyl('#c56c4a', 1.3, 1.5, 6.8, x, 3.4, Z + .1, 22).use('path').cyl('#f0d8b8', 1.55, 1.4, .35, x, 6.9, Z + .1, 24).cyl('#f0d8b8', 1.34, 1.36, .16, x, 4.6, Z + .1, 24); for (let k = 0; k < 6; k++) { const a = k * 1.047; b.cyl('#f0d8b8', .08, .1, 1.3, x + Math.cos(a) * 1.05, 7.7, Z + .1 + Math.sin(a) * 1.05, 10); } b.cyl('#f0d8b8', 1.45, 1.45, .16, x, 8.4, Z + .1, 24).add(new THREE.SphereGeometry(1.15, 22, 12, 0, 6.3, 0, 1.57).scale(1, 1.1, 1), '#e8b48a', x, 8.45, Z + .1).use('metal').cyl('#e0a92a', .015, .06, .7, x, 10, Z + .1, 8).use('plain').box('#1a100a', .22, .9, .05, x, 3, Z + 1.55); } } scene.add(sign(['PURANA QILA'], 5, .9, '#5a2414', '#ffe9b0', -65, 4.7, -79.9));

  // ---------- glass dome hall ----------
  { const X = 40, Z = 10; circle(X, Z, 11.4, 9); b.use('stone').cyl('#efe2cd', 11.3, 11.5, .8, X, .4, Z, 48).use('glass').cyl('#5fa8c8', 10.6, 10.6, 6, X, 3.8, Z, 48).use('wall').cyl('#fff', 11.6, 11.2, .8, X, 7.1, Z, 48).use('metal').add(new THREE.SphereGeometry(6, 32, 12, 0, 6.3, 0, 1.5).scale(1, .62, 1), '#1c5fc0', X, 7.4, Z).cyl('#eef2f5', .06, .1, 3, X, 12.4, Z);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; b.box('#f4f7f9', .16, 6, .16, X + Math.cos(a) * 10.7, 3.8, Z + Math.sin(a) * 10.7, 0, -a); } scene.add(sign(['INDOOR PARK'], 6, .8, '#0b3d91', '#fff', X - 11.9, 7.1, Z, -Math.PI / 2)); }

  // ---------- pagoda ----------
  box(31.6, -34.4, 40.4, -25.6, 9); for (let i = 0; i < 3; i++) { const w = 6.4 - i * 1.5, y = i * 3.5; b.use('wall').box('#c23a2c', w, 2.6, w, 36, 1.5 + y, -30).use('metal'); for (const a of [-1, 1]) for (const c of [-1, 1]) b.cyl('#e0a92a', .13, .13, 2.7, 36 + a * (w / 2 + .5), 1.5 + y, -30 + c * (w / 2 + .5), 8); b.use('roof').add(new THREE.CylinderGeometry(w * .42, w * .98, 1.1, 4), '#4f9a72', 36, 3.35 + y, -30, 0, Math.PI / 4); }
  for (let i = 0; i < 3; i++) { const w = 6.4 - i * 1.5, y = i * 3.5; for (const [cx, cz, r] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]]) { const X = 36 + cx * w / 2, Z = -30 + cz * w / 2, at = (u, h, o, c, W, H) => b.box(c, r ? .08 : W, H, r ? W : .08, X + (r ? cx * o : u), h + y, Z + (r ? u : cz * o)); b.use('wood');
    for (const u of i ? [-w * .27, w * .27] : [-2, 2]) { at(u, 1.6, .03, '#e8c06a', 1.1, 1.4); b.use('glass'); at(u, 1.6, .05, '#5a3018', .94, 1.24); b.use('wood'); for (const k of [-.24, 0, .24]) at(u + k, 1.6, .09, '#d8a040', .04, 1.24); for (const k of [-.3, .1]) at(u, 1.6 + k, .09, '#d8a040', .94, .04); }
    if (!i) { at(0, 1.3, .04, '#d8a040', 1.8, 2.3); at(0, 1.2, .07, '#5a1a12', 1.5, 2.1); at(0, 1.2, .1, '#e0a92a', .06, 2.1); } b.use('metal'); at(0, 2.62, .06, '#e0a92a', w, .14); at(0, .32, .06, '#2f6a4c', w, .2); }
    for (const a of [-1, 1]) for (const c of [-1, 1]) { const X = 36 + a * (w * .66 + .1), Z = -30 + c * (w * .66 + .1); b.use('metal').cyl('#e0a92a', .015, .015, .4, X, 2.72 + y, Z, 5).use('glow').add(new THREE.SphereGeometry(.17, 10, 8).scale(1, 1.25, 1), '#ff5a30', X, 2.4 + y, Z).use('metal').cyl('#e0a92a', .08, .08, .04, X, 2.62 + y, Z, 8); } }
  b.use('metal').cyl('#e0a92a', .03, .2, 1.8, 36, 12, -30).use('stone').box('#d9cbb8', 8.6, .3, 8.6, 36, .15, -30);

  // ---------- food and shops ----------
  [['CHAI SAMOSA', '#e8a33a'], ['BUN & BURGER', '#d8453a'], ['PUNJABI DHABA', '#3f9b56'], ['JUICE CORNER', '#f08a24'], ['TOPI CHASHMA', '#2c7fc6'], ['PHOTO STUDIO', '#8a4aa8']].forEach(([t, col], i) => {
    const z = -14 - i * 8.6; box(52, z - 4, 60, z + 4, 6); box(51.3, z - 2.7, 52, z + 2.7, 1.2); b.use('wall').box(['#fff0d6', '#ffe2d0', '#e8f4dc'][i % 3], 8, 5.2, 8, 56, 2.6, z).use('path').box('#fff', 8.3, .3, 8.3, 56, 5.3, z).use('stone').box('#d9cbb8', 8.1, .6, 8.1, 56, .3, z).use('plain').box('#33261c', .1, 2, 5, 51.97, 2, z).use('wood').box('#fff', .8, .12, 5.4, 51.7, 1.05, z).use('metal');
    for (let k = 0; k < 9; k++) b.box(k % 2 ? '#fff' : col, 1.9, .06, .66, 51.2, 3.35, z - 2.64 + k * .66, 0, 0, .32); scene.add(inside(5, 2, 51.9, 2, z, -Math.PI / 2, col, i)); b.use('metal').box('#e9eef2', .12, .1, 5.3, 51.92, 3.02, z); for (const e of [-2.55, 2.55]) b.box('#e9eef2', .12, 2, .1, 51.92, 2, z + e); GOODS[i](b, 51.62, 1.11, z); scene.add(sign([t], 5.8, .95, col, '#fff', 51.93, 4.4, z, -Math.PI / 2)); });

  // nimbu paani stall
  { const { x, z } = STALL; box(x - 1.7, z - 1, x + 1.7, z + 1, 2.9); b.use('wood').box('#fff', 3.4, 1, 1.6, x, .5, z).use('metal').box('#e8edf0', 3.5, .06, 1.7, x, 1.02, z); for (const dx of [-1.6, 1.6]) for (const dz of [-.9, .9]) b.cyl('#e9eef2', .04, .04, 2.6, x + dx, 1.3, z + dz, 8);
    for (let i = 0; i < 7; i++) b.box(i % 2 ? '#fff' : '#2f9e4a', .52, .08, 2.4, x - 1.56 + i * .52, 2.65, z); for (let i = 0; i < 6; i++) b.use('glass').cyl('#dff0a0', .055, .045, .17, x - 1.2 + i * .28, 1.13, z + .4, 12).use('plain').add(new THREE.SphereGeometry(.07, 10, 8), '#e9dc35', x + .55 + (i % 3) * .16, 1.12 + (i > 2 ? .1 : 0), z + .3 - (i > 2 ? .06 : 0)); scene.add(sign(['NIMBU PAANI ₹30'], 2.8, .55, '#fdf6d8', '#1d7a36', x, 2.25, z + 1.05)); }

  for (const [x, z] of BINS) { circle(x, z, .35, 1); b.use('metal').cyl('#1f7a3c', .32, .26, .9, x, .5, z, 20).cyl('#145428', .35, .35, .06, x, .93, z, 24).cyl('#145428', .28, .3, .06, x, .06, z, 20).add(new THREE.SphereGeometry(.35, 20, 8, 0, 6.3, 0, 1.57).scale(1, .62, 1), '#1f7a3c', x, 1.14, z).cyl('#0c0e10', .3, .3, .16, x, 1.05, z, 20).add(new THREE.SphereGeometry(.035, 10, 8), '#c9d1da', x, 1.37, z); for (let k = 0; k < 10; k++) { const a = k * .6283; b.beam('#17602f', [x + Math.sin(a) * .27, .12, z + Math.cos(a) * .27], [x + Math.sin(a) * .325, .9, z + Math.cos(a) * .325], .014); } }
  for (const [x, z, r] of BENCHES) { const c = Math.cos(r), s = Math.sin(r); circle(x, z, .5, .9); b.use('wood'); const put = (c0, w, h, d, u, y, v, tilt = 0) => b.add(new THREE.BoxGeometry(w, h, d).rotateX(tilt), c0, x + c * u + s * v, y, z - s * u + c * v, 0, r); for (let k = 0; k < 4; k++) put('#d8a878', 1.9, .045, .105, 0, .46 - (k === 3 ? .012 : 0), -.18 + k * .125); for (let k = 0; k < 3; k++) put('#d8a878', 1.9, .11, .035, 0, .62 + k * .14, -.27 - k * .035, -.24);
    b.use('metal'); for (const u of [-.78, .78]) { put('#22262c', .05, .46, .05, u, .23, .19, -.12); put('#22262c', .05, .98, .05, u, .48, -.285, -.2); put('#22262c', .05, .05, .56, u, .42, -.02); put('#22262c', .055, .045, .46, u, .68, -.03, .06); put('#22262c', .045, .26, .045, u, .56, .19); put('#22262c', .06, .04, .16, u, .02, .22); put('#22262c', .06, .04, .16, u, .02, -.2); } }

  // ---------- old style lamps and bunting ----------
  const L = [[-10, 34], [10, 34], [-10, 26], [10, 26], [-10, 3.5], [10, -14], [-10, 47], [10, 47], [-10, 62], [10, 62], [-17.5, -40], [-17.5, -62], [46, -22], [46, -44], [46, -64], [-24, -106.5], [0, -106.5], [30, -106.5], [-50, -106.5], [-17.5, -84], [-66, 16.6], [-100, 16.6], [-77, -30], [-77, -90], [-89, -120], [-89, -150], [-89, -180], [-20, -175], [30, -175], [80, -106.5], [110, -106.5], [140, -106.5], [90, -173], [130, -173]]; b.use('metal');
  LAMPS.push(...L); for (const [x, z] of L) { circle(x, z, .15, 4.5); b.cyl('#161c22', .05, .08, 3.9, x, 1.95, z, 10).cyl('#161c22', .16, .22, .6, x, .3, z, 12).cyl('#fff2c4', .2, .14, .5, x, 4.2, z, 6).cyl('#161c22', .03, .27, .28, x, 4.6, z, 6).cyl('#161c22', .17, .1, .1, x, 3.93, z, 6); }
  const flag = new THREE.ConeGeometry(.2, .38, 3).rotateY(Math.PI / 6).scale(1, 1, .07); for (const z of [34, 26, 47, 62]) for (let i = 1; i < 34; i++) { const k = i / 34; b.add(flag, ['#d3222f', '#f2c230', '#1c5fc0', '#2f9e4a', '#fff'][i % 5], -10 + 20 * k, 4.2 - Math.sin(k * 3.1416) * .7, z, Math.PI); }

  // ---------- parked cars ----------
  const parked = []; for (const [c, x] of [['#a8161c', -34], ['#e9ebee', -30.5], ['#2b3f66', -27], ['#8b9098', 28], ['#f2f3f4', 31.5], ['#5a1f24', 35], ['#c9ccd1', 38.5]]) { box(x - .95, 44.4, x + .95, 49, 1.5); const m = carModel(c); m.position.set(x, 0, 46.7); parked.push(m); } scene.add(bake(...parked.slice(0, 3)), bake(...parked.slice(3)));

  // ---------- outside: water park slides, hotel, hills, town ----------
  const far = new Batch('metal');
  far.use('hotel').box('#fff', 46, 26, 16, 100, 13, 6).box('#fff', 16, 26, 40, 115, 13, -16).use('wall').box('#fff', 47, 1, 17, 100, 26.5, 6); for (const x of [78, 90, 102, 114]) far.use('wall').cyl('#fff', 1.6, 1.6, 29, x, 14.5, 14.4, 20).use('metal').cyl('#1c5fc0', .05, 1.9, 3, x, 30.5, 14.4, 20); scene.add(sign(['BLUE WORLD HOTEL'], 18, 2.4, '#0b3d91', '#fff', 100, 23, 16.2));
  for (const [x, z, r, h] of [[40, -285, 40, 30], [0, -290, 34, 22], [80, -280, 30, 19]]) { const g = new THREE.ConeGeometry(r, h, 40, 9, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + .22 * Math.sin(a * 5 + y * .3) + .13 * Math.sin(a * 11 - y * .7); p.setXYZ(i, p.getX(i) * k, y + Math.sin(a * 7) * .8, p.getZ(i) * k); } g.computeVertexNormals(); far.use('rock').add(g, '#d0a184', x, h / 2 - 1, z); }
  for (let i = 0; i < 74; i++) { const a = rnd() * 6.283, r = 235 + rnd() * 100, x = Math.cos(a) * r, z = -85 + Math.sin(a) * r, h = 6 + rnd() * 13, w = 9 + rnd() * 9; if (z > 58 && z < 104 || z < -240 && x > -50 && x < 125 || x > -165 && x < 178 && z > -262 && z < 104) continue; far.use('flats').box(['#ffd9b0', '#f0b894', '#fff4dc', '#d8cbb4', '#c4dbe0'][i % 5], w, h, w, x, h / 2 - .4, z, 0, rnd()).use('plain').cyl('#22252a', .9, .9, 1.5, x + 1, h + .4, z, 12); }
  for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1, x = s > 0 ? 158 + rnd() * 12 : -146 - rnd() * 18, z = -235 + rnd() * 270; tree(x, z, 1.2 + rnd() * .7, .001); } for (let x = -150; x < 160; x += 11) tree(x + rnd() * 4, 95 + rnd() * 8, 1.4 + rnd() * .5, .001);

  grow(scene, LAWNS);
  scene.add(ground.mesh(false), b.mesh(), far.mesh(false));

  // ---------- sky and light ----------
  if (sky) { sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace; scene.background = scene.environment = sky; } else scene.background = new THREE.Color('#7fb4dc');
  scene.environmentIntensity = 1.35; scene.backgroundIntensity = 2.1; scene.fog = new THREE.Fog('#cfdde8', 170, 480);
  const sunDir = new THREE.Vector3(.556, .741, .376), sun = new THREE.DirectionalLight('#fff0d8', 4.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 170 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  return { sun, sunDir, animate: dt => moving.forEach(f => f(dt)) };
}
