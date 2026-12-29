import * as THREE from 'three';
import { Batch, sign, wayIn, stairs, edge, DECKS } from './world.js';
import { box, circle, rail } from './collide.js';
import { frames, place, speedAt, length, crest, N } from './track.js';
import { clamp } from './state.js';

const TAU = Math.PI * 2;
const seat = (parent, x, y, z, ry) => { const s = new THREE.Object3D(); s.position.set(x, y, z); s.rotation.y = ry; parent.add(s); return s; };

export const YARDS = [];
export function yard(scene, name, sub, x0, z0, x1, z1, gx) { // fence, entrance booth and name board; front faces +z
  const b = new Batch('metal'), side = (ax, az, bx, bz) => {
    rail(Math.min(ax, bx) - .12, Math.min(az, bz) - .12, Math.max(ax, bx) + .12, Math.max(az, bz) + .12);
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 1.6);
    for (let i = 0; i <= n; i++) b.box(i % 2 ? '#e8503a' : '#f7f1e0', .12, 1.2, .12, ax + (bx - ax) * i / n, .6, az + (bz - az) * i / n);
    for (const y of [.4, 1.1]) b.beam('#f2c230', [ax, y, az], [bx, y, bz], .045);
  };
  YARDS.push([x0, z0, x1, z1]); side(x0, z1, gx - 2.6, z1); side(gx + 2.6, z1, x1, z1); side(x0, z0, x1, z0); side(x0, z0, x0, z1); side(x1, z0, x1, z1);
  for (const s of [-1, 1]) { box(gx + s * 2.6 - .2, z1 - .2, gx + s * 2.6 + .2, z1 + .2, 4); b.box('#2b6cb0', .3, 4.4, .3, gx + s * 2.6, 2.2, z1); }
  wayIn(scene, gx, z1, false, 4); scene.add(b.mesh(), sign(sub ? [name, sub] : [name], 5.6, 1.5, '#0b3d91', '#ffffff', gx, 3.8, z1 + .2));
}

