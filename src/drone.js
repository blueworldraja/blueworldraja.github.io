// Four stars and up: a guard drone with a searchlight. While you stand in its light your stars do not fade.
import * as THREE from 'three';
import { Batch } from './world.js';

export function buildDrone(scene, { g, me, heat, audio, toast }) {
  const d = new THREE.Group(), b = new Batch('metal').box('#22262c', .7, .2, .7, 0, 0, 0).box('#f4f4f4', .5, .1, .5, 0, .14, 0).add(new THREE.SphereGeometry(.14, 14, 10), '#111', 0, -.16, .2), rotors = [];
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { b.beam('#22262c', [0, 0, 0], [x * .7, .06, z * .7], .035); const r = new Batch('plain').box('#555b63', .75, .012, .06, 0, 0, 0).mesh(); r.position.set(x * .7, .15, z * .7); d.add(r); rotors.push(r); }
  d.add(b.mesh()); const lamp = c => { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color: c })); d.add(m); return m; }, red = lamp('#ff2a2a'), blue = lamp('#2a6aff'); red.position.set(-.3, .22, 0); blue.position.set(.3, .22, 0);
  const see = o => new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), R = 2.4, H = 9;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(R, H, 28, 1, true), see(.1)), disc = new THREE.Mesh(new THREE.CircleGeometry(R, 32).rotateX(-Math.PI / 2), see(.3)); cone.position.y = -H / 2; disc.position.y = -H + .06; d.add(cone, disc);
  d.visible = false; scene.add(d); let on = false, beep = 0;
  return { d, get on() { return on; }, step(dt, time) {
    const want = g.wanted >= 4 || on && g.wanted >= 2;
    if (want && !on) { on = true; d.position.set(me.pos.x + 30, 24, me.pos.z + 30); d.visible = true; toast('Drone! Get out of its light'); audio.sfx('siren'); }
    if (!on) return; if (!want) { d.position.y += 9 * dt; if (d.position.y > 45) { on = d.visible = false; } }
    const y = me.pos.y + H, x = me.pos.x - d.position.x, z = me.pos.z - d.position.z, l = Math.hypot(x, z), v = Math.min(l * 1.6, l > 12 ? 11 : 4.3) * dt; // a runner or a cart gets away from it
    if (want) { if (l > .05) { d.position.x += x / l * v; d.position.z += z / l * v; } d.position.y += (y - d.position.y) * Math.min(1, dt * 1.5); }
    d.rotation.set(Math.min(.25, l * .03) * Math.sign(z), 0, -Math.min(.25, l * .03) * Math.sign(x)); cone.rotation.x = -d.rotation.x; cone.rotation.z = -d.rotation.z; for (const r of rotors) r.rotation.y += dt * 40;
    red.visible = time * 4 % 1 < .5; blue.visible = !red.visible; const lit = want && l < R && Math.abs(d.position.y - y) < 3 && /walk|drive/.test(g.mode) && me.pos.y > -.7; disc.material.color.set(lit ? '#ff9a8a' : '#dff0ff');
    if (lit) heat(0); if ((beep -= dt) < 0) { beep = lit ? .9 : 2.4; audio.sfx('beep'); }
  } };
}
