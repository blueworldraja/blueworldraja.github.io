// Three monkeys with sharp eyes: hold food in the open and one of them will have it.
import * as THREE from 'three';
import { Batch } from './world.js';

const FUR = '#8a6a48', SKIN = '#d89a86', ball = (x, y, z) => new THREE.SphereGeometry(1, 14, 10).scale(x, y, z);
function model() {
  const g = new THREE.Group(), L = '#b8946a', b = new Batch('plain').loft(FUR, [[0, .4, -.24, .03], [0, .43, -.2, .1, .1], [0, .45, -.06, .115, .12], [0, .47, .1, .105, .115], [0, .54, .18, .07, .075], [0, .6, .2, .05]]).loft(L, [[0, .35, -.14, .05, .03], [0, .345, 0, .08, .03], [0, .38, .14, .06, .04]]).add(ball(.095, .1, .095), FUR, 0, .635, .215).add(ball(.07, .078, .045), SKIN, 0, .625, .275).add(ball(.045, .033, .045), SKIN, 0, .598, .312).add(ball(.03, .004, .012), '#7a4038', 0, .59, .352).add(ball(.08, .06, .03), '#d06a5a', 0, .42, -.235);
  for (const s of [-1, 1]) b.add(ball(.034, .042, .014), SKIN, s * .098, .64, .205).add(ball(.034, .02, .02), L, s * .03, .672, .295).add(ball(.015, .015, .01), '#3a2010', s * .029, .645, .316).add(ball(.005, .005, .004), '#fff', s * .026, .65, .326).add(ball(.045, .05, .04), L, s * .07, .605, .235); g.add(b.mesh());
  g.legs = [[-.08, .13], [.08, .13], [-.08, -.13], [.08, -.13]].map(([x, z], i) => { const h = i > 1, l = new Batch('plain').loft(FUR, h ? [[0, .06, 0, .05, .07], [0, -.08, .05, .048, .062], [0, -.17, .045, .032, .038], [0, -.28, -.04, .023, .026], [0, -.35, -.01, .022]] : [[0, .07, 0, .042, .052], [0, -.08, -.01, .036, .042], [0, -.18, -.02, .027, .03], [0, -.28, 0, .022, .025], [0, -.35, .01, .02]]).add(ball(.028, .016, .05), SKIN, 0, -.36, .03); for (const k of [-1, 0, 1]) l.add(ball(.008, .009, .024), SKIN, k * .016, -.363, .083); const o = l.mesh(); o.position.set(x, .38, z); g.add(o); return o; });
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
