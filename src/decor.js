// Fills the empty ground once everything else stands: planters with trees, flower beds, clipped bushes, statues, and carts that sell snacks.
import * as THREE from 'three';
import { Batch, PATHS, addTree, addPalm, bloom, sign, BENCHES, POOLS, LAWNS, grow } from './world.js';
import { YARDS } from './rides.js';
import { ZONES, LAND, RACKS } from './more.js';
import { blocked, circle, box } from './collide.js';
import { PHONE } from './state.js';

export const CARTS = []; // {x, z, name, cost, kind}: you buy at the +z side
const KINDS = [
  { kind: 'balloon', name: 'BALLOONS', text: 'Buy a balloon', cost: 30, col: '#e2374f' }, { kind: 'candy', name: 'BUDHIYA KE BAAL', text: 'Buy cotton candy', cost: 40, col: '#e86aa6' },
  { kind: 'kulfi', name: 'MATKA KULFI', text: 'Buy a kulfi', cost: 50, col: '#c98a2e' }, { kind: 'corn', name: 'GARAM BHUTTA', text: 'Buy roasted corn', cost: 30, col: '#3f9b56' }, { kind: 'golgappa', name: 'GOLGAPPE', text: 'Eat golgappe', cost: 20, col: '#2c7fc6' }];
export const BALLOONS = ['#e2374f', '#ffd23f', '#2f8fe0', '#39b36a', '#f07ab8', '#ff8a2a'];
let seed = 31; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[rnd() * a.length | 0];
const FLOWERS = ['#e23a58', '#f6c23a', '#ffffff', '#c060d8', '#ff7a2a', '#ff9ac0'];

