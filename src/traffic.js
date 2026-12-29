// The road outside: tempos, bikes, cars, a truck and a city bus on the left side, and a cow nobody dares to hurry.
import * as THREE from 'three';
import { Batch, sign } from './world.js';
import { PHONE } from './state.js';
import { circles, blocked } from './collide.js';
import { Person, CROWD } from './people.js';
import { Beast } from './animals.js';

const ball = (x, y, z) => new THREE.SphereGeometry(1, 16, 12).scale(x, y, z);
// Tyre with a round shoulder, rim, spokes and hub; thin wire spokes for bikes.
export function wheels(g, r, w, list, wire) {
  const h = w / 2, tyre = new THREE.LatheGeometry([[r * .62, -h * .8], [r * .86, -h], [r * .97, -h * .75], [r, -h * .3], [r, h * .3], [r * .97, h * .75], [r * .86, h], [r * .62, h * .8]].map(p => new THREE.Vector2(...p)), 24).rotateZ(Math.PI / 2), b = new Batch('plain').add(tyre, '#1b1d20').use(PHONE ? 'plain' : 'metal').add(new THREE.TorusGeometry(r * .63, r * .05, 6, 22).rotateY(Math.PI / 2), '#dfe5ea').cyl('#9aa3ad', r * .16, r * .16, w * .9, 0, 0, 0, 12, 0, 0, Math.PI / 2), n = wire ? 10 : 5;
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, y = Math.cos(a) * r, z = Math.sin(a) * r; if (wire) b.beam('#c9d1da', [0, 0, 0], [0, y * .63, z * .63], .005); else b.box('#c9d1da', w * .7, r * .56, r * .24, 0, y * .34, z * .34, a); } if (!wire) b.cyl('#565e67', r * .6, r * .6, w * .4, 0, 0, 0, 20, 0, 0, Math.PI / 2);
  const m = b.mesh(); m.traverse(o => { o.userData.far = 140; }); return list.map(([x, z], i) => { const o = i ? m.clone() : m; o.position.set(x, r, z); g.add(o); return o; });
}
const lights = (b, x, y, f, back) => { for (const s of [-x, x]) b.use('glow').add(ball(.1, .075, .04), '#fff4c8', s, y, f).box('#ff2a2a', .16, .11, .05, s, y, back); return b.use('metal'); };
export function carModel(col) {
  const g = new THREE.Group(), b = new Batch('metal'); // hatchback: one smooth shell, dark glass house, arches, mirrors, handles
  b.slab(col, [[1.86, .4], [1.92, .62], [1.8, .8], [.95, .95], [-1.55, 1], [-1.86, .9], [-1.9, .42]], 1.66, 0, 0, 0, .14).slab(col, [[.98, .9], [.32, 1.42], [-.2, 1.5], [-1.15, 1.44], [-1.72, .95]], 1.4, 0, 0, 0, .12).use('glass').slab('#1d2a35', [[.82, .95], [.26, 1.36], [-.2, 1.42], [-1.1, 1.36], [-1.52, .98]], 1.46, 0, 0, 0, .1).slab('#1d2a35', [[1, .94], [.36, 1.42], [.1, 1.4], [.1, .94]], 1.2, 0, 0, 0, .03).slab('#1d2a35', [[-1.2, 1.4], [-1.74, .98], [-1.2, .98]], 1.16, 0, 0, 0, .03).use('metal');
  for (const x of [-.74, .74]) b.box(col, .05, .5, .07, x, 1.18, -.35).box(col, .14, .1, .1, x * 1.2, 1, .66).box('#e6ebf0', .02, .03, .16, x * 1.125, .84, .1).box('#e6ebf0', .02, .03, .16, x * 1.125, .84, -.75).box('#22262c', .03, .1, 2, x * 1.12, .4, 0);
  for (const z of [1.15, -1.15]) for (const x of [-.8, .8]) b.add(new THREE.TorusGeometry(.36, .05, 6, 16, Math.PI).rotateY(Math.PI / 2), '#1b1d20', x, .32, z);
  b.box('#1b1d20', 1.1, .16, .05, 0, .5, 1.91).box('#1b1d20', 1.62, .12, .08, 0, .36, 1.88).box('#1b1d20', 1.62, .12, .08, 0, .36, -1.88); lights(b, .62, .7, 1.87, -1.88);
  g.add(b.mesh(), sign(['UP 78'], .46, .11, '#fff', '#111', 0, .5, 1.945)); g.w = wheels(g, .31, .2, [[-.74, 1.15], [.74, 1.15], [-.74, -1.15], [.74, -1.15]]); g.len = 4; return g;
}
const MAKE = {
  car: carModel,
  tempo(col) {
    const g = new THREE.Group(), b = new Batch('metal'); // the three-wheeler: round nose, open sides, canvas roof
    b.slab('#1b7f3c', [[1.42, .42], [1.36, .95], [1.12, 1.2], [.86, 1.22], [.72, .5], [-.5, .42], [-.62, 1.02], [-1.3, 1.02], [-1.32, .4]], 1.28, 0, 0, 0, .08).slab(col, [[1.02, 1.8], [.8, 1.95], [-1.1, 1.98], [-1.34, 1.84], [-1.34, 1.76], [1.02, 1.74]], 1.42, 0, 0, 0, .025).slab('#14161a', [[-1.24, 1], [-1.32, 1], [-1.34, 1.8], [-1.26, 1.8]], 1.3, 0, 0, 0, .02);
    b.use('glass').box('#9fc6d6', 1, .56, .02, 0, 1.47, 1.0, -.2).use('metal').beam('#14161a', [0, 1.2, 1.09], [0, 1.76, .97], .018); for (const x of [-.6, .6]) b.beam('#14161a', [x, 1.18, 1.1], [x, 1.78, .96], .03).beam('#14161a', [x, .5, .62], [x, 1.78, .5], .025).beam('#14161a', [x, 1, -.6], [x, 1.78, -.6], .025).beam('#e6ebf0', [x * 1.02, .62, .55], [x * 1.02, .62, -.5], .02).box('#14161a', .1, .16, .04, x * 1.25, 1.42, 1);
    b.use('plain').box('#7a2a2a', 1.16, .5, .14, 0, 1.12, -1.08, -.1).box('#7a2a2a', 1.16, .14, .5, 0, .84, -.8).box('#7a2a2a', .5, .12, .36, 0, .84, .3).slab('#22262c', [[1.5, .5], [1.42, .66], [1.05, .66], [.95, .5]], .34, 0, 0, 0, .05).use('metal').beam('#22262c', [-.26, 1.16, .62], [.26, 1.16, .62], .022).beam('#22262c', [0, .9, .8], [0, 1.16, .62], .022);
    lights(b, .36, .86, 1.41, -1.34); g.add(b.mesh(), sign(['KANPUR'], .9, .18, '#ffd23f', '#111', 0, 1.86, 1.04)); g.crew = [[0, .84, .3, 'drive'], [-.3, .84, -.76], [.3, .84, -.76]]; g.w = wheels(g, .26, .14, [[0, 1.15], [-.6, -.8], [.6, -.8]]); g.len = 2.8; return g;
  },
  bike(col) {
    const g = new THREE.Group(), b = new Batch('metal'); // commuter motorcycle: tank, engine with fins, chrome pipe, mudguards
    b.slab(col, [[.42, .78], [.4, .94], [.2, 1], [-.1, .9], [-.12, .78]], .27, 0, 0, 0, .06).slab('#1b1d20', [[-.08, .84], [-.1, .93], [-.55, .96], [-.92, 1.02], [-.9, .9], [-.4, .84]], .27, 0, 0, 0, .03).slab(col, [[-.3, .66], [-.3, .82], [-.86, .92], [-.88, .82], [-.56, .66]], .2, 0, 0, 0, .03).box('#3a4048', .22, .3, .3, 0, .46, .02).cyl('#e6ebf0', .13, .13, .3, 0, .36, -.05, 18, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) b.box('#9aa3ad', .26, .02, .26, 0, .52 + i * .045, .1, .25); b.beam('#e6ebf0', [.15, .5, .2], [.15, .27, .1], .022).beam('#e6ebf0', [.16, .27, .1], [.17, .33, -.82], .036); for (const x of [-.07, .07]) b.beam('#c9d1da', [x, .31, .74], [x, 1, .42], .018); b.beam('#22262c', [-.33, 1.08, .34], [.33, 1.08, .34], .016).beam('#22262c', [0, .92, .4], [0, 1.1, .36], .03).cyl('#e6ebf0', .1, .08, .1, 0, .95, .52, 16, Math.PI / 2);
    for (const [z, a] of [[.74, .5], [-.62, .9]]) b.add(new THREE.TorusGeometry(.35, .045, 6, 14, 1.9).rotateZ(a).rotateY(-Math.PI / 2), col, 0, .31, z); for (const x of [-.34, .34]) b.beam('#22262c', [x * .8, 1.08, .34], [x, 1.24, .32], .008).box('#22262c', .1, .07, .02, x, 1.26, .32);
    lights(b, .035, .95, .57, -.94); g.add(b.mesh()); g.crew = [[0, 1, -.2, 'drive', 1], [0, 1.03, -.6, '', 1]]; g.w = wheels(g, .31, .1, [[0, .74], [0, -.62]], true); g.len = 2; return g;
  },
  truck() { const g = new THREE.Group(), b = new Batch('metal'); b.slab('#e8a020', [[3.3, .7], [3.32, 1.5], [3.14, 2.4], [1.75, 2.45], [1.72, .7]], 2.2, 0, 0, 0, .1).use('glass').box('#2a3a46', 1.86, .62, .04, 0, 1.96, 3.25, -.2).box('#2a3a46', 2.22, .5, .8, 0, 1.95, 2.45).use('metal').box('#e6ebf0', 1.5, .5, .06, 0, 1.2, 3.34).box('#22262c', 2.3, .24, .2, 0, .72, 3.36).slab('#c4161c', [[3.5, 2.5], [3.3, 2.75], [1.7, 2.72], [1.7, 2.42], [3.3, 2.42]], 2.34, 0, 0, 0, .06).box('#22262c', 1.2, .3, 6, 0, .75, 0).box('#1c5fc0', 2.3, .25, 4.6, 0, 1.05, -.8).box('#c4161c', 2.3, 1.3, .1, 0, 1.8, -3.08); for (const x of [-1.12, 1.12]) for (let i = 0; i < 6; i++) b.box(['#ffd23f', '#e2374f', '#39b36a'][i % 3], .08, 1.3, .7, x, 1.8, 1.1 - i * .78); b.use('leaf').add(ball(1, .7, 2.1), '#b89a58', 0, 2.2, -.8); lights(b, .8, 1.05, 3.28, -3.16); const s = sign(['HORN OK PLEASE'], 2.1, .5, '#ffd23f', '#c4161c', 0, 1.9, -3.16); s.rotation.y = Math.PI; g.add(b.mesh(), s, sign(['KANPUR KA RAJA'], 1.9, .3, '#1b7f3c', '#fff', 0, 2.57, 3.52)); g.w = wheels(g, .5, .3, [[-.95, 2.4], [.95, 2.4], [-.95, -1.6], [.95, -1.6], [-.95, -2.5], [.95, -2.5]]); g.len = 6.8; return g; },
  bus() {
    const g = new THREE.Group(), b = new Batch('metal'); b.slab('#e2503f', [[4.3, .5], [4.36, 1.5], [4.3, 1.72], [-4.3, 1.72], [-4.34, .5]], 2.44, 0, 0, 0, .1).slab('#f4f1e6', [[4.12, 2.5], [4.0, 2.95], [3.7, 3.06], [-4.1, 3.06], [-4.3, 2.9], [-4.3, 2.5]], 2.4, 0, 0, 0, .14).box('#ffd23f', 2.46, .1, 8.5, 0, 1.5, 0).use('glass').box('#20303c', 2.3, .86, 8.3, 0, 2.1, -.05).box('#7fa6b8', 2.16, .9, .03, 0, 2.08, 4.2, -.12).use('metal');
    for (let i = 0; i < 8; i++) for (const x of [-1.16, 1.16]) b.box('#f4f1e6', .1, .9, .1, x, 2.1, -4.1 + i * 1.16); for (const x of [-1.38, 1.38]) b.beam('#22262c', [x * .85, 2.6, 4.2], [x, 2.3, 4.42], .02).box('#22262c', .16, .36, .06, x, 2.15, 4.44); b.box('#22262c', 2.3, .22, .16, 0, .56, 4.34).box('#22262c', 2.3, .22, .16, 0, .56, -4.34).box('#9c2f22', .03, 1.7, .9, -1.23, 1.5, 3.1); for (const z of [2.7, -2.6]) for (const x of [-1.2, 1.2]) b.add(new THREE.TorusGeometry(.56, .05, 6, 18, Math.PI).rotateY(Math.PI / 2), '#22262c', x, .5, z);
    lights(b, .9, .95, 4.4, -4.36); g.add(b.mesh(), sign(['CITY BUS  GOL CHAURAHA'], 1.9, .3, '#111', '#ffd23f', 0, 2.76, 4.22)); g.w = wheels(g, .48, .3, [[-1, 2.7], [1, 2.7], [-1, -2.6], [1, -2.6]]); g.len = 9; return g;
  },
};
const helmet = c => new Batch('metal').add(new THREE.SphereGeometry(.145, 18, 12, 0, 6.2832, 0, 1.9).scale(1, 1.05, 1.15), c, 0, .13, .005).use('glass').add(new THREE.SphereGeometry(.149, 14, 8, .5, 2.14, 1.15, .6).scale(1, 1.05, 1.15), '#20303c', 0, .13, .008).mesh();
// Real people on the seats: driver first.
function board(m, i, few, COL) {
  m.crew?.forEach(([x, y, z, job, bike], q) => { if (few && q > 1) return; const p = new Person(CROWD[(i * 5 + q * 3 + 1) % CROWD.length]); p.pose = 'sit'; p.sit = bike ? 'bike' : ''; p.wheel = job === 'drive'; if (bike && job) p.b.head.add(helmet(COL[(i + 2) % 5])); for (let n = 0; n < 30; n++) p.update(.05, i + n * .05); p.root.position.set(x, y - .92, z); p.detail(few ? 2 : 1); m.add(p.root); });
}