export function buildRides(scene) {
  const rides = [];

  { // giant wheel
    const X = -38, Z = -58, Y = 17, R = 14, M = 12, rotor = new THREE.Group(), b = new Batch('metal'), r = new Batch('metal');
    yard(scene, 'AMPHIDO EYE', 'GIANT WHEEL', -55, -64, -21, -52, X);
    rotor.position.set(X, Y, Z); scene.add(rotor);
    for (const z of [-1.9, 1.9]) for (const x of [-7, 7]) b.beam('#e9edf2', [X, Y, Z + z], [X + x, 0, Z + z * 1.5], .28), circle(X + x, Z + z * 1.5, .4, 3);
    b.beam('#c8503a', [X, Y, Z - 2.2], [X, Y, Z + 2.2], .55); scene.add(b.mesh());
    for (const z of [-1.2, 1.2]) {
      r.add(new THREE.TorusGeometry(R, .13, 8, 72), '#e9edf2', 0, 0, z).add(new THREE.TorusGeometry(R * .55, .09, 8, 48), '#e9edf2', 0, 0, z);
      for (let i = 0; i < M; i++) { const a = i / M * TAU; r.beam('#f4f6f8', [0, 0, z], [Math.cos(a) * R, Math.sin(a) * R, z], .06); }
      for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; r.add(new THREE.SphereGeometry(.13, 6, 5), ['#fff6c8', '#ff9ac0', '#9af0ff'][i % 3], Math.cos(a) * (R + .15), Math.sin(a) * (R + .15), z); }
    }
    for (let i = 0; i < M; i++) { const a = i / M * TAU; r.beam('#8a93a0', [Math.cos(a) * R, Math.sin(a) * R, -1.2], [Math.cos(a) * R, Math.sin(a) * R, 1.2], .07); }
    rotor.add(r.mesh());
    const cabins = [], by = [];
    for (let i = 0; i < M; i++) {
      const c = new THREE.Group(), g = new Batch('metal'), col = ['#d8232f', '#f2b90f', '#1c62c4'][i % 3];
      g.box('#e8edf2', 2.1, .1, 1.5, 0, -2.2, 0).slab(col, [[-.72, -2.3], [-.8, -1.35], [-.7, -1.35], [-.62, -2.2]], 2.2, 0, 0, 0, .03).slab(col, [[.72, -2.3], [.8, -1.72], [.7, -1.72], [.62, -2.2]], 2.2, 0, 0, 0, .03);
      for (const x of [-1.06, 1.06]) g.slab(col, [[.72, -2.3], [.8, -1.72], [.3, -1.62], [-.35, -1.42], [-.8, -1.35], [-.72, -2.3]], .08, x, 0, 0, .03).add(new THREE.SphereGeometry(.17, 18, 12).scale(.2, 1, 1), '#ffd23f', x * 1.05, -1.9, 0);
      g.slab('#5a4632', [[.02, -1.82], [.02, -1.73], [-.44, -1.73], [-.62, -1.2], [-.69, -1.2], [-.56, -1.82]], 1.96, 0, 0, 0, .025).add(new THREE.ConeGeometry(1.45, .55, 16, 1).scale(1, 1, .78), col, 0, -.02, 0).add(new THREE.SphereGeometry(.1, 14, 10), '#ffd23f', 0, .27, 0); for (let k = 0; k < 16; k++) { const A = k / 16 * TAU; g.add(new THREE.SphereGeometry(.17, 10, 6, 0, TAU, 1.57, 1.57).scale(1, .9, .35), k % 2 ? '#fff' : '#ffd23f', Math.sin(A) * 1.42, -.29, Math.cos(A) * 1.11, 0, A); }
      for (const x of [-1, 1]) g.cyl('#f4f6f8', .035, .035, 2.1, x, -1.2, -.7, 10).cyl('#f4f6f8', .035, .035, 2.1, x, -1.2, .7, 10); g.beam('#f4f6f8', [-1.05, -1.35, .72], [1.05, -1.35, .72], .035);
      c.add(g.mesh()); rotor.add(c); cabins.push(c); by.push([seat(c, .48, -1.6, -.4, 0), seat(c, -.48, -1.6, -.4, 0)]);
    }
    const ride = { id: 'wheel', name: 'AMPHIDO EYE', door: new THREE.Vector3(X, 0, Z + 7.4), view: new THREE.Vector3(X + 9, 12, Z + 31), rot: 0, w: 0, hold: 0, stuck: false,
      seats: [...by[0], ...by[1], ...by[11], ...by.slice(2, 11).flat()],
      start() { this.rot = 0; this.w = 0; this.hold = 0; },
      update(dt, player) {
        this.stuck = player && this.rot > Math.PI - .08 && this.hold < 7;
        if (this.stuck) this.hold += dt;
        const left = TAU - this.rot, want = this.stuck ? 0 : player ? Math.min(.17, left * .6 + .01) : .12;
        this.w += (want - this.w) * (1 - Math.exp(-dt * 2)); this.rot += this.w * dt;
        rotor.rotation.z = this.rot;
        cabins.forEach((c, i) => { const a = i / M * TAU - Math.PI / 2; c.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); c.rotation.z = -this.rot + Math.sin(this.rot * 6 + i) * .03; });
        this.thrill = .1 + .4 * (1 - Math.cos(this.rot)) / 2 + (this.stuck ? .25 : 0); this.spin = .12; this.wind = .25; this.moment = this.stuck ? 'stuck' : this.rot > 1.6 && this.rot < 2.8 ? 'ride_wheel' : null;
        if (player) return this.rot >= TAU - .012;
        this.rot %= TAU;
      } };
    rides.push(ride);
  }

  { // pirate ship
    const X = -38, Z = -30, Y = 13.4, LEN = 10.6, b = new Batch('metal'), s = new Batch('metal'), swing = new THREE.Group();
    yard(scene, 'COLUMBUS', '', -56.5, -36, -19.5, -24, X);
    for (const z of [-2.7, 2.7]) for (const x of [-6.5, 6.5]) b.beam('#f0b429', [X, Y, Z + z], [X + x, 0, Z + z * 1.25], .3), circle(X + x, Z + z * 1.25, .45, 3);
    b.beam('#7a2e1d', [X, Y, Z - 3], [X, Y, Z + 3], .4).box('#8a7a68', 12, .35, 5, X, .18, Z); scene.add(b.mesh());
    swing.position.set(X, Y, Z); scene.add(swing);
    const sh = new THREE.Shape(); sh.moveTo(-5.4, 2.1); sh.quadraticCurveTo(-4, -1.3, 0, -1.3); sh.quadraticCurveTo(4, -1.3, 5.4, 2.1); sh.lineTo(4.6, 1.2); sh.quadraticCurveTo(3, 0, 0, 0); sh.quadraticCurveTo(-3, 0, -4.6, 1.2);
    s.use('wood').add(new THREE.ExtrudeGeometry(sh, { depth: 2.8, bevelEnabled: false, curveSegments: 20 }), '#d08a5a', 0, -LEN, -1.4).use('metal');
    for (const z of [-1.45, 1.45]) {
      for (let i = -9; i <= 9; i++) { const x = i * .5; s.box(i % 2 ? '#e0a030' : '#b8322a', .5, .75, .1, x, -LEN + .05 * x * x + .3, z, 0, 0, Math.atan(.1 * x)); }
      for (const x of [-2.6, 2.6]) s.beam('#d9dde2', [0, 0, z], [x, -LEN + .4, z], .12);
    }
    for (const k of [-1, 1]) s.beam('#e0a030', [k * 5.2, -LEN + 1.9, 0], [k * 6.1, -LEN + 3.4, 0], .16).add(new THREE.SphereGeometry(.34, 12, 8), '#ffd23f', k * 6.1, -LEN + 3.5, 0);
    const seats = [];
    for (const x of [3.6, 2.5, 1.4, -3.6, -2.5, -1.4]) {
      const y = -LEN + .05 * x * x + .5, d = Math.sign(x); s.box('#22344f', .45, .12, 2.5, x + d * .05, y - .14, 0).box('#22344f', .1, .7, 2.5, x + d * .3, y + .2, 0).beam('#cfd4da', [x - d * .42, y + .22, -1.3], [x - d * .42, y + .22, 1.3], .035);
      for (const z of [.6, -.6]) seats.push(seat(swing, x, y, z, -d * Math.PI / 2));
    }
    swing.add(s.mesh());
    rides.push({ id: 'ship', name: 'COLUMBUS', door: new THREE.Vector3(X, 0, Z + 7.4), view: new THREE.Vector3(X + 6, 7, Z + 27), t: 0, seats, start() { this.t = 0; },
      update(dt, player) {
        this.t += dt; const T = 36, w = 1.2, env = clamp(this.t / 14) * clamp((T - this.t) / 7), A = 1.12 * env * env * (3 - 2 * env);
        swing.rotation.z = A * Math.sin(w * this.t); const v = Math.abs(Math.cos(w * this.t));
        this.thrill = .15 + .8 * A / 1.12; this.spin = A / 1.12 * (.45 + .45 * v); this.wind = A * v * .8; this.moment = A > .7 ? 'ride_ship' : null;
        if (this.t > T) { if (player) return true; if (this.t > T + 8) this.t = 0; }
      } });
  }

  { // roller coaster
    const DX = -14, DZ = -72, at = new THREE.Group(); at.position.set(DX, 0, DZ); scene.add(at);
    yard(scene, 'ROLLER COASTER', '', -54 + DX, -97 + DZ, 52 + DX, -39 + DZ, -4 + DX);
    const rails = new THREE.Group(), b = new Batch('metal'), off = (sx, sy) => new THREE.CatmullRomCurve3(frames.filter((_, i) => i % 3 === 0).map(f => f.p.clone().addScaledVector(f.side, sx).addScaledVector(f.up, sy)), true);
    const tube = (c, r, col) => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, 600, r, 6, true), new THREE.MeshStandardMaterial({ color: col, roughness: .45, metalness: .2 })); m.castShadow = true; rails.add(m); };
    tube(off(.55, 0), .07, '#ff5a36'); tube(off(-.55, 0), .07, '#ff5a36'); tube(off(0, -.4), .14, '#1f5fa8');
    const n = Math.round(length / 1.3), ties = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, .08, .14), new THREE.MeshStandardMaterial({ color: '#f1efe8' }), n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { place(o, i / n); o.translateY(-.12); o.updateMatrix(); ties.setMatrixAt(i, o.matrix); }
    at.add(rails, ties);
    for (let i = 0; i < N; i += 14) { // columns, only where they do not cut through another piece of track
      const f = frames[i], p = f.p; if (f.up.y < .75 || p.y < 1.8) continue;
      if (frames.some(g => g.p.y < p.y - 1.5 && Math.hypot(g.p.x - p.x, g.p.z - p.z) < 2.2)) continue;
      b.beam('#e6e9ee', [p.x, 0, p.z], [p.x - f.up.x * .5, p.y - .5, p.z - f.up.z * .5], .15); b.cyl('#9a958a', .45, .5, .3, p.x, .15, p.z, 10); circle(p.x + DX, p.z + DZ, .35, 3);
    }
    for (let i = 0; i < N; i += 5) { const p = frames[i].p; if (p.y < 1.9 && p.z < -43) circle(p.x + DX, p.z + DZ, .9, 1); } // low track: walk round it
    box(-18 + DX, -42.9 + DZ, 6 + DX, -42.7 + DZ, 1.2); DECKS.push({ x0: -18 + DX, x1: 6 + DX, z0: -42.8 + DZ, z1: -40.35 + DZ, h: 1.5 }); { const q = new Batch('metal'); stairs(q, -6 + DX, -40.4 + DZ, -2 + DX, -39 + DZ, 1.5, '#cdbfa6'); edge(q, -18 + DX, -40.35 + DZ, -6 + DX, -40.35 + DZ, 1.5); edge(q, -2 + DX, -40.35 + DZ, 6 + DX, -40.35 + DZ, 1.5); edge(q, -18 + DX, -40.35 + DZ, -18 + DX, -42.8 + DZ, 1.5); edge(q, 6 + DX, -40.35 + DZ, 6 + DX, -42.8 + DZ, 1.5); scene.add(q.mesh()); }
    b.box('#cdbfa6', 24, 1.5, 2.6, -6, .75, -41.6).box('#c8503a', 25, .3, 7, -6, 6.4, -43); // platform and roof
    for (const x of [-17.5, -6, 5.5]) b.cyl('#f0e4c8', .18, .18, 6.4, x, 3.2, -40.6).cyl('#f0e4c8', .18, .18, 6.4, x, 3.2, -46.2);
    at.add(b.mesh());
    const cars = [], seats = [];
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Group(), g = new Batch('metal');
      g.box('#22262c', 1.3, .16, 2.2, 0, .3, 0); for (const x of [-.72, .72]) g.slab('#d81e4a', [[1.12, .24], [1.16, .72], [.9, .86], [.25, .72], [-.3, .82], [-.8, 1.18], [-1.1, 1.14], [-1.12, .24]], .13, x, 0, 0, .05).slab('#ffd23f', [[1.05, .42], [1.05, .5], [.2, .46], [-1.05, .62], [-1.05, .5], [.2, .36]], .15, x, 0, 0, .01); g.slab('#d81e4a', [[1.16, .24], [1.16, .74], [1, .84], [.86, .3]], 1.4, 0, 0, 0, .05);
      for (const x of [-.36, .36]) g.slab('#1b2230', [[-.05, .62], [-.03, .74], [-.5, .74], [-.62, 1.2], [-.7, 1.62], [-.84, 1.6], [-.8, 1.1], [-.7, .62]], .6, x, 0, 0, .05).add(new THREE.TorusGeometry(.2, .035, 8, 18, Math.PI), '#ffd23f', x, 1.04, .12); g.beam('#e8edf2', [-.66, 1.04, .16], [.66, 1.04, .16], .04);
      for (const x of [-.55, .55]) for (const z of [-.8, .8]) g.cyl('#c9d1da', .11, .11, .1, x, .13, z, 16, 0, 0, Math.PI / 2);
      if (!i) g.slab('#ffd23f', [[1.1, .24], [1.9, .3], [2.02, .42], [1.7, .72], [1.1, .86]], 1.36, 0, 0, 0, .12).use('glow').add(new THREE.SphereGeometry(.1, 14, 10), '#fff4c8', .42, .5, 1.86).add(new THREE.SphereGeometry(.1, 14, 10), '#fff4c8', -.42, .5, 1.86).use('metal');
      c.add(g.mesh()); at.add(c); cars.push(c); seats.push(seat(c, .36, .84, -.34, 0), seat(c, -.36, .84, -.34, 0));
    }
    const S = .03;
    rides.push({ id: 'coaster', name: 'ROLLER COASTER', door: new THREE.Vector3(-4 + DX, 0, -37.6 + DZ), top: new THREE.Vector3(-4 + DX, 1.5, -41.6 + DZ), view: new THREE.Vector3(-4 + DX, 14, -34 + DZ), u: S, v: 0, wait: 0, seats, start() { this.u = S; this.v = 0; },
      update(dt, player) {
        const left = Math.max(0, 1 + S - this.u) * length, mid = this.u - 3.9 / length;
        const want = Math.min(speedAt(mid % 1), Math.sqrt(5 * left) + .15);
        this.v += (want - this.v) * (1 - Math.exp(-dt * (want < this.v ? 5 : 2.5))); this.u = Math.min(1 + S, this.u + this.v * dt / length);
        cars.forEach((c, i) => place(c, this.u - i * 2.6 / length));
        const k = clamp(this.v / 17), lift = this.u > .14 && this.u < crest; this.lift = lift;
        this.thrill = lift ? .55 : .15 + .85 * k; this.spin = lift ? .1 : .15 + .75 * k; this.wind = k; this.moment = lift ? 'ride_lift' : this.u > crest + .03 && this.u < .9 ? 'ride_drop' : null;
        if (left < .05) { if (player) return true; if ((this.wait += dt) > 9) { this.wait = 0; this.start(); } }
      } });
  }
  return rides;
}
