// Holi any day: take a pichkari from the tub, spray people with colour. Water washes it off.
import * as THREE from 'three';
import { Batch, sign } from './world.js';
import { circles } from './collide.js';

const COLOURS = ['#ff2f92', '#ffd21a', '#2fd35c', '#2f8cff', '#ff7a1a', '#b14cff'], N = 150, HOLD = 'pichkari', white = new THREE.Color('#fff');
export function buildHoli(scene, at, { g, me, keys, hold, crowd, friends, staff, chase, audio, say, toast, score, heat, blocked, event }) {
  const t = new Batch('metal').cyl('#1c5fc0', .62, .5, .62, at.x, .31, at.z, 24).cyl('#ff2f92', .56, .56, .02, at.x, .6, at.z, 24); COLOURS.forEach((c, i) => t.beam(c, [at.x + Math.cos(i) * .3, .55, at.z + Math.sin(i) * .3], [at.x + Math.cos(i) * .5, 1.15, at.z + Math.sin(i) * .5], .045));
  for (const s of [-.9, .9]) t.cyl('#e9eef2', .035, .035, 2.3, at.x + s, 1.15, at.z - .5); const board = sign(['HOLI HAI!'], 2, .5, '#ff2f92', '#fff', at.x, 2.2, at.z - .45), rear = sign(['HOLI HAI!'], 2, .5, '#ff2f92', '#fff', at.x, 2.2, at.z - .55); rear.rotation.y = Math.PI; scene.add(t.mesh(), board, rear);
  circles.push({ x: at.x, z: at.z, r: .68, rz: .68, h: 1.2 });
  const gun = new Batch('metal').cyl('#ffd21a', .05, .05, .42, 0, 0, .12, 12, Math.PI / 2).cyl('#ff2f92', .018, .03, .14, 0, 0, .4, 10, Math.PI / 2).cyl('#2f8cff', .02, .02, .26, 0, 0, -.2, 8, Math.PI / 2).box('#2f8cff', .16, .03, .03, 0, 0, -.33).mesh(); gun.position.set(0, -.28, .02); gun.rotation.x = Math.PI / 2;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 6, 5), new THREE.MeshStandardMaterial({ roughness: .25 }), N), D = Array(N).fill(null), M = new THREE.Matrix4(), C = new THREE.Color(), H = new THREE.Vector3(); drops.frustumCulled = false; for (let i = 0; i < N; i++) { drops.setMatrixAt(i, M.makeScale(0, 0, 0)); drops.setColorAt(i, C); } scene.add(drops);
  let next = 0, k = 0, col = 0, sound = 0, painted = 0; const on = new Set();
  const plays = p => p.who !== 'aunty' && !/suit|kurta|didi/.test(p.look.model); // nobody else gets coloured
  function paint(p, c) { const m = p.mesh; if (!p.pant && p.dyed !== m) m.material = m.material.clone(); const k = m.material; if (p.dyed !== m) p.clean = [k.emissiveMap, k.emissive.clone(), k.emissiveIntensity]; p.dyed = m; k.color.set(c).lerp(white, .42); k.emissiveMap = null; k.emissive.set(c); k.emissiveIntensity = .11; k.needsUpdate = true; p.dye = 45; on.add(p); }
  function wash(p) { const k = p.mesh.material; k.color.copy(white); [k.emissiveMap, k.emissive, k.emissiveIntensity] = p.clean; k.needsUpdate = true; p.dyed = null; p.dye = 0; on.delete(p); }
  function hit(p, c) {
    const fresh = !(p.dye > 38); paint(p, c); p.reel = Math.max(p.reel || 0, .25); if (!fresh) return; painted++; event('holi'); g.holi = painted; score(10, painted % 10 ? 'Holi hai!' : `${painted} people coloured!`);
    if (!(painted % 10)) { g.money += 200; audio.sfx('win'); toast('10 people coloured! ₹200'); } if (staff.includes(p)) { heat(1); chase(p); } else say('holi', friends.includes(p) ? p.who : null, painted === 1);
  }
  return {
    at, paint, all() { for (const p of [...crowd, ...friends]) if (plays(p)) paint(p, COLOURS[Math.random() * 6 | 0]); }, held: () => g.item === HOLD,
    action() { if (Math.hypot(me.pos.x - at.x, me.pos.z - at.z) > 2 || me.pos.y > 1) return null; return g.item === HOLD ? ['Put the pichkari back', () => hold(null)] : ['Take a pichkari', () => { hold(HOLD); audio.sfx('wade'); toast('Hold to spray colour'); }]; },
    step(dt) {
      const have = g.item === HOLD; if (have && gun.parent !== me.b.foreR) me.b.foreR.add(gun); gun.visible = have && g.mode === 'walk';
      if (have && keys.KeyG && g.mode === 'walk' && !g.water) {
        me.yaw = g.yaw + Math.PI; me.root.rotation.y = me.yaw; me.aimT = .2; if ((sound -= dt) < 0) { sound = .32; col = (col + 1) % 6; audio.sfx('wade'); }
        for (next += dt * 55; next > 1; next--) { const a = me.yaw + (Math.random() - .5) * .16, v = 8 + Math.random() * 1.6; me.root.updateWorldMatrix(true, false); H.set(-.2, 1.32, .55).applyMatrix4(me.root.matrixWorld); D[k] = { x: H.x, y: H.y, z: H.z, vx: Math.sin(a) * v, vy: 1.3 + Math.random() * .7, vz: Math.cos(a) * v, c: COLOURS[col] }; drops.setColorAt(k, C.set(COLOURS[col])); k = (k + 1) % N; } drops.instanceColor.needsUpdate = true;
      }
      let any = false; D.forEach((d, i) => {
        if (!d) return; any = true; d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; let end = d.y < me.pos.y - .1 || blocked(d.x, d.z, .02);
        if (!end) for (const l of [crowd, friends, staff]) for (const p of l) if (!end && plays(p) && Math.abs(p.pos.x - d.x) < .34 && Math.abs(p.pos.z - d.z) < .34 && d.y - p.pos.y < 1.8 && p.root.parent === scene) { end = true; hit(p, d.c); }
        if (end) D[i] = null; drops.setMatrixAt(i, end ? M.makeScale(0, 0, 0) : M.makeTranslation(d.x, d.y, d.z));
      }); if (any) drops.instanceMatrix.needsUpdate = true;
      for (const p of on) { if (p.dyed !== p.mesh) { on.delete(p); p.dye = 0; continue; } p.dye -= dt * (p.pos.y < -.2 ? 15 : 1); if (p.dye <= 0) wash(p); }
    },
  };
}