export function buildDecor(scene, rides) {
  const parts = {}, at = (x, z) => parts[(x < -40 ? 0 : 1) + (z < -90 ? 2 : 0)] ??= new Batch(); // four pieces, so what is behind you is not drawn
  const doors = [...rides, ...ZONES].map(r => r.door), sights = [...LAND, ...RACKS];
  const free = (x, z, r) => !POOLS.some(p => Math.hypot((x - p.x) / (p.r + r + 1), (z - p.z) / (p.rz + r + 1)) < 1) && !blocked(x, z, r + 1.35) && Math.hypot(x, z - 14) > 15 && !PATHS.some(([a, b, c, d]) => x > a - r - .5 && x < c + r + .5 && z > b - r - .5 && z < d + r + .5) && !YARDS.some(([a, b, c, d]) => x > a - 1.5 - r && x < c + 1.5 + r && z > b - 1.5 - r && z < d + 2 + r)
    && !doors.some(d => Math.abs(x - d.x) < 4 + r && z - d.z > -4 - r && z - d.z < 8 + r) && !sights.some(s => Math.hypot(s.x - x, s.z - z) < 4.5 + r) && !BENCHES.some(s => Math.hypot(s[0] - x, s[1] - z) < 2.5 + r) && !(x > -126 && x < -94 && z > -111 && z < -82);
  const flower = (b, x, y, z) => { b.use('leaf').add(new THREE.PlaneGeometry(.55, .45).rotateY(rnd() * 3), '#e9ffd0', x, y + .16, z); const c = pick(FLOWERS); for (let k = 0; k < 3; k++) bloom(b, c, x + rnd() * .3 - .15, y + .26 + rnd() * .16, z + rnd() * .3 - .15); };
  const make = {
    tree(b, x, z) { circle(x, z, 1.35, .6); b.use('stone').cyl('#efe2cd', 1.3, 1.38, .5, x, .25, z, 22).use('path').add(new THREE.TorusGeometry(1.24, .11, 6, 26).rotateX(Math.PI / 2), '#fff', x, .52, z).use('grass').cyl('#cfe8a0', 1.16, 1.16, .06, x, .5, z, 20); (rnd() > .25 ? addTree : addPalm)(b, x, z, .85 + rnd() * .45); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; flower(b, x + Math.cos(a) * .92, .52, z + Math.sin(a) * .92); } },
    bed(b, x, z) { const w = 1.7, d = .8; box(x - w, z - d, x + w, z + d, .5); b.use('path').box('#f4ead8', w * 2, .34, d * 2, x, .17, z).use('grass').box('#cfe8a0', w * 2 - .3, .06, d * 2 - .3, x, .35, z); const c = [pick(FLOWERS), pick(FLOWERS)]; for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { const X = x - 1.36 + i * .34, Z = z - .48 + k * .32; for (let q = 0; q < 2; q++) bloom(b, c[(k > 0 && k < 3) ? 0 : 1], X + rnd() * .24, .56 + rnd() * .14, Z + rnd() * .2 - .1); if ((i + k) % 2) b.use('leaf').add(new THREE.PlaneGeometry(.45, .38).rotateY(rnd() * 3), '#e9ffd0', X, .5, Z); } },
    bush(b, x, z) { circle(x, z, .62, 1.6); b.use('stone').cyl('#e2d3bb', .5, .4, .5, x, .25, z, 16).use('hedge'); if (rnd() > .5) for (const [r, y] of [[.6, .95], [.42, 1.75], [.26, 2.3]]) b.add(new THREE.SphereGeometry(r, 14, 10), '#e4ffd0', x, y, z); else b.add(new THREE.ConeGeometry(.62, 2.1, 14), '#e4ffd0', x, 1.55, z).use('metal').add(new THREE.SphereGeometry(.1, 8, 6), '#f2c230', x, 2.66, z); },
    cart(b, x, z) {
      const k = KINDS[CARTS.length % KINDS.length]; CARTS.push({ x, z, ...k }); box(x - 1, z - .6, x + 1, z + .6, 1.2); circle(x + .45, z - 1.15, .3, 1.8);
      b.use('metal').box(k.col, 1.9, .62, 1.05, x, .78, z).box('#f7f4ea', 2, .07, 1.15, x, 1.12, z).cyl('#c9d1da', .035, .035, 1.7, x - .8, 1.9, z, 8).add(new THREE.ConeGeometry(1.35, .5, 10, 1, true), k.col, x, 2.85, z).cyl('#c9d1da', .04, .04, 1.9, x, 1.95, z - .2, 8);
      for (const s of [-1, 1]) { b.use('plain').add(new THREE.TorusGeometry(.32, .05, 6, 18), '#1b1d20', x + .35 * s, .34, z + .56).use('metal'); for (let i = 0; i < 3; i++) b.beam('#c9d1da', [x + .35 * s - Math.cos(i * 1.047) * .3, .34 - Math.sin(i * 1.047) * .3, z + .56], [x + .35 * s + Math.cos(i * 1.047) * .3, .34 + Math.sin(i * 1.047) * .3, z + .56], .014); }
      b.use('plain');
      if (k.kind === 'balloon') for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .25 + i * .045, X = x + Math.cos(a) * r, Y = 3.35 + Math.sin(i * 1.7) * .35, Z = z - .2 + Math.sin(a) * r; b.use('metal').add(new THREE.SphereGeometry(.24, 12, 10).scale(1, 1.2, 1), BALLOONS[i % 6], X, Y, Z).use('plain').beam('#eee', [X, Y - .28, Z], [x, 1.5, z - .2], .006); }
      if (k.kind === 'candy') for (let i = 0; i < 7; i++) b.cyl('#fff', .012, .012, .5, x - .75 + i * .25, 1.4, z + .2, 5).add(new THREE.IcosahedronGeometry(.17, 1), i % 2 ? '#ff9ccb' : '#a8dcff', x - .75 + i * .25, 1.68, z + .2);
      if (k.kind === 'kulfi') for (const s of [-.5, 0, .5]) b.add(new THREE.SphereGeometry(.24, 14, 10), '#a8522e', x + s, 1.32, z).cyl('#c26a40', .15, .19, .12, x + s, 1.53, z, 14).cyl('#d8202c', .2, .2, .04, x + s, 1.6, z, 12);
      if (k.kind === 'corn') { b.box('#2b2b2b', .9, .12, .7, x, 1.2, z); for (let i = 0; i < 6; i++) b.cyl('#ffd447', .05, .035, .34, x - .36 + i * .14, 1.32, z, 8, Math.PI / 2).cyl('#6fa84a', .03, .05, .14, x - .36 + i * .14, 1.32, z + .24, 6, Math.PI / 2); b.use('glow').box('#ff6a1a', .7, .02, .5, x, 1.27, z).use('plain'); }
      if (k.kind === 'golgappa') { for (let i = 0; i < 26; i++) b.add(new THREE.SphereGeometry(.07, 8, 6).scale(1, .85, 1), '#dca04a', x - .5 + (i % 6) * .11, 1.22 + (i / 6 | 0) * .05, z - .1 + (i * 7 % 5) * .07); b.use('metal').cyl('#c9d1da', .2, .16, .3, x + .55, 1.3, z, 16).use('plain').cyl('#5c8a3a', .18, .18, .02, x + .55, 1.45, z, 16); }
      scene.add(sign([k.name], 1.8, .36, '#fff8e6', k.col, x, .8, z + .54));
    },
  };
  let n = 0;
  // Lawns wherever a big patch of bare paving is left; you can walk on them.
  const fresh = [], near = (x0, z0, x1, z1) => LAWNS.some(([a, b, c, d]) => x0 < c + 2.6 && x1 > a - 2.6 && z0 < d + 2.6 && z1 > b - 2.6), bare = (x0, z0, x1, z1) => { if (near(x0, z0, x1, z1)) return false; for (let x = x0; x <= x1 + .1; x += 1.5) for (let z = z0; z <= z1 + .1; z += 1.5) if (!free(x, z, .4)) return false; return true; };
  for (const [w, d] of [[21, 15], [15, 21], [15, 12], [12, 9], [9, 12], [9, 7.5]]) for (let z = -236; z < 32; z += 3) for (let x = -137; x + w < 62; x += 3) if (bare(x, z, x + w, z + d)) { LAWNS.push([x, z, x + w, z + d]); fresh.push(LAWNS.at(-1)); }
  for (const [x0, z0, x1, z1] of fresh) {
    const b = at((x0 + x1) / 2, (z0 + z1) / 2), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = pick(FLOWERS); b.use('grass').box('#9cc468', w, .1, d, cx, .02, cz).use('path');
    for (const s of [-1, 1]) b.box('#f4ead8', w + .5, .24, .28, cx, .04, cz + s * (d / 2 + .1)).box('#f4ead8', .28, .24, d, cx + s * (w / 2 + .1), .04, cz);
    for (let i = 0; i < (w + d) * (PHONE ? .7 : 1.6); i++) { const e = rnd() * 2 * (w + d), s = e % (w + d), q = e > w + d ? 1 : -1, X = s < w ? x0 + .5 + s * (w - 1) / w : cx + q * (w / 2 - .5), Z = s < w ? cz + q * (d / 2 - .5) : z0 + .5 + (s - w) * (d - 1) / d; b.use('leaf').add(new THREE.PlaneGeometry(.55, .45).rotateY(rnd() * 3), '#e9ffd0', X, .26, Z); for (let k = 0; k < 2; k++) bloom(b, rnd() > .3 ? c : '#ffffff', X + rnd() * .4 - .2, .38 + rnd() * .14, Z + rnd() * .3 - .15); }
  }
  { const b = at(0, -140); for (let i = 0; i < 25; i++) b.use('grass').box(i % 2 ? '#9cc468' : '#86b257', 4, .1, 43, -63 + i * 4, .02, -144.5); for (const s of [-1, 1]) b.use('path').box('#f4ead8', 100.6, .24, .3, -15, .04, -144.5 + s * 21.6).box('#f4ead8', .3, .24, 43, -15 + s * 50.1, .04, -144.5); } // mown stripes under the big coaster
  { const b = parts.hotel = new Batch(); b.use('grass').box('#9cc468', 86, .1, 88, 108, .0, -5).use('path').box('#f4ead8', 9, .12, 34, 108, .01, 22).box('#f4ead8', 70, .12, 6, 108, .01, 4); for (let i = 0; i < 26; i++) { const x = 69 + rnd() * 78, z = 9 + rnd() * 28; if (Math.abs(x - 108) > 7) (i % 3 ? addTree : addPalm)(b, x, z, 1 + rnd() * .5, .001); } for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.use('hedge').add(new THREE.SphereGeometry(.9, 12, 8), '#e4ffd0', 108 + s * 5.6, .7, 9 + i * 4); } // hotel garden, seen over the wall
  if (!PHONE) grow(scene, fresh); const onLawn = (x, z) => fresh.some(([a, b, c, d]) => x > a - 1.5 && x < c + 1.5 && z > b - 1.5 && z < d + 1.5);
  for (let gx = -134; gx < 60; gx += 8.2) for (let gz = -233; gz < 36; gz += 8.2) {
    const x = gx + rnd() * 3.4, z = gz + rnd() * 3.4, t = n % 11 === 3 && CARTS.length < 15 ? 'cart' : rnd() < .42 ? 'tree' : rnd() < .6 ? 'bed' : 'bush';
    if (!free(x, z, { tree: 1.6, bed: 1.9, bush: .8, cart: 1.6 }[t])) continue; n++; if (onLawn(x, z) && t !== 'bush') { if (t !== 'cart' && fresh.some(([a, b, c, d]) => x > a + 1 && x < c - 1 && z > b + 1 && z < d - 1)) (rnd() > .2 ? addTree : addPalm)(at(x, z), x, z, .9 + rnd() * .5); } else make[t](at(x, z), x, z);
  }
  for (let x = 70; x < 148; x += 8.6) for (let z = -234; z < -54; z += 8.6) { const X = x + rnd() * 3, Z = z + rnd() * 3; if (free(X, Z, 1.6)) { n++; const b = at(X, Z); rnd() > .35 ? (b.use('stone').cyl('#efe2cd', .8, .9, .4, X, .2, Z, 16), circle(X, Z, .85, .5), addPalm(b, X, Z)) : make.bed(b, X, Z); } } // water park: palms
  for (const b of Object.values(parts)) scene.add(b.mesh()); return n;
}
