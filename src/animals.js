// Animals: Microsoft Rocketbox models prepared by tools/animals.py, one skinned mesh each with 12 joints. Face +z, feet at y = 0.
import * as THREE from 'three';
import { shrink } from './state.js';

const NAMES = ['body', 'neck', 'head', 'tail', 'a1L', 'a2L', 'a1R', 'a2R', 'b1L', 'b2L', 'b1R', 'b2R'], PARENT = [-1, 0, 1, 0, 0, 4, 0, 6, 0, 8, 0, 10], models = {};
export async function loadAnimals() {
  const get = async (f, kind) => { const r = await fetch('./assets/animals/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r[kind](); }, tex = new THREE.TextureLoader();
  await Promise.all(Object.entries(await get('animals.json', 'json')).map(async ([name, d]) => {
    const [bin, map] = await Promise.all([get(name + '.bin', 'arrayBuffer'), tex.loadAsync(`./assets/animals/${name}.webp`)]), g = new THREE.BufferGeometry(), v = d.v; let at = 0; const take = (T, n) => { const a = new T(bin, at, n); at += a.byteLength; return a; };
    const p = take(Int16Array, v * 4), xyz = new Float32Array(v * 3); for (let k = 0; k < v; k++) for (let c = 0; c < 3; c++) xyz[k * 3 + c] = p[k * 4 + c] / 10000;
    g.setAttribute('position', new THREE.BufferAttribute(xyz, 3)); g.setAttribute('uv', new THREE.BufferAttribute(take(Uint16Array, v * 2), 2, true)); g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, v * 4), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, v * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, v * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(take(Uint16Array, d.i), 1));
    shrink(map); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; models[name] = { g, joints: d.joints.map(j => new THREE.Vector3(...j)), mat: new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#fff', emissiveIntensity: .12, roughness: .85, alphaTest: .4, side: THREE.DoubleSide }) };
  }));
}
export class Beast {
  constructor(name, scale = 1) {
    const m = models[name], bones = NAMES.map(() => new THREE.Bone()); this.name = name; this.root = new THREE.Group(); this.phase = Math.random() * 6; this.speed = 0; this.size = m.joints[4].y || m.joints[8].y; // leg length sets the pace
    PARENT.forEach((p, i) => { bones[i].position.copy(m.joints[i]); if (p >= 0) { bones[i].position.sub(m.joints[p]); bones[p].add(bones[i]); } }); this.b = Object.fromEntries(NAMES.map((n, i) => [n, bones[i]]));
    this.mesh = new THREE.SkinnedMesh(m.g, m.mat); this.mesh.add(bones[0]); this.mesh.bind(new THREE.Skeleton(bones, m.joints.map(j => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z))), new THREE.Matrix4()); this.mesh.castShadow = true; this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, this.size, 0), this.size * 2.2); this.root.add(this.mesh); this.root.scale.setScalar(scale); this.scale = scale;
  }
  get pos() { return this.root.position; }
  // mode: 'stand', 'graze', 'gallop', 'swim'
  update(dt, time, mode = 'stand') {
    const b = this.b, k = 1 - Math.exp(-dt * 8), t = time + this.phase, to = (o, x, y = 0, z = 0) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; }, v = this.speed / this.scale, bird = !this.b.a1L.position.lengthSq();
    this.walk = (this.walk || 0) + dt * v / this.size * 2.1; const m = Math.min(1, v / (this.size * .8)), run = Math.min(1, Math.max(0, v / this.size - 2.4) / 3), a = (.36 + run * .3) * m, w = this.walk;
    const leg = (up, lo, ph, back) => { const s = Math.sin(w + ph), c = Math.cos(w + ph); to(up, -s * a); to(lo, (back ? -1 : 1) * Math.max(0, c) * (.75 + run * .5) * m); };
    if (mode === 'gallop') { to(b.a1L, -.75); to(b.a2L, 1.1); to(b.a1R, -.45); to(b.a2R, .75); to(b.b1L, .5); to(b.b2L, -.35); to(b.b1R, .3); to(b.b2R, -.2); to(b.neck, .12); to(b.tail, -.5); return; }
    if (mode === 'swim') { to(b.neck, Math.sin(t * 1.3) * .06, Math.sin(t * .5) * .3); to(b.tail, 0, Math.sin(t * 6) * .25); return; }
    if (bird) { leg(b.b1L, b.b2L, 0, 1); leg(b.b1R, b.b2R, Math.PI, 1); } else { leg(b.a1L, b.a2L, 0); leg(b.a1R, b.a2R, Math.PI); leg(b.b1L, b.b2L, run > .5 ? 2.6 : Math.PI, 1); leg(b.b1R, b.b2R, run > .5 ? 3.6 : 0, 1); }
    const eat = mode === 'graze' && Math.sin(t * .35) > -.3; if (bird) { const peck = mode === 'graze' && Math.sin(t * 1.1) > .2; to(b.neck, peck ? .9 + Math.sin(t * 11) * .25 : Math.sin(w * 2) * .16 * m); to(b.head, peck ? .3 : -Math.sin(w * 2) * .16 * m, m ? 0 : Math.sin(t * .9) * .6); }
    else { to(b.neck, eat ? .95 : Math.sin(w * 2) * .05 * m, eat ? Math.sin(t * .6) * .15 : Math.sin(t * .45) * .3 * (1 - m)); to(b.head, eat ? .35 + Math.sin(t * 5) * .05 : 0, 0, this.name === 'dog' ? Math.sin(t * .7) * .1 : 0); }
    to(b.tail, 0, this.wag ? Math.sin(t * 16) * .7 : Math.sin(t * 2.2) * .35, 0); b.body.position.y = Math.abs(Math.sin(w)) * .03 * this.size * m;
  }
}
// One frozen pose as a plain mesh, cheap to copy many times.
export function statue(name, mode = 'stand') {
  const p = new Beast(name); p.update(9, 0, mode); p.root.updateMatrixWorld(true); const g = p.mesh.geometry.clone(), v = new THREE.Vector3(), at = g.attributes.position; for (let i = 0; i < at.count; i++) { p.mesh.getVertexPosition(i, v); at.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.deleteAttribute('normal'); g.computeVertexNormals(); const m = new THREE.Mesh(g, models[name].mat); m.castShadow = m.receiveShadow = true; return m;
}
// Who lives in the park: two dogs who make friends, goats by the car park, ducks and geese on the lake, a camel at Egypt, and a rooster with a sense of occasion.
export function buildAnimals(scene, spots, LAKES, { g, me, settle, clearPath, blocked, circles, audio, toast, score, few }) {
  const put = (n, x, z, k, yaw = 0) => { const a = new Beast(n, k); a.pos.set(x, 0, z); a.yaw = a.root.rotation.y = yaw; scene.add(a.root); return a; }, near = (p, lo, hi) => { const l = spots.filter(n => { const d = Math.hypot(n.x - p.x, n.z - p.z); return d > lo && d < hi && clearPath(p, n, .3); }); return l[Math.random() * l.length | 0]; };
  const open = (x, z, r) => { for (let d = 0; d < 9; d += .8) for (let a = 0; a < 6.28; a += .6) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (!blocked(X, Z, r)) return [X, Z]; } return [x, z]; };
  const turn = (a, to, dt, k = 6) => { const d = Math.atan2(Math.sin(to - a.yaw), Math.cos(to - a.yaw)); a.yaw += d * (1 - Math.exp(-dt * k)); a.root.rotation.y = a.yaw; }, go = (a, x, z, v, dt) => { const dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz); a.speed += ((d < .15 ? 0 : v) - a.speed) * (1 - Math.exp(-dt * 6)); if (d < .15) return true; turn(a, Math.atan2(dx, dz), dt); const s = Math.min(d, a.speed * dt); a.pos.x += dx / d * s; a.pos.z += dz / d * s; settle(a, .22); return false; };
  const dogs = [.25, .7].map(k => { const s = spots[spots.length * k | 0], a = put('dog', s.x, s.z, 1.05); a.wait = 1; a.love = 0; return a; });
  const [cx, cz] = open(-58, -25.5, 1.5), camel = put('camel', cx, cz, 1, .7); circles.push({ x: cx, z: cz, r: .8, rz: 1.2, h: 2 });
  const goats = [[-20, 52], [-22.5, 53.5], [24, 58]].slice(0, few ? 1 : 3).map(([x, z], i) => { const [X, Z] = open(x, z, .7), a = put('goat', X, Z, .85 - i * .08, i * 2); circles.push({ x: X, z: Z, r: .35, rz: .35, h: .9 }); return a; });
  const [lx, lz, lr, lrz] = LAKES[1], flock = Array.from({ length: few ? 4 : 9 }, (_, i) => { const a = put(i % 3 === 2 ? 'goose' : 'duck', lx, lz, i % 3 === 2 ? 1 : 1.15); a.i = i; return a; });
  const cock = put('rooster', 17, 56, 1.1); cock.wait = 0; cock.crow = 6; let home = { x: 17, z: 56 }; { const [x, z] = open(17, 56, .4); cock.pos.set(x, 0, z); home = { x, z }; }
  return { dogs, camel, goats, flock, cock, step(dt, time, cam) {
    const seen = (a, d) => { const v = Math.hypot(a.pos.x - cam.x, a.pos.z - cam.z) < d; a.root.visible = v; return v; };
    for (const a of dogs) { // comes to say hello, trots along for a while, then has other business
      const d = Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z); a.love -= dt; a.wag = false;
      if (d > 70) { const n = near(me.pos, 22, 40) || spots[0]; a.pos.set(n.x, 0, n.z); a.to = null; }
      if (g.mode === 'walk' && !g.water && d < 9 && a.love < -25 && clearPath(a.pos, me.pos, .2)) { a.love = 16; audio.sfx('bark'); if (!g.dogMet) { g.dogMet = true; toast('Sheru likes you. He will walk with you'); score(10, 'New friend'); } }
      if (a.love > 0 && d < 24 && g.mode === 'walk') { a.wag = true; if (d > 1.7) go(a, me.pos.x, me.pos.z, d > 5 ? 6.5 : Math.max(1.6, me.speed || 0), dt); else { a.speed *= 1 - Math.min(1, dt * 8); turn(a, Math.atan2(me.pos.x - a.pos.x, me.pos.z - a.pos.z), dt); } }
      else if (a.to) { if (go(a, a.to.x, a.to.z, 1.5, dt)) { a.to = null; a.wait = 2 + Math.random() * 7; } } else { a.speed = 0; if ((a.wait -= dt) < 0) a.to = near(a.pos, 3, 12); }
      if (seen(a, 60)) a.update(dt, time, a.speed < .1 && !a.wag && a.wait > 3 ? 'graze' : 'stand');
    }
    if (seen(camel, 90)) camel.update(dt, time); for (const a of goats) if (seen(a, 60)) a.update(dt, time, 'graze');
    for (const a of flock) { const q = time * .05 + a.i * .7, k = .8 + .08 * Math.sin(time * .07 + a.i * 1.9), x = lx + Math.cos(q) * lr * k, z = lz + Math.sin(q) * lrz * k; turn(a, Math.atan2(x - a.pos.x, z - a.pos.z), dt, 2); a.pos.set(x, a.pos.y, z); a.pos.y = -.1 + Math.sin(time * 1.7 + a.i) * .012; if (seen(a, 70)) a.update(dt, time, 'swim'); }
    if (g.mode === 'murga') { // a real one comes to judge the copy
      if (!cock.guest) { cock.guest = true; const s = Math.sin(me.yaw + 1.5), c = Math.cos(me.yaw + 1.5); cock.pos.set(me.pos.x + s * 4, me.pos.y, me.pos.z + c * 4); cock.ok = null; settle(cock, .2); cock.crow = 2.2; }
      const f = me.yaw + .55, x = me.pos.x + Math.sin(f) * 1.15, z = me.pos.z + Math.cos(f) * 1.15; if (go(cock, x, z, 2.4, dt)) turn(cock, Math.atan2(me.pos.x - cock.pos.x, me.pos.z - cock.pos.z), dt);
    } else if (cock.guest) { if ((cock.stay = (cock.stay ?? 4) - dt) < 0) { cock.guest = false; cock.stay = undefined; cock.pos.set(home.x, 0, home.z); cock.to = null; } cock.speed = 0; }
    else if (cock.to) { if (go(cock, cock.to.x, cock.to.z, .7, dt)) { cock.to = null; cock.wait = 3 + Math.random() * 5; } } else { cock.speed = 0; if ((cock.wait -= dt) < 0) { const [x, z] = [home.x + Math.random() * 5 - 2.5, home.z + Math.random() * 5 - 2.5]; if (!blocked(x, z, .3)) cock.to = { x, z }; } }
    if ((cock.crow -= dt) < 0) { cock.crow = 22 + Math.random() * 25; if (Math.hypot(cock.pos.x - cam.x, cock.pos.z - cam.z) < 25) audio.sfx('cock'); }
    if (seen(cock, 45)) cock.update(dt, time, cock.speed < .1 ? 'graze' : 'stand');
  } };
}

