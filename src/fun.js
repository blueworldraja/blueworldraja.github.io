// Bounce mats with flips, slow motion when somebody is knocked out, dust and puddle splashes under your feet, butterflies and falling leaves.
import * as THREE from 'three';
import { Batch, sign, LAWNS } from './world.js';
import { glowMap } from './night.js';

export const MATS = [], R = 1.7;
export function buildFun(scene, { g, me, spots, doors, blocked, few, score, audio, toast, wet, ripple }) {
  // ---------- bounce mats ----------
  for (const [X, Z] of [[14, 22], [-34, 6], [-30, -66], [92, -112]]) {
    const s = spots.filter(n => !blocked(n.x, n.z, R + .6) && doors.every(d => Math.hypot(d.x - n.x, d.z - n.z) > 6) && MATS.every(m => Math.hypot(m.x - n.x, m.z - n.z) > 12)).sort((a, b) => Math.hypot(a.x - X, a.z - Z) - Math.hypot(b.x - X, b.z - Z))[0]; if (!s) continue;
    const { x, z } = s, b = new Batch('plain').cyl('#16191f', R, R, .05, x, .06, z, 36).use('metal').add(new THREE.TorusGeometry(R, .06, 8, 44).rotateX(Math.PI / 2), '#c9d1da', x, .09, z); MATS.push({ x, z });
    for (let i = 0; i < 16; i++) b.add(new THREE.RingGeometry(R - .06, R + .34, 4, 1, i * .3927, .3927).rotateX(-Math.PI / 2), i % 2 ? '#ffd23f' : '#e2374f', x, .1, z); for (let i = 0; i < 32; i++) { const a = i * .19635; b.beam('#dfe5ea', [x + Math.cos(a) * (R - .3), .09, z + Math.sin(a) * (R - .3)], [x + Math.cos(a) * R, .09, z + Math.sin(a) * R], .012); }
    scene.add(b.mesh(), sign(['UCHHAL KOOD', 'JUMP = PALTI'], 2, .7, '#e2374f', '#fff', x, 1.5, z - R - .55)); const p = new Batch('metal'); for (const k of [-.9, .9]) p.cyl('#e9eef2', .035, .035, 1.8, x + k, .9, z - R - .6, 8); scene.add(p.mesh());
  }
  let n = 0, spin = 0, goal = 0, flips = 0; const on = () => MATS.some(m => Math.hypot(m.x - me.pos.x, m.z - me.pos.z) < R);
  const up = () => { n = Math.min(6, n + 1); g.hop = true; g.leap = false; g.bounce = true; g.vy = 6.6 + n; audio.sfx('boing'); };
  // ---------- dust ----------
  const puffs = Array.from({ length: few ? 8 : 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: '#cdb894', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; s.t = 1; scene.add(s); return s; }); let pi = 0;
  // ---------- butterflies and leaves: two triangles each, moved in the shader or by a few numbers ----------
  const wings = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .07, .13, 0, .1, .09, 0, -.09, 0, 0, .07, -.09, 0, -.09, -.13, 0, .1], 3)), flap = { value: 0 };
  const wm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); wm.onBeforeCompile = s => { s.uniforms.flap = flap; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float flap;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat w = abs(position.x) * 1.3 * sin(flap * 21. + instanceMatrix[3].y * 9.); transformed.y += w; transformed.x *= .75;'); };
  const N = LAWNS.length * 3, fly = new THREE.InstancedMesh(wings, wm, N), leaf = new THREE.PlaneGeometry(.09, .05), LN = few ? 24 : 60, leaves = new THREE.InstancedMesh(leaf, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), LN), o = new THREE.Object3D(), c = new THREE.Color(); fly.frustumCulled = leaves.frustumCulled = false; scene.add(fly, leaves);
  for (let i = 0; i < N; i++) fly.setColorAt(i, c.set(['#ffb02a', '#5ab8ff', '#fff2b0', '#ff7ab8'][i % 4])); const L = Array.from({ length: LN }, (_, i) => { leaves.setColorAt(i, c.set(['#a8783a', '#c9a040', '#7c8f3a', '#b5562a'][i % 4])); return { x: (i * 37 % 40) - 20, y: i * 1.7 % 7, z: (i * 53 % 40) - 20, s: i }; });
  return {
    get flying() { return !!g.bounce; }, flip() { if (!g.bounce || me.pos.y < .5) return false; goal += Math.PI * 2; audio.sfx('whoosh'); return true; },
    land() { // true: thrown up again, or a soft landing
      if (!g.bounce) return false; const done = Math.round(spin / (Math.PI * 2)), clean = goal - spin < 1.6; if (done || goal) { if (clean) { flips += Math.max(1, Math.round(goal / (Math.PI * 2))); score(20 * Math.round(goal / (Math.PI * 2)), goal > 7 ? 'Double palti!' : 'Palti!'); } else { toast('Not enough height for that palti!'); n = 0; } } spin = goal = 0;
      if (on()) { up(); return true; } g.bounce = g.hop = g.leap = false; g.vy = 0; n = 0; audio.sfx('step'); return true;
    },
    foot(v) { if (wet.value > .35) return ripple(me.pos.x, me.pos.z, .45); if (v < 7) return; const s = puffs[pi++ % puffs.length]; s.position.set(me.pos.x - Math.sin(me.yaw) * .25, me.pos.y + .1, me.pos.z - Math.cos(me.yaw) * .25); s.t = 0; s.visible = true; },
    step(dt, time, dark) {
      if (g.mode === 'walk' && !g.hop && me.pos.y < .1 && !g.water && !g.carry && !(g.down > 0) && on()) { up(); if (!g.said.mat) { g.said.mat = 1; toast('Press Jump in the air for a palti'); } } if (g.bounce && (g.mode !== 'walk' || !g.hop)) { g.bounce = false; spin = goal = n = 0; }
      if (spin < goal) spin = Math.min(goal, spin + dt * 10.5); if (g.bounce && spin % (Math.PI * 2) > .01) me.b[Object.keys(me.b)[0]].rotation.x += spin;
      for (const s of puffs) if (s.t < 1) { s.t += dt * 2; s.scale.setScalar(.3 + s.t * .7); s.material.opacity = .3 * (1 - s.t); s.position.y += dt * .35; if (s.t >= 1) s.visible = false; }
      flap.value = time; fly.visible = !dark && wet.value < .2;
      if (fly.visible) { for (let i = 0; i < N; i++) { const [x0, z0, x1, z1] = LAWNS[i / 3 | 0], t = time * .23 + i * 2.7, px = (x0 + x1) / 2 + Math.sin(t) * Math.min(9, (x1 - x0) / 2) + Math.sin(t * 5.3) * .5, pz = (z0 + z1) / 2 + Math.cos(t * 1.31) * Math.min(9, (z1 - z0) / 2); o.position.set(px + (i % 3 - 1) * 4, .8 + Math.sin(t * 7) * .3 + Math.sin(t * 2.1) * .3, pz); o.rotation.set(0, Math.atan2(Math.cos(t), -Math.sin(t * 1.31)), 0); o.scale.setScalar(1); o.updateMatrix(); fly.setMatrixAt(i, o.matrix); } fly.instanceMatrix.needsUpdate = true; }
      L.forEach((l, i) => { if (l.y > .04) { l.y -= dt * .7; l.x += (Math.sin(time * 1.3 + l.s) * .6 + .5) * dt; l.z += Math.cos(time * 1.1 + l.s) * .5 * dt; l.rest = 6 + i % 9; } else if ((l.rest -= dt) < 0) { l.y = 5 + i % 4; } const dx = l.x - me.pos.x, dz = l.z - me.pos.z; if (Math.abs(dx) > 20) { l.x -= Math.sign(dx) * 40; } if (Math.abs(dz) > 20) { l.z -= Math.sign(dz) * 40; } if (l.y < .05 && me.speed > 4 && dx * dx + dz * dz < .8) { l.y = .5; l.x += dx * .5; l.z += dz * .5; } o.position.set(l.x, Math.max(.045, l.y), l.z); o.rotation.set(l.y > .05 ? time * 2 + l.s : -Math.PI / 2, l.s, l.y > .05 ? time * 1.4 : l.s); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); }); leaves.instanceMatrix.needsUpdate = true; leaves.visible = g.mode !== 'ride';
    },
  };
}
