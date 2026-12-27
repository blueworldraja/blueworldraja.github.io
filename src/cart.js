// The park's battery carts: take one, drive your friends about, and mind the people. Guards at two stars fetch a cart too.
import * as THREE from 'three';
import { Batch, sign, floorAt } from './world.js';
import { blocked, circles, pushOut } from './collide.js';
import { clamp } from './state.js';

const SEATS = [[-.34, .9, .12], [.34, .9, .12], [-.34, .9, -.78], [.34, .9, -.78], [0, .9, -.78]];
export function model(col, police) {
  const b = new Batch('metal'), w = [];
  b.box(col, 1.36, .3, 2.5, 0, .52, -.1).box(col, 1.3, .42, .55, 0, .78, 1.02, -.25).box('#f4f1e6', 1.2, .05, .5, 0, 1.06, .78).box('#22262c', 1.42, .1, 2.7, 0, .36, -.1);
  for (const z of [0, -.92]) b.use('plain').box('#e9ddc2', 1.24, .16, .5, 0, .82, z + .06).box('#e9ddc2', 1.24, .5, .12, 0, 1.12, z - .24, -.12); b.use('metal');
  for (const x of [-.6, .6]) b.beam('#eef2f5', [x, .7, .86], [x, 2.08, .5], .03).beam('#eef2f5', [x, .7, -1.25], [x, 2.08, -1.2], .03);
  b.box(col, 1.46, .09, 2.05, 0, 2.12, -.34).box('#fff', 1.5, .04, 2.1, 0, 2.06, -.34).beam('#22262c', [-.34, 1, .72], [-.34, 1.22, .5], .03).add(new THREE.TorusGeometry(.17, .022, 6, 18).rotateX(-.9), '#15181c', -.34, 1.24, .48);
  for (const x of [-.45, .45]) b.use('glow').add(new THREE.SphereGeometry(.09, 10, 8), '#fff6d0', x, .82, 1.3).box('#ff3030', .16, .08, .03, x, .62, -1.37).use('metal'); if (police) for (const x of [-.3, .3]) b.use('glow').box(x > 0 ? '#2f6bff' : '#ff2a2a', .34, .14, .2, x, 2.24, .1);
  const g = new THREE.Group(); g.add(b.mesh());
  for (const x of [-.62, .62]) for (const z of [-.95, .85]) { const o = new Batch('plain').cyl('#17191c', .3, .3, .2, 0, 0, 0, 20, 0, 0, Math.PI / 2).use('metal').cyl('#c9d1da', .16, .16, .22, 0, 0, 0, 8, 0, 0, Math.PI / 2).box('#8a929b', .23, .26, .05, 0, 0, 0).mesh(); o.position.set(x, .3, z); g.add(o); w.push(o); }
  const s = sign([police ? 'SECURITY' : 'BLUE WORLD'], 1.1, .22, police ? '#c4161c' : '#fff', police ? '#fff' : '#0b3d91', 0, 1.02, 1.33); s.rotation.x = -.25; g.add(s); g.userData.wheels = w; return g;
}
export function buildCarts(scene) {
  return [[-12, 33, Math.PI, '#2f8fe0'], [14, -8, 0, '#e2374f'], [-16, -98, 0, '#39b36a'], [40, -100, 0, '#f2b632'], [-84, -128, 0, '#a050d0'], [60, 34, -1.57, '#2f8fe0']].map(([x0, z0, yaw, col]) => {
    let x = x0, z = z0; search: for (let d = 0; d < 14; d += 1) for (let a = 0; a < 6.28; a += .5) { const X = x0 + Math.cos(a) * d, Z = z0 + Math.sin(a) * d; if (!blocked(X, Z, 2)) { x = X; z = Z; break search; } }
    const root = model(col); scene.add(root); const c = { root, x, z, yaw, v: 0, name: 'cart', cols: [0, 1].map(() => { const q = { x: 0, z: 0, r: .72, rz: .72, h: 1.4, move: true }; circles.push(q); return q; }) }; place(c, true); return c;
  });
}
function place(c, solid) { c.root.position.set(c.x, 0, c.z); c.root.rotation.y = c.yaw; c.cols.forEach((q, i) => { const k = i ? -.75 : .65; q.x = solid ? c.x + Math.sin(c.yaw) * k : 1e5; q.z = solid ? c.z + Math.cos(c.yaw) * k : 1e5; }); }

