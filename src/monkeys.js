// Three monkeys with sharp eyes: hold food in the open and one of them will have it.
import * as THREE from 'three';
import { Batch } from './world.js';

const FUR = '#8a6a48', SKIN = '#d89a86', ball = (x, y, z) => new THREE.SphereGeometry(1, 14, 10).scale(x, y, z);
function model() {
  const g = new THREE.Group(), b = new Batch('plain').add(ball(.13, .14, .22), FUR, 0, .42, 0).add(ball(.1, .1, .1), FUR, 0, .6, .2).add(ball(.075, .08, .05), SKIN, 0, .59, .275).add(ball(.04, .03, .03), SKIN, 0, .565, .315).add(ball(.09, .07, .05), SKIN, 0, .42, -.21);
  for (const s of [-1, 1]) b.add(ball(.035, .04, .015), SKIN, s * .1, .62, .2).add(ball(.012, .014, .01), '#111', s * .03, .61, .32); g.add(b.mesh());
  g.legs = [[-.08, .13], [.08, .13], [-.08, -.13], [.08, -.13]].map(([x, z]) => { const l = new Batch('plain').cyl(FUR, .034, .026, .36, 0, -.18, 0, 8).add(ball(.034, .02, .055), SKIN, 0, -.36, .015).mesh(); l.position.set(x, .38, z); g.add(l); return l; });
  const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0, .1, -.16], [0, .34, -.24], [0, .5, -.16], [0, .56, -.24]].map(p => new THREE.Vector3(...p))); g.tail = new THREE.Mesh(new THREE.TubeGeometry(c, 14, .016, 6), new THREE.MeshStandardMaterial({ color: FUR, roughness: .9 })); g.tail.position.set(0, .45, -.18); g.add(g.tail);
  g.loot = new Batch('plain').add(new THREE.ConeGeometry(.06, .09, 3), '#c98a3a', 0, 0, 0).mesh(); g.loot.position.set(0, .5, .34); g.loot.visible = false; g.add(g.loot); g.traverse(o => { o.castShadow = true; }); return g;
}
export function buildMonkeys(scene, spots, { g, me, clearPath, settle, holding, drop, audio, say, toast, score, event }) {
  const all = [0, 1, 2].map(i => { const m = model(), s = spots[(spots.length * (.12 + i * .3)) | 0]; m.position.set(s.x, 0, s.z); scene.add(m); return { m, pos: m.position, to: null, wait: i, mode: 'idle', t: 0, yaw: 0 }; });
  const go = (a, x, z, v, dt) => { const dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz); if (d < .1) return true; a.pos.x += dx / d * Math.min(d, v * dt); a.pos.z += dz / d * Math.min(d, v * dt); a.yaw = Math.atan2(dx, dz); a.v = v; settle(a, .2); return d < .6; };
  const near = (p, lo, hi, far) => { const l = spots.filter(n => { const d = Math.hypot(n.x - p.x, n.z - p.z); return d > lo && d < hi && (!far || Math.hypot(n.x - me.pos.x, n.z - me.pos.z) > far) && clearPath(p, n, .25); }); return l[Math.random() * l.length | 0]; };
  return { all, step(dt, time) {
    for (const a of all) {
      a.v = 0; const d = a.pos.distanceTo(me.pos); a.t -= dt;
      if (a.mode === 'steal') { // straight for the food
        if (!holding() || g.mode !== 'walk' || a.t < 0 || d > 30) { a.mode = 'idle'; a.to = null; }
        else { go(a, me.pos.x, me.pos.z, 6.4, dt); if (d < .75) { drop(); a.mode = 'run'; a.t = 14; a.to = null; a.m.loot.visible = true; audio.sfx('monkey'); g.shake = .15; g.loot = a; toast('A monkey took your snack!'); say('monkey', null, true); } }
      } else if (a.mode === 'run') {
        if (!a.to || go(a, a.to.x, a.to.z, 4.9, dt)) a.to = near(a.pos, 5, 20, d + 1) || near(a.pos, 4, 24);
        if (d < .9 && a.t < 12.5) { a.mode = 'idle'; a.t = 25; a.m.loot.visible = false; g.money += 50; event('monkey'); audio.sfx('monkey'); score(40, 'Caught the monkey! ₹50 tip,'); } else if (a.t < 0) { a.mode = 'eat'; a.t = 6; }
      } else if (a.mode === 'eat') { if (a.t < 0) { a.mode = 'idle'; a.t = 20; a.m.loot.visible = false; } }
      else {
        if (holding() && a.t < 0 && g.mode === 'walk' && d < 17 && clearPath(a.pos, me.pos, .2)) { a.mode = 'steal'; a.t = 7; audio.sfx('monkey'); continue; }
        if (d > 65) { const n = near(me.pos, 24, 40) || spots[Math.random() * spots.length | 0]; a.pos.set(n.x, 0, n.z); a.to = null; }
        if (a.to) { if (go(a, a.to.x, a.to.z, d < 3 ? 4 : 1.7, dt)) { a.to = null; a.wait = 2 + Math.random() * 6; } } else if ((a.wait -= dt) < 0 || d < 1.8) a.to = near(a.pos, 3, 13);
      }
    }
    for (const a of all) { const sit = a.v < .1, k = sit ? 1 : 0, s = Math.sin(time * (6 + a.v * 2.4)); a.sit = (a.sit || 0) + (k - (a.sit || 0)) * (1 - Math.exp(-dt * 9)); a.m.rotation.set(-a.sit * .75, a.yaw, 0, 'YXZ'); a.m.position.y = sit ? -a.sit * .06 : Math.abs(s) * .05 * Math.min(1, a.v / 4); a.m.legs.forEach((l, i) => { l.rotation.x = sit ? (i < 2 ? .5 + (a.mode === 'eat' ? -1.6 + Math.sin(time * 9) * .15 : Math.max(0, Math.sin(time * 5 + i)) * .3 * (Math.sin(time * .7) > .3)) : -.75) : (i === 0 || i === 1 ? s : -s) * .85; }); a.m.tail.rotation.z = Math.sin(time * 2.4 + a.yaw) * .35; }
  } };
}