export function buildTraffic(scene, few) {
  const COL = ['#d8232f', '#f4f4f4', '#2b2f35', '#1c5fc0', '#c9d1da'], all = [], KINDS = few ? ['tempo', 'car', 'bike', 'tempo', 'truck', 'bike'] : ['tempo', 'bike', 'car', 'truck', 'tempo', 'bike', 'bus', 'car', 'tempo', 'bike', 'car', 'tempo'];
  KINDS.forEach((k, i) => { const m = MAKE[k](k === 'tempo' ? '#ffd23f' : COL[i % 5]); board(m, i, few, COL); const dir = i % 2 ? 1 : -1, slow = /tempo|bike/.test(k); scene.add(m); all.push({ m, dir, x: -150 + (i / KINDS.length) * 300, z: dir > 0 ? (slow ? 74 : 77.6) : (slow ? 86 : 82.4), top: { tempo: 7, bike: 10, car: 11, truck: 7.5, bus: 8 }[k], v: 6, honk: Math.random() * 9, k }); });
  const C1 = new Beast('cow2', .95), C2 = new Beast('cow1', .95), c1 = C1.root, c2 = C2.root; scene.add(c1, c2); let at = { x: 11, z: 60 }; for (const [x, z] of [[11, 60], [-24, 62], [18, 58], [-10, 64]]) if (!blocked(x, z, 1.9)) { at = { x, z }; break; } c2.position.set(at.x, 0, at.z); c2.rotation.y = .8; circles.push({ x: at.x, z: at.z, r: .95, rz: .95, h: 1.4 });
  const walk = { x: -14, z: 90, go: -1, rest: 12 };
  return { cow: at, step(dt, time, cam, sfx) {
    const near = cam.z > -20; for (const o of all) o.m.visible = near; c1.visible = c2.visible = near; if (!near) return; C2.update(dt, time, 'graze');
    if (walk.rest > 0) walk.rest -= dt; else { walk.z += walk.go * dt * .85; if (walk.z < 71.4 && walk.go < 0 || walk.z > 90 && walk.go > 0) { walk.go *= -1; walk.rest = 14 + Math.random() * 14; } if (Math.abs(walk.z - 80) < .02 && !walk.sat) { walk.sat = true; walk.rest = 7; } if (walk.rest > 0 && Math.abs(walk.z - 80) > 5) walk.sat = false; } // stops in the middle, of course
    c1.position.set(walk.x, -.05, walk.z); c1.rotation.y = walk.go < 0 ? Math.PI : 0; const moving = walk.rest <= 0; C1.speed = moving ? .85 : 0; C1.update(dt, time);
    for (const o of all) {
      let gap = 60; for (const q of all) if (q !== o && q.dir === o.dir && Math.abs(q.z - o.z) < 2) { const d = (q.x - o.x) * o.dir; if (d > 0) gap = Math.min(gap, d - (q.m.len + o.m.len) / 2); }
      const d = (walk.x - o.x) * o.dir - o.m.len / 2; let held = false; if (d > 0 && Math.abs(walk.z - o.z) < 2.6) { held = d < 14; gap = Math.min(gap, d - 1); }
      const to = Math.min(o.top, Math.max(0, (gap - 2) * .9)); o.v += Math.max(-9 * dt, Math.min(3 * dt, to - o.v)); if (o.v < .05 && to < .3) o.v = 0; o.x += o.v * o.dir * dt; if (o.x * o.dir > 160 && !all.some(q => q !== o && q.dir === o.dir && Math.abs(q.z - o.z) < 2 && Math.abs(q.x + 160 * o.dir) < 12)) o.x = -160 * o.dir;
      o.m.position.set(o.x, -.05, o.z); o.m.rotation.y = o.dir * Math.PI / 2; o.m.rotation.z = Math.sin(time * 9 + o.x) * .004 * o.v / 8; for (const w of o.m.w) w.rotation.x += o.v * dt / w.position.y;
      if ((o.honk -= dt * (o.v < 1 || held ? 5 : 1)) < 0) { o.honk = 5 + Math.random() * 12; if (Math.hypot(o.x - cam.x, o.z - cam.z) < 45) sfx(o.k === 'truck' || o.k === 'bus' ? 'pom' : 'pip'); }
    }
  }, all };
}