export function startCarts({ g, me, friends, crowd, staff, scene, keys, stick, carts, audio, say, toast, score, masti, settle, camYaw }) {
  let station = 1; const NAMES = ['Radio off', 'Dhol FM', 'Desi Disco', 'Purani Yaadein'];
  let hornT = 0, sayT = 0, near0 = 0; const patrol = model('#f4f6f8', true); patrol.visible = false; scene.add(patrol); let cop = null;
  const spot = (c, i) => { const [x, y, z] = SEATS[i], s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.x + x * k + z * s, y - .92, c.z - x * s + z * k]; };
  const put = (p, c, i) => { p.pos.set(...spot(c, i)); p.yaw = c.yaw; p.root.rotation.y = c.yaw; p.pose = 'sit'; p.speed = 0; };
  function enter(c) {
    g.cart = c; g.mode = 'drive'; g.hop = false; g.vel.set(0, 0, 0); c.v = 0; g.yaw = c.yaw + Math.PI; g.pitch = -.14; c.crew = friends.filter(f => f.root.parent === scene && !f.held && !f.scene && !f.fight && !(f.stun > 0) && f.pos.distanceTo(me.pos) < 9).slice(0, 3); for (const f of c.crew) { f.held = true; f.route = []; }
    place(c, false); audio.sfx('door'); audio.radio(station); toast('Drive with the move keys'); say('cart_in', null, true); if (!c.mine) { c.mine = true; masti.event('cart'); score(20, 'Free ride!'); } masti.crime(3, 'You took a park cart.');
  }
  function leave() {
    const c = g.cart; if (!c) return; g.cart = null; c.v = 0; place(c, true); audio.motor(0); audio.radio(0); if (g.mode === 'drive') g.mode = 'walk';
    [me, ...c.crew].forEach((p, i) => { const s = i % 2 ? 1 : -1; p.pos.set(c.x + Math.cos(c.yaw) * 1.5 * s + Math.sin(c.yaw) * (i > 1 ? -1 : .3), 0, c.z - Math.sin(c.yaw) * 1.5 * s + Math.cos(c.yaw) * (i > 1 ? -1 : .3)); p.held = false; p.ok = null; p.pose = 'idle'; settle(p, .35); }); c.crew = [];
  }
  g.leaveCart = leave;
  function drive(dt) {
    const c = g.cart; if (g.mode !== 'drive') return leave();
    const f = stick.on ? -stick.y : (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = stick.on ? stick.x : (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), fast = keys.ShiftLeft || keys.ShiftRight || stick.on && stick.y < -.95, top = f < 0 ? 3 : fast ? 11 : 7.5;
    c.v += Math.abs(f) > .1 ? clamp(f * top - c.v, -14 * dt, 6 * dt) : -c.v * dt * 1.6; if (keys.Space) c.v *= Math.exp(-dt * 5);
    c.turn = (c.turn || 0) + (s - (c.turn || 0)) * (1 - Math.exp(-dt * 7)); c.yaw -= c.turn * clamp(c.v / 3.2, -1, 1) * 1.55 * dt / (1 + Math.abs(c.v) * .045);
    const X = c.x, Z = c.z; c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt;
    let hit = 0; for (const k of [.75, -.8]) { const p = { x: c.x + Math.sin(c.yaw) * k, z: c.z + Math.cos(c.yaw) * k }, x = p.x, z = p.z; pushOut(p, .74); c.x += p.x - x; c.z += p.z - z; hit += Math.hypot(p.x - x, p.z - z); }
    const y = floorAt(c.x + Math.sin(c.yaw) * Math.sign(c.v), c.z + Math.cos(c.yaw) * Math.sign(c.v)); if (y < -.15 || y > .25 || blocked(c.x, c.z, .5)) { c.x = X; c.z = Z; hit = 1; }
    if (hit > .004) { if (Math.abs(c.v) > 4) { audio.sfx('kick'); g.shake = .3; score(-5, 'Crash!'); say('cart_crash', null, true); c.v *= -.35; } else c.v *= Math.exp(-dt * (hit > .04 ? 12 : 3)); }
    for (const p of [...crowd, ...staff, ...friends]) { // hit them, or make them jump aside
      if (p.held || p.scene || p.root.parent !== scene || p.stun > 0) continue; const dx = p.pos.x - c.x, dz = p.pos.z - c.z, a = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), b = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw), dir = Math.sign(c.v) || 1;
      if (Math.abs(a) < 1.65 && Math.abs(b) < 1) { if (Math.abs(c.v) > 3) { p.stun = 3.5; p.goal = null; p.slide = { x: Math.sin(c.yaw) * c.v * .8 + Math.cos(c.yaw) * Math.sign(b) * 2, z: Math.cos(c.yaw) * c.v * .8 - Math.sin(c.yaw) * Math.sign(b) * 2 }; audio.sfx('punch'); audio.scream(p.who === 'aunty' ? 1.5 : 1); g.shake = .2; c.v *= .75; if (staff.includes(p)) p.chase = null; masti.heat(staff.includes(p) ? 1 : .5); masti.crime(3, 'You drove into people.'); score(-5, 'Look out!'); } else { p.pos.x += Math.cos(c.yaw) * Math.sign(b || 1) * dt * 2.5; p.pos.z -= Math.sin(c.yaw) * Math.sign(b || 1) * dt * 2.5; } }
      else if (Math.abs(c.v) > 3 && a * dir > 0 && a * dir < 6 && Math.abs(b) < 1.5 && !p.chase && !p.dodge && Math.random() < dt * 2.6) { const e = Math.sign(b) || 1, t = { x: p.pos.x + Math.cos(c.yaw) * e * 2.2, z: p.pos.z - Math.sin(c.yaw) * e * 2.2 }; p.dodge = 1.1; p.goal = t; p.left = 1.2; if (sayT < 0) { sayT = 6; say('cart_out', p.who); } }
    }
    c.root.userData.wheels.forEach((w, i) => { w.rotation.x += c.v * dt / .3; w.rotation.y = i % 2 ? -c.turn * .42 : 0; w.rotation.order = 'YXZ'; });
    place(c, false); c.root.rotation.z = c.turn * c.v * .006; put(me, c, 0); c.crew.forEach((p, i) => put(p, c, i + 1)); if (Math.abs(c.v) > 8 && c.crew.length && Math.random() < dt * .3) { audio.scream(1.05); say('cart_fast'); }
    const back = c.yaw + Math.PI, d = Math.atan2(Math.sin(back - g.yaw), Math.cos(back - g.yaw)); if (Math.abs(c.v) > .6 && camYaw.t <= 0) g.yaw += d * (1 - Math.exp(-dt * 2.4)); camYaw.t -= dt; audio.motor(Math.abs(c.v)); hornT -= dt; sayT -= dt;
  }
  function stepPatrol(dt) { // a guard on wheels
    if (cop && (!cop.chase || cop.stun > 0)) { cop.ride = false; cop = null; patrol.visible = false; }
    if (!cop && g.wanted >= 2) { cop = staff.find(p => p.chase && p.pos.distanceTo(me.pos) > 9); if (cop) { cop.ride = true; audio.sfx('siren'); } }
    if (!cop) return; patrol.visible = true; patrol.position.set(cop.pos.x + Math.cos(cop.yaw) * .34 - Math.sin(cop.yaw) * .12, 0, cop.pos.z - Math.sin(cop.yaw) * .34 - Math.cos(cop.yaw) * .12); patrol.rotation.y = cop.yaw; const moving = cop.pose === 'walk'; if (moving) patrol.userData.wheels.forEach(w => { w.rotation.x += 22 * dt; }); cop.pose = 'sit'; cop.speed = 0; if ((near0 -= dt) < 0 && cop.pos.distanceTo(me.pos) < 40) { near0 = 2.4; audio.sfx('siren'); }
  }
  return {
    step(dt) { if (g.cart) drive(dt); stepPatrol(dt); for (const p of [...crowd, ...staff, ...friends]) { if (p.dodge > 0) p.dodge -= dt; if (p.slide) { const s = p.slide; p.pos.x += s.x * dt; p.pos.z += s.z * dt; s.x *= Math.exp(-dt * 3); s.z *= Math.exp(-dt * 3); settle(p); if (Math.hypot(s.x, s.z) < .3) p.slide = null; } } },
    action(near) { if (g.mode === 'drive') return ['Get out', leave]; if (g.mode !== 'walk' || g.carry || g.water) return null; const c = carts.find(c => near(c.x, c.z, 2.1)); return c ? ['Drive the cart', () => enter(c)] : null; },
    tuned: () => station > 0, radio() { station = (station + 1) % 4; audio.radio(station); audio.sfx('click'); toast(NAMES[station]); },
    horn() { if (hornT > 0) return; hornT = .5; audio.sfx('beep'); for (const p of crowd) if (!p.home && p.pos.distanceTo(me.pos) < 9 && !(p.stun > 0)) { const c = g.cart, b = (p.pos.x - c.x) * Math.cos(c.yaw) - (p.pos.z - c.z) * Math.sin(c.yaw), e = Math.sign(b) || 1; p.goal = { x: p.pos.x + Math.cos(c.yaw) * e * 2.5, z: p.pos.z - Math.sin(c.yaw) * e * 2.5 }; p.left = 1.5; } },
  };
}