const ball = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 18, 12).scale(x, y, z);
// A long-necked dinosaur or a tyrant lizard, drawn into a Batch: about 7 and 5 metres tall, feet at 0, facing +z.
export function drawDino(q, c, long) {
      const belly = '#e3d3a8', eye = (X, Y, Z, r) => { for (const m of [-1, 1]) q.add(ball(r), '#ffd23f', m * X, Y, Z).add(ball(r * .55, .5, 1, 1), '#111', m * (X + r * .72), Y, Z + r * .25); }, claws = (X, Z, w) => { for (const k of [-1, 0, 1]) q.add(new THREE.ConeGeometry(.07, .26, 8), '#efe6cf', X + k * w, .1, Z, Math.PI / 2); };
      if (long) {
        q.loft(c, [[0, 1.0, -6.4, .03], [0, 1.25, -5, .16], [0, 1.9, -3.4, .38], [0, 2.55, -1.9, .85, .8], [0, 2.75, -.2, 1.3, 1.15], [0, 2.95, 1.3, .98, 1], [0, 3.9, 2.35, .52, .58], [0, 5.3, 2.95, .36, .4], [0, 6.7, 3.35, .29, .32], [0, 7.5, 3.75, .3, .3], [0, 7.62, 4.25, .33, .3], [0, 7.42, 4.8, .24, .2], [0, 7.36, 5.02, .05]]).loft(belly, [[0, 2.2, -1.9, .3, .2], [0, 1.72, -.2, .85, .25], [0, 2.05, 1.3, .6, .25], [0, 3.2, 2.35, .25, .2]]); eye(.26, 7.75, 4.4, .075);
        for (const X of [-.82, .82]) for (const Z of [-1.25, 1.35]) { q.loft(c, [[X * .75, 3, Z, .42, .5], [X, 2, Z + .1, .42, .46], [X, 1.1, Z - .04, .29, .32], [X, .4, Z, .3, .34], [X, .04, Z + .08, .38, .44], [X, 0, Z + .08, .02]]); claws(X, Z + .5, .16); }
        for (let i = 0; i < 16; i++) { const k = i / 15; q.add(new THREE.ConeGeometry(.09, .28, 7), '#c9a05a', 0, k < .5 ? 3.95 - Math.abs(k - .28) * 2.6 : 4.3 + (k - .5) * 6, k < .5 ? -2.4 + k * 6.6 : 2.0 + (k - .5) * 1.75, k < .5 ? 0 : -1.1); }
      } else {
        q.loft(c, [[0, 1.75, -5.9, .03], [0, 1.95, -4.6, .2], [0, 2.3, -3.1, .42, .46], [0, 2.75, -1.6, .74, .8], [0, 2.95, -.3, .95, 1.05], [0, 3.35, .9, .82, .92], [0, 4.1, 1.5, .55, .66], [0, 4.62, 1.9, .55, .6], [0, 4.68, 2.5, .5, .42], [0, 4.5, 3.15, .36, .28], [0, 4.42, 3.42, .05]]).loft(c, [[0, 4.1, 1.75, .3, .15], [0, 3.92, 2.3, .4, .16], [0, 3.8, 2.95, .28, .12], [0, 3.82, 3.15, .04]]).loft('#8a2020', [[0, 4.22, 1.8, .3, .2], [0, 4.12, 2.4, .34, .16], [0, 4.05, 2.9, .2, .06]]).loft(belly, [[0, 2.05, -1.5, .3, .2], [0, 2.05, -.2, .6, .2], [0, 2.62, 1, .5, .22], [0, 3.55, 1.72, .28, .16]]); eye(.44, 4.92, 2.28, .1);
        for (const X of [-1, 1]) { for (let i = 0; i < 7; i++) q.add(new THREE.ConeGeometry(.045, .2, 7), '#fff8e6', X * (.42 - i * .028), 4.2 - i * .012, 2.3 + i * .14, Math.PI).add(new THREE.ConeGeometry(.04, .16, 7), '#fff8e6', X * (.36 - i * .03), 4.02 - i * .01, 2.32 + i * .115); q.loft(c, [[X * .5, 2.95, -.5, .42, .62], [X * .72, 2.25, .1, .42, .56], [X * .74, 1.5, .28, .27, .32], [X * .72, .85, -.32, .2, .22], [X * .72, .28, -.12, .2, .2], [X * .72, .12, .42, .32, .13], [X * .72, .08, .72, .04]]); claws(X * .72, .84, .2); q.loft(c, [[X * .6, 3.3, 1.2, .2], [X * .78, 2.85, 1.5, .14], [X * .66, 2.75, 1.95, .09], [X * .62, 2.62, 2.08, .02]]); }
        for (let i = 0; i < 15; i++) q.add(new THREE.ConeGeometry(.1, .3, 7), '#3a2a20', 0, [2.05, 2.25, 2.5, 2.85, 3.25, 3.62, 3.85, 3.98, 4.06, 4.28, 4.6, 4.92, 5.16, 5.22, 5.18][i], -4.9 + i * .47 - Math.max(0, i - 11) * .06, -.25);
        for (let i = 0; i < 9; i++) for (const X of [-1, 1]) q.add(ball(.16, .3, 1.7, .7), '#3a2a20', X * [.42, .6, .74, .86, .92, .9, .8, .66, .54][i], [2.5, 2.7, 2.95, 3.1, 3.25, 3.45, 3.7, 4, 4.3][i], -3 + i * .5, .3); }
}
