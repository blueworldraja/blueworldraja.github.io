// Mischief: the pants prank, the paan stall (gutka, cigarettes, a small bottle), staff who patrol and chase, toilets to hide in, and dares from friends.
import * as THREE from 'three';
import { Batch, sign, BINS, floorAt } from './world.js';
import { box, blocked, clearPath, camReach, settle } from './collide.js';
import { clamp } from './state.js';

export const PAAN = { x: 14.5, z: 50 }, TOILETS = [];
export function buildMasti(scene) {
  const b = new Batch('wood'), { x, z } = PAAN; box(x - 1.2, z - .8, x + 1.2, z + .8, 2.8);
  b.box('#2f7a4a', 2.4, 1.05, 1.5, x, .52, z).box('#f2c230', 2.5, .07, 1.6, x, 1.08, z).box('#2f7a4a', 2.4, 1.6, .1, x, 1.9, z - .75).box('#c4161c', 2.9, .1, 2.2, x, 2.75, z + .15, -.08);
  for (const X of [-1.16, 1.16]) b.box('#2a6b42', .08, 2.7, .1, x + X, 1.35, z + .7).box('#2f7a4a', .06, 1.6, 1.2, x + X, 1.9, z - .15); for (const X of [-.8, 0, .8]) b.use('plain').box('#f2c230', .7, .62, .03, x + X, .56, z + .765).box('#c4161c', .6, .52, .03, x + X, .56, z + .775); // painted front panels
  for (let i = 0; i < 11; i++) for (let k = 0; k < 7; k++) b.use('metal').box(['#d3222f', '#f2c230', '#1c62c4', '#2f9e4a', '#e8e2d0', '#8a2a8a'][(i * 2 + (k > 3)) % 6], .15, .1, .012, x - 1 + i * .2, 2.42 - k * .115, z - .55 + (k % 2) * .008, .06); // strips of sachets
  for (let i = 0; i < 6; i++) b.use('glass').cyl('#dfe9ee', .085, .085, .2, x - 1 + i * .21, 1.22, z - .35, 16).use('plain').cyl(['#a5562a', '#e23a58', '#f2c230', '#7a3a1a', '#e8e2d0', '#2f9e4a'][i], .075, .075, .13, x - 1 + i * .21, 1.19, z - .35, 14).use('metal').cyl('#c4161c', .088, .088, .035, x - 1 + i * .21, 1.335, z - .35, 16);
  for (let i = 0; i < 14; i++) b.use('leaf').add(new THREE.SphereGeometry(.1, 10, 6).scale(1, .12, 1.25), i % 3 ? '#4f9a3a' : '#6fb84a', x + .62 + Math.sin(i * 2.4) * .1, 1.13 + i * .012, z + .1 + Math.cos(i * 2.4) * .1, 0, i); // betel leaves
  b.use('metal').cyl('#d9a441', .24, .24, .02, x - .1, 1.125, z + .25, 26).cyl('#d9a441', .09, .06, .16, x + .28, 1.2, z + .42, 18).cyl('#d9a441', .06, .09, .05, x + .28, 1.3, z + .42, 18); for (let i = 0; i < 7; i++) b.use('leaf').add(new THREE.ConeGeometry(.045, .1, 4), '#3f8a30', x - .1 + Math.cos(i * .9) * .14, 1.17, z + .25 + Math.sin(i * .9) * .14, .4, i); b.use('plain').box('#3a2a20', .34, .2, .14, x - .75, 1.22, z + .35).box('#c9b27a', .3, .16, .01, x - .75, 1.22, z + .425).cyl('#111', .012, .012, .12, x - .68, 1.24, z + .435, 8, Math.PI / 2);
  b.use('glow').add(new THREE.SphereGeometry(.07, 12, 10), '#fff0b8', x, 2.5, z + .35).use('plain').cyl('#222', .02, .02, .2, x, 2.64, z + .35, 6); for (let i = 0; i < 24; i++) b.use('plain').add(new THREE.SphereGeometry(.045, 7, 6), i % 2 ? '#ff9a1a' : '#ffd23f', x - 1.15 + i * .1, 2.62 - Math.sin(i / 23 * Math.PI * 3) ** 2 * .1, z + .78); // marigolds
  scene.add(sign(['MEETHA PAAN ₹20', 'SADA PAAN ₹10'], .62, .34, '#1f2b22', '#ffe9b0', x + .86, 1.75, z + .77), sign(['PAAN BHANDAR'], 2.6, .55, '#c4161c', '#ffe9b0', x, 2.42, z + .86));
  // shortcut: toilets take the first free spots of this list; add spots here if the park changes
  for (const [X, Z] of [[13, 24], [-24, -20], [-20, -44], [29, -20], [-84, 10.5], [-70, -106], [20, -113], [-96, -112], [72, -112], [-30, -168]]) {
    if (blocked(X, Z, 1.6) || blocked(X, Z + 2, .6)) continue;
    box(X - .8, Z - .8, X + .8, Z + .8, 2.6); TOILETS.push({ x: X, z: Z + 1.5, cx: X, cz: Z });
    b.use('plain').box('#1f7fb8', 1.6, 2.4, 1.6, X, 1.2, Z).box('#22303a', 1.7, .1, 1.7, X, .05, Z).slab('#f4f7f9', [[.95, 2.42], [.9, 2.52], [-.9, 2.68], [-.95, 2.6], [-.95, 2.42]], 1.86, X, 0, Z, .03).box('#e9eef2', 1.1, 2.1, .04, X, 1.07, Z + .8).box('#f8fafb', .95, 1.95, .05, X, 1.04, Z + .82); for (const y of [.55, 1.32]) b.box('#dfe6ea', .7, y < 1 ? .7 : .55, .02, X, y, Z + .85); for (let k = 0; k < 5; k++) { b.box('#33404d', .5, .02, .03, X, 1.76 + k * .045, Z + .85, .4); for (const s of [-1, 1]) b.box('#155f8c', .03, .04, .9, X + s * .81, 1.8 + k * .09, Z); } for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) b.box('#2a8fca', .03, 1.4, .06, X + s * .81, .85, Z + k * .21);
    b.use('metal').box('#c9d1da', .05, .22, .03, X + .37, 1.02, Z + .86).box('#e6ebf0', .16, .035, .04, X + .32, 1.06, Z + .9).cyl('#2f9e4a', .03, .03, .02, X + .37, 1.2, Z + .86, 12, Math.PI / 2).cyl('#c9d1da', .06, .06, .7, X - .6, 2.9, Z - .6, 14).cyl('#c9d1da', .1, .08, .08, X - .6, 3.28, Z - .6, 14); for (const y of [.4, 1.7]) b.cyl('#c9d1da', .025, .025, .14, X - .5, y, Z + .85, 8);
    scene.add(sign(['TOILET'], 1.3, .34, '#0b3d91', '#fff', X, 2.18, Z + .84));
  }
  scene.add(b.mesh());
}

const ITEMS = { cig: ['Cigarette', 20], gutka: ['Gutka', 10], bottle: ['Small bottle', 60] };
export const frisk = (hidden, rnd) => rnd < (hidden ? .12 : .65); // does the gate guard find it?
export const DARES = [
  { k: 'pant', n: 1, s: 60, t: 'Pull down a friend’s pants' }, { k: 'five', n: 3, s: 80, t: 'High five 3 people' }, { k: 'tease', n: 2, s: 70, t: 'Tease 2 people' }, { k: 'dance', n: 1, s: 45, t: 'Dance in public' },
  { k: 'smoke', n: 1, s: 90, t: 'Smoke without getting caught', need: 'cig' }, { k: 'spit', n: 2, s: 90, t: 'Spit gutka 2 times', need: 'gutka' }, { k: 'ko', n: 1, s: 90, t: 'Win a fight' }, { k: 'fair', n: 1, s: 150, t: 'Win at a fair game' }, { k: 'cart', n: 1, s: 120, t: 'Drive a battery cart' }, { k: 'fence', n: 1, s: 90, t: 'Jump or crawl over a ride fence' }, { k: 'ride', n: 1, s: 150, t: 'Finish any ride' }, { k: 'toilet', n: 1, s: 60, t: 'Hide in a toilet' }];

export function startMasti(c) {
  const { g, me, friends, crowd, everyone, scene, say, toast, score, hud, later, turn, walkTo, stroll, trail, audio, $, TOUCH, spawnStaff, pals } = c;
  Object.assign(g, { bag: { cig: 0, gutka: 0, bottle: 0 }, hidden: false, smoke: 0, chew: 0, crime: 0, wanted: 0, why: '', dare: null });
  const crime = (secs, why) => { if (g.crime < secs) g.crime = secs; g.why = why; };
  const event = k => { c.onEvent(k); const d = g.dare; if (d && d.k === k && ++d.done >= d.n) { g.dare = null; nextDare = 40 + Math.random() * 30; g.money += 50; audio.sfx('horn'); score(60, 'Dare done! ₹50 won,'); say('dare_win'); hud(); } };
  let time = 0, nextDare = 45;

  // ---------- laughing ----------
  const laughAt = (at, r, secs) => { for (const p of [...friends, ...crowd]) if (p !== at && !p.scene && p.root.parent === scene && p.pos.distanceTo(at.pos) < r) { p.goal = null; p.wait = secs + 1; p.laugh = secs + Math.random(); p.lookAt = at; } audio.sfx('laugh'); };

  // ---------- the pants prank, seen from the front ----------
  const scenes = [], ease = v => v * v * (3 - 2 * v), down = t => .16 * ease(clamp((t - .45) / .25)) + .84 * ease(clamp((t - .9) / .5)); // one tug, then all the way
  function pull(p, by) {
    if (p.scene || !p.pant) return; const s = p.scene = { p, by, t: 0, yaw: g.yaw, x: by?.pos.x, z: by?.pos.z }; scenes.push(s);
    p.goal = null; p.route = p.route || []; p.dancing = 0; if (by === me || p === me) { g.mode = 'act'; g.vel.set(0, 0, 0); }
    if (!p.net) p.held = p !== me; return s;
  }
  function stepScenes(dt) {
    for (let i = scenes.length - 1; i >= 0; i--) {
      const s = scenes[i], { p, by } = s, was = s.t, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), at = x => was < x && s.t >= x; s.t += dt;
      if (by === me && s.t < 1.9) { const k = ease(clamp(s.t / .4)); me.pos.x = s.x + (p.pos.x - fx * .76 - s.x) * k; me.pos.z = s.z + (p.pos.z - fz * .76 - s.z) * k; turn(me, p.yaw, dt, 14); me.pose = s.t > .3 ? 'pull' : 'walk'; me.act = down(s.t); }
      if (at(.45)) audio.sfx('tear');
      if (at(.95)) audio.sfx('spit'); p.pant.value = s.t < 6.6 ? down(s.t) : 1 - ease(clamp((s.t - 6.6) / .7));
      if (at(1.3)) audio.sfx('scratch'); if (at(1.45)) { laughAt(p, 9, 3.5); if (!p.net && p !== me) say('pant', p.who, true); later(() => say('laugh'), 2.6); if (by === me) { score(25, 'Pants down!'); event('pant'); crime(3, 'You pulled someone’s pants down.'); } }
      if (!p.net && (p !== me || g.mode === 'act')) p.pose = s.t < 1.3 ? 'idle' : s.t < 2 ? 'shock' : s.t < 6.4 ? 'cover' : 'pull'; if (s.t > 6.4) p.act = 1 - clamp((s.t - 6.6) / .7);
      if (by === me || p === me) { // the camera swings round to the front, and back again
        if (s.t < 3.2 && g.mode === 'act') { const to = s.t < 2.6 ? p.yaw + .55 : s.yaw; let d = (to - g.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; g.yaw += d * (1 - Math.exp(-dt * 7)); g.pitch += (-.1 - g.pitch) * (1 - Math.exp(-dt * 6)); if (s.t > 1.9 && by === me) me.pose = 'laugh'; }
        if (at(3.2)) { if (g.mode === 'act') { g.mode = 'walk'; trail.length = 0; } if (!p.net) p.held = false; }
      }
      if (!p.net && p !== me && s.t > 3.2 && s.t < 6.3 && !floorAt(p.pos.x, p.pos.z)) { const a = Math.atan2(p.pos.x - me.pos.x, p.pos.z - me.pos.z); turn(p, a, dt, 5); p.pos.x += Math.sin(p.yaw) * 1.1 * dt; p.pos.z += Math.cos(p.yaw) * 1.1 * dt; p.hop = true; } else p.hop = false; // hops away with the trousers round the ankles
      if (s.t > 7.4) { p.pant.value = 0; p.scene = null; p.held = p.hop = false; scenes.splice(i, 1); }
    }
  }

  // ---------- smoke, gutka, bottle ----------
  const cig = new THREE.Group(); { const m = (col, len, z, glow) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, len, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: col, emissive: glow || '#000', emissiveIntensity: 3 })); o.position.z = z; cig.add(o); }; m('#fff', .075, .05); m('#d9924a', .03, 0); m('#ff5a1a', .01, .092, '#ff4a10'); }
  const soft = (() => { const q = document.createElement('canvas'), x = q.getContext('2d'); q.width = q.height = 64; const r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, '#ffffffb0'); r.addColorStop(1, '#ffffff00'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(q); })();
  const puffs = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, depthWrite: false, transparent: true, opacity: 0 })); s.visible = false; s.life = 9; scene.add(s); return s; }); let puffI = 0, puffT = 0;
  const mouth = new THREE.Vector3(), puff = (n, x, y, z, vx = 0, vz = 0) => { for (let i = 0; i < n; i++) { const s = puffs[puffI++ % puffs.length]; s.life = -i * .07; s.position.set(x, y, z); s.v = [vx + Math.random() * .16 - .08, .28 + Math.random() * .15, vz + Math.random() * .16 - .08]; } };
  const spat = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6).scale(1, .7, 1.5), new THREE.MeshStandardMaterial({ color: '#8e1410', roughness: .2 })); spat.visible = false; scene.add(spat); let fly = null; const stains = [];
  const stainShape = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.2832, r = .2 + .09 * Math.sin(a * 5) + .05 * Math.sin(a * 11 + 1); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 1.5); } return new THREE.ShapeGeometry(s); })(), stainMat = new THREE.MeshStandardMaterial({ color: '#7d120e', roughness: .25, polygonOffset: true, polygonOffsetFactor: -4 });
  function smoke() {
    if (g.smoke > 0) return endSmoke(false); if (!g.bag.cig) return; if (g.water) return toast('It got wet!');
    g.bag.cig--; g.smoke = 14; g.seen = false; me.smoking = true; me.b.foreR.add(cig); cig.position.set(0, -.27, .03); audio.sfx('match'); hud();
  }
  function endSmoke(full) { g.smoke = 0; me.smoking = false; cig.removeFromParent(); if (!full) return; if (g.seen) score(10, 'Smoke finished'); else { score(40, 'Smoked in secret'); event('smoke'); } }
  function gutka() {
    if (g.chew > 0) return g.chew < 12 ? spit() : toast('Chew a little first');
    if (!g.bag.gutka) return; g.bag.gutka--; g.chew = 15; me.talk = 3; toast('Chew it, then spit'); hud();
  }
  const wet = new THREE.MeshStandardMaterial({ color: '#8f968f', roughness: .08, transparent: true, opacity: .45, polygonOffset: true, polygonOffsetFactor: -4 });
  function spit() {
    if (fly || g.water) return; const red = g.chew > 0; g.chew = 0; spat.material.color.set(red ? '#8e1410' : '#e8efec');
    const hit = rival(2.8, ahead); if (hit) return spitOn(hit, Math.atan2(hit.pos.x - me.pos.x, hit.pos.z - me.pos.z), red);
    const bin = BINS.find(([x, z]) => Math.hypot(x - me.pos.x, z - me.pos.z) < 2.8), a = bin ? Math.atan2(bin[0] - me.pos.x, bin[1] - me.pos.z) : me.yaw; if (bin) { me.yaw = a; me.root.rotation.y = a; }
    let d = bin ? Math.hypot(bin[0] - me.pos.x, bin[1] - me.pos.z) : 2.6; if (!bin) while (d > .4 && blocked(me.pos.x + Math.sin(a) * d, me.pos.z + Math.cos(a) * d, .1)) d -= .2;
    fly = { t: 0, x: me.pos.x, z: me.pos.z, a, d, bin, red }; spat.visible = true; me.spitT = .4; audio.sfx('spit'); if (red) event('spit'); if (!bin) crime(1.6, red ? 'You spat gutka on the floor.' : 'You spat on the floor.');
  }
  function spitOn(p, a, red) {
    me.yaw = a; me.root.rotation.y = a; fly = { t: 0, x: me.pos.x, z: me.pos.z, a, d: p.pos.distanceTo(me.pos), on: p, red }; spat.visible = true; me.spitT = .4; audio.sfx('spit'); if (red) event('spit'); crime(2, 'You spat on someone.');
  }
  const flask = new THREE.Group(); { const m = (r0, r1, h, y, col) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 12), new THREE.MeshStandardMaterial({ color: col, roughness: .15, transparent: true, opacity: .92 })); o.position.y = y; flask.add(o); }; m(.034, .036, .13, 0, '#6b3a12'); m(.014, .034, .04, .085, '#6b3a12'); m(.0135, .0135, .035, .12, '#6b3a12'); m(.0375, .0375, .06, -.005, '#f0dfae'); }
  function drink() { if (!g.bag.bottle) return; g.bag.bottle--; me.b.foreR.add(flask); flask.position.set(0, -.29, .045); flask.rotation.x = Math.PI / 2; later(() => flask.removeFromParent(), 1.7); me.drinkT = 1.6; g.m.dizzy = Math.min(78, g.m.dizzy + 48); g.m.fear = 0; audio.sfx('gulp'); crime(1.8, 'You were drinking in the park.'); score(15, 'Down in one gulp'); say('drink'); hud(); }
  function stepStuff(dt) {
    if (g.smoke > 0) {
      g.m.fear = Math.max(0, g.m.fear - 4 * dt); g.m.dizzy = Math.min(70, g.m.dizzy + 2.2 * dt); if (g.mode !== 'hide') crime(.35, 'You were smoking in the park.');
      if ((puffT -= dt) < 0) { puffT = 2.4; const hide = g.mode === 'hide', f = me.yaw; if (hide) puff(4, g.toilet.cx, 2.6, g.toilet.cz); else { me.b.head.getWorldPosition(mouth); puff(5, mouth.x + Math.sin(f) * .14, mouth.y + .04, mouth.z + Math.cos(f) * .14, Math.sin(f) * .5, Math.cos(f) * .5); } if (Math.random() < .3 && crowd.some(p => p.pos.distanceTo(me.pos) < 5)) say('cough'); }
      if (g.water || g.mode === 'ride' || g.mode === 'air') endSmoke(false); else if ((g.smoke -= dt) <= 0) endSmoke(true);
    }
    if (g.chew > 0 && (g.chew -= dt) <= 0) { g.chew = 0; g.m.dizzy = Math.min(78, g.m.dizzy + 35); audio.sfx('gulp'); score(-10, 'You swallowed the gutka'); say('swallow'); }
    for (const s of puffs) { s.life += dt; const k = s.life / 2.2; s.visible = k > 0 && k < 1; if (!s.visible) continue; s.position.x += s.v[0] * dt; s.position.y += s.v[1] * dt; s.position.z += s.v[2] * dt; s.v[0] *= 1 - dt; s.v[2] *= 1 - dt; s.scale.setScalar(.12 + k * .65); s.material.opacity = .55 * (1 - k); }
    if (fly) {
      fly.t += dt * 2.2; const k = Math.min(1, fly.t), x = fly.x + Math.sin(fly.a) * (.15 + (fly.d - .15) * k), z = fly.z + Math.cos(fly.a) * (.15 + (fly.d - .15) * k); spat.position.set(x, 1.55 + .5 * k - 2 * k * k + (fly.on ? k * 1.4 : fly.bin ? k * .9 : 0), z); spat.rotation.y = fly.a;
      if (k === 1) { spat.visible = false; if (fly.on) { const p = fly.on; p.reel = .5; p.goal = null; audio.sfx('wade'); score(10, 'Thoo!'); say('spat_on', p.voice); heat(.4); if (staff.includes(p)) chase(p); else anger(p); } else if (fly.bin) score(20, 'Right in the bin'); else { const m = new THREE.Mesh(stainShape, fly.red ? stainMat : wet); if (!fly.red) m.scale.setScalar(.45); m.rotation.set(-Math.PI / 2, 0, fly.a); m.position.set(x, .05 + stains.length * .001, z); scene.add(m); stains.push(m); if (stains.length > 14) scene.remove(stains.shift()); score(5, 'Splat'); if (fly.red && Math.random() < .7) say('spit'); } fly = null; }
    }
  }

  // ---------- staff ----------
  const mark = (text, col) => { const q = document.createElement('canvas'), x = q.getContext('2d'); q.width = q.height = 64; x.fillStyle = col; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 46px system-ui'; x.textAlign = 'center'; x.fillText(text, 32, 48); const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthTest: false }); }, WHAT = mark('?', '#d98a00'), HEY = mark('!', '#d3222f');
  const staff = Array.from({ length: TOUCH ? 4 : 6 }, () => { const p = spawnStaff(); Object.assign(p, { wait: Math.random() * 3, pace: 1.25, alert: 0, chase: null, route: [] }); p.mark = new THREE.Sprite(WHAT); p.mark.scale.setScalar(.42); p.mark.position.y = 2.3; p.mark.visible = false; p.root.add(p.mark); return p; });
  const E1 = { x: 0, y: 1.55, z: 0 }, E2 = { x: 0, y: 1.4, z: 0 }, line = p => { E1.x = p.pos.x; E1.z = p.pos.z; E2.x = me.pos.x; E2.z = me.pos.z; return camReach(E1, E2) === 1; };
  const outside = () => /walk|act|sit|boarding|queue|murga|drive/.test(g.mode);
  function sees(p, far, cone) { if (me.pose === 'duck') far *= .55; const dx = me.pos.x - p.pos.x, dz = me.pos.z - p.pos.z, d = Math.hypot(dx, dz); return outside() && d < far && (!cone || d < 2 || (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d > .5) && line(p); }
  let mercy = -9; // after a fine they leave you alone for a moment
  function chase(p) { if (p.chase || time < mercy) return; p.chase = { t: 0, lost: 0, think: 0, aim: null }; p.goal = null; p.alert = 1; }
  // Wanted stars: hitting people fills them, more stars bring more and faster guards, and they only fade while nobody is on your tail.
  let heatT = -9, sendT = 0, fled = false; const stars5 = () => Math.floor(g.wanted + .001);
  function heat(n) {
    const was = stars5(); g.wanted = Math.min(5, g.wanted + n); heatT = time; if (stars5() === was) return;
    audio.sfx('siren'); toast('★'.repeat(stars5()) + ' Guards are after you!'); if (!was) say('wanted', null, true);
  }
  function stepWanted(dt) {
    const s = stars5(), on = staff.filter(p => p.chase).length; if (/dead|caught|murga/.test(g.mode)) { g.wanted = 0; fled = false; return; }
    if (!on && time - heatT > 4) g.wanted = Math.max(0, g.wanted - dt / 7);
    if (s && on < Math.min(staff.length, s + 1) && time - heatT < 6 + s * 2 && outside() && (sendT -= dt) < 0) {
      sendT = 2.2; const p = staff.filter(p => !p.chase && !(p.stun > 0)).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos))[0]; if (!p) return;
      if (p.pos.distanceTo(me.pos) > 30) { const t = trail.find(t => { const d = Math.hypot(t.x - me.pos.x, t.z - me.pos.z); return d > 12 && d < 30; }); if (t) { p.pos.set(t.x, 0, t.z); p.ok = null; settle(p); } } // the far ones come up the path you used
      chase(p); audio.sfx('whistle');
    }
    if (fled && !on && !s) { fled = false; score(40, 'You got away'); say('escape'); }
  }
  function calm(p) { p.chase = null; p.alert = 0; p.wait = 2; p.pose = 'idle'; }
  function stepStaff(dt) {
    g.crime = Math.max(0, g.crime - dt); let top = 0; const before = staff.some(p => p.chase);
    for (const p of staff) {
      if (p.stun > 0) { p.stun -= dt; p.pose = 'fall'; p.mark.visible = false; continue; }
      const d = Math.hypot(me.pos.x - p.pos.x, me.pos.z - p.pos.z);
      if (p.chase) {
        const k = p.chase; k.t += dt; if (sees(p, 24)) { k.lost = 0; k.aim = { x: me.pos.x, z: me.pos.z }; } else k.lost += dt;
        if (k.lost > 5 + stars5() * 1.5 || k.t > 26 + stars5() * 14 || /dead|caught|murga/.test(g.mode)) calm(p);
        else if ((g.mode === 'walk' && d < (p.ride ? 1.7 : 1.05) || g.mode === 'drive' && d < 2.3 && Math.abs(g.cart.v) < 2) && !g.water && Math.abs(me.pos.y - p.pos.y) < 1.4) { caught(p); }
        else {
          if ((k.think -= dt) < 0) { k.think = .25; k.go = clearPath(p.pos, me.pos, .3) ? null : [...trail].reverse().find(t => clearPath(p.pos, t, .3)) || k.aim; }
          const to = outside() ? k.go || me.pos : k.aim, x = p.pos.x, z = p.pos.z; if (to && d > .9) walkTo(p, to, p.ride ? 9 : 6.2 + stars5() * .25, dt); else p.pose = 'idle';
          if (floorAt(p.pos.x, p.pos.z, p.pos.y) < -.25) { p.pos.x = x; p.pos.z = z; p.pose = 'idle'; } // staff stay out of the pools
        }
      } else if (stars5() && sees(p, 18, true)) { chase(p); audio.sfx('whistle');
      } else if (g.crime > 0 && sees(p, 13, true)) {
        g.seen = true; p.goal = null; p.pose = 'idle'; turn(p, Math.atan2(me.pos.x - p.pos.x, me.pos.z - p.pos.z), dt, 6); p.alert = Math.min(1, p.alert + dt * (d < 6 ? 2.4 : 1.1));
        if (p.alert >= 1) { audio.sfx('whistle'); later(() => audio.sfx('drama'), .8); say('staff_see', null, true); toast('Staff saw you. Run!'); for (const q of staff) if (q === p || q.pos.distanceTo(p.pos) < 18) chase(q); }
      } else { p.alert = Math.max(0, p.alert - dt * .35); if (p.alert > .15) { p.pose = 'idle'; } else stroll(p, dt); }
      p.mark.visible = p.alert > .1; p.mark.material = p.chase ? HEY : WHAT; top = Math.max(top, p.alert);
    }
    g.heat = top; if (before && !staff.some(p => p.chase) && !/dead|caught|murga/.test(g.mode)) fled = true; stepWanted(dt);
  }

  // ---------- fights: slap, punch, kick ----------
  // Slapstick only: men fight, three knocks put anyone on the floor, and they get up again.
  const fighters = () => [...friends, ...crowd, ...staff].filter(p => p.who !== 'aunty' && p.root.parent === scene && !p.held && !p.scene && !p.fly && !(p.stun > 0) && !p.home);
  const ahead = p => Math.cos(Math.atan2(p.pos.x - me.pos.x, p.pos.z - me.pos.z) - me.yaw) > .3, rival = (r, ok = () => true) => fighters().filter(p => p.pos.distanceTo(me.pos) < r && ok(p)).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos))[0];
  const swing = (p, kind) => { p.strike = kind; p.strikeT = .42; audio.sfx('whoosh'); }, shove = (p, from, d) => { const a = Math.atan2(p.pos.x - from.pos.x, p.pos.z - from.pos.z); p.pos.x += Math.sin(a) * d; p.pos.z += Math.cos(a) * d; settle(p, .35); };
  const stars = p => puff(4, p.pos.x, p.pos.y + 1.7, p.pos.z);
  function anger(p) { if (friends.includes(p) && Math.random() > .5) return; if (!foes.has(p)) later(() => say('fight', p.voice), 1); foes.add(p); p.fight = true; p.foeT = 9; p.cd = .8; }
  function panic(at, r) { for (const p of crowd) if (p !== at && !p.home && !p.fight && !p.thief && !p.held && !(p.stun > 0) && p.pos.distanceTo(at.pos) < r) { if (p.who === 'ladka') { p.goal = null; p.wait = 4; p.lookAt = at; p.laugh = 3; continue; } const a = Math.atan2(p.pos.x - at.pos.x, p.pos.z - at.pos.z); for (const o of [0, .6, -.6, 1.2, -1.2]) { const t = { x: p.pos.x + Math.sin(a + o) * 9, z: p.pos.z + Math.cos(a + o) * 9 }; if (clearPath(p.pos, t)) { p.goal = t; p.left = 4; p.panic = 4; break; } } } }
  let hitT = 0, bruises = 0, bruiseT = 0; const foes = new Set();
  let lunge = null; // a hit starts with a step in, so the hand really arrives
  function strike(kind) {
    if (time < hitT || g.hop || g.carry || g.down > 0 || g.sick > 0) return; hitT = time + .5; const p = rival(2.1); swing(me, kind); const pal = [...pals.values()].find(q => !q.look.woman && q.root.parent === scene && q.pos.distanceTo(me.pos) < 2.1 && ahead(q));
    if (pal && !(p && p.pos.distanceTo(me.pos) < pal.pos.distanceTo(me.pos))) { me.yaw = Math.atan2(pal.pos.x - me.pos.x, pal.pos.z - me.pos.z); me.root.rotation.y = me.yaw; g.face = .45; c.netHit(pal.net.i, kind); return later(() => { audio.sfx(kind); pal.reel = .55; stars(pal); g.shake = .15; }, .17); }
    c.netHit('', kind);
    if (!p) { later(() => { audio.sfx('cricket'); say('miss'); }, .5); return; }
    me.yaw = Math.atan2(p.pos.x - me.pos.x, p.pos.z - me.pos.z); me.root.rotation.y = me.yaw; g.face = .45; lunge = { p, t: .16 };
    later(() => { if (g.mode === 'walk' && p.pos.distanceTo(me.pos) <= 2.4) land(p, kind); }, .17);
  }
  function land(p, kind) {
      audio.sfx(kind === 'chappal' ? 'slap' : kind); panic(p, 7); p.reel = .55; p.reelSide = Math.random() < .5 ? 1 : -1; p.goal = null; stars(p); shove(p, me, kind === 'kick' ? .8 : .35); g.shake = kind === 'slap' ? .12 : .2;
      if (!(p.hurtT > time)) p.hp = 3; p.hurtT = time + 12; p.hp -= kind === 'kick' ? 1.5 : 1; crime(2.6, 'You were fighting.'); heat(staff.includes(p) ? 1 : friends.includes(p) ? .12 : .34);
      if (p.hp <= 0) { foes.delete(p); p.fight = false; p.stun = 3.5; p.goal = null; if (p.chase) calm(p); if (!friends.includes(p)) heat(.7); audio.sfx('boom'); laughAt(p, 9, 3); later(() => say('ko', null, true), .5); score(35, 'Knocked out'); event('ko'); if (staff.includes(p)) { g.why = 'You hit a guard!'; for (const q of staff) if (q !== p && q.pos.distanceTo(p.pos) < 40) chase(q); } return; }
      score(5, { slap: 'Chataak!', punch: 'Dhishoom!', kick: 'Dhadaam!', chappal: 'Chappal lagi!' }[kind]); say('hurt', p.voice); if (Math.random() < .35) say('me_hit'); if (staff.includes(p)) { g.why = 'You hit a guard!'; chase(p); } else anger(p);
  }
  // The chappal: flies at the man in front of you, up to 14 m away, and you have a new one a moment later.
  const shoe = new Batch('plain').box('#1c5fc0', .1, .025, .27, 0, 0, 0).beam('#f4f4f4', [-.045, .015, .02], [0, .05, .08], .01).beam('#f4f4f4', [.045, .015, .02], [0, .05, .08], .01).mesh(); shoe.scale.setScalar(1.4); shoe.visible = false; scene.add(shoe); let shot = null, shoeT = 0;
  function throwShoe() {
    if (time < shoeT || g.hop || g.carry || g.down > 0 || g.sick > 0 || g.water) return; shoeT = time + 1.5; const a = g.yaw + Math.PI, off = q => 1 - Math.cos(Math.atan2(q.pos.x - me.pos.x, q.pos.z - me.pos.z) - a), p = fighters().filter(q => q.pos.distanceTo(me.pos) < 14 && off(q) < .12 && line(q)).sort((m, n) => off(m) * 60 + m.pos.distanceTo(me.pos) * .2 - off(n) * 60 - n.pos.distanceTo(me.pos) * .2)[0]; // whoever you look at
    me.yaw = p ? Math.atan2(p.pos.x - me.pos.x, p.pos.z - me.pos.z) : a; me.root.rotation.y = me.yaw; g.face = .45; swing(me, 'slap');
    shot = { p, t: 0, x: me.pos.x, y: me.pos.y + 1.45, z: me.pos.z, vx: Math.sin(me.yaw) * 15, vz: Math.cos(me.yaw) * 15, vy: 1.2 }; shoe.visible = true;
  }
  function stepShoe(dt) {
    if (!shot) return; const s = shot; s.t += dt; if (s.p && !s.miss) { const x = s.p.pos.x - s.x, z = s.p.pos.z - s.z, d = Math.hypot(x, z); if (d < .5) { shot = null; shoe.visible = false; if (g.mode === 'walk') land(s.p, 'chappal'); return; } if (s.t > 1.3) s.miss = true; else { s.vx = x / d * 15; s.vz = z / d * 15; s.vy = (s.p.pos.y + 1.45 - s.y) * 4; } } else s.vy -= 9 * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (blocked(s.x, s.z, .05)) { s.vx = s.vz = 0; s.miss = true; } if (s.y < .04) { s.y = .04; s.vx = s.vz = s.vy = 0; s.miss = true; if (!s.down) { s.down = s.t; audio.sfx('thud'); } if (s.t > s.down + 3) { shot = null; shoe.visible = false; } }
    shoe.position.set(s.x, s.y, s.z); if (!s.down) shoe.rotation.set(s.t * 17, me.yaw, 0);
  }
  function stepFight(dt) {
    if (lunge) { const p = lunge.p, x = p.pos.x - me.pos.x, z = p.pos.z - me.pos.z, d = Math.hypot(x, z), k = Math.max(0, d - .92) * Math.min(1, dt / Math.max(.01, lunge.t)); if (d > .1) { me.pos.x += x / d * k; me.pos.z += z / d * k; settle(me, .35); } if ((lunge.t -= dt) <= 0) lunge = null; }
    if (g.face > 0) g.face -= dt; if (time > bruiseT) bruises = 0;
    for (const p of foes) {
      const d = p.pos.distanceTo(me.pos); p.foeT -= dt; if (p.foeT <= 0 || d > 14 || p.scene || p.held || p.stun > 0 || g.mode !== 'walk' || g.water) { foes.delete(p); p.fight = false; p.wait = 1; continue; }
      if (p.reel > 0) { p.pose = 'idle'; continue; } if (d > 1.05) { walkTo(p, me.pos, 4.2, dt); continue; }
      p.pose = 'guard'; turn(p, Math.atan2(me.pos.x - p.pos.x, me.pos.z - p.pos.z), dt, 9); if ((p.cd -= dt) > 0 || g.down > 0) continue; p.cd = 1.1 + Math.random() * .7; const kind = ['slap', 'punch', 'punch', 'kick'][Math.random() * 4 | 0]; swing(p, kind);
      later(() => { if (g.mode !== 'walk' || g.down > 0 || p.stun > 0 || p.pos.distanceTo(me.pos) > 1.7) return; if (me.duck || g.hop) return score(10, 'Dodged'); audio.sfx(kind); me.reel = .45; stars(me); shove(me, p, .3); g.shake = .3; g.m.dizzy = Math.min(90, g.m.dizzy + 6); bruiseT = time + 9; if (++bruises >= 4) { bruises = 0; g.down = 2.6; audio.sfx('fail'); score(-15, 'You lost the fight'); say('lost_fight', null, true); laughAt(me, 10, 4); for (const q of foes) q.fight = false; foes.clear(); } }, .17);
    }
  }

  // ---------- caught ----------
  function caught(p, why = g.why) {
    g.leaveCart();
    g.rate = Math.max(1, stars5()); staff.forEach(calm); endSmoke(false); g.mode = 'caught'; g.vel.set(0, 0, 0); me.pose = 'idle'; g.by = p; turn(p, Math.atan2(me.pos.x - p.pos.x, me.pos.z - p.pos.z), 1); turn(me, Math.atan2(p.pos.x - me.pos.x, p.pos.z - me.pos.z), 1); p.wait = 30; p.goal = null; p.talk = 3;
    $('caughtwhy').textContent = why; $('payfine').textContent = `Pay the ₹${200 * g.rate} fine`; $('paybribe').textContent = `Slip him ₹${100 * g.rate}`; $('payfine').disabled = g.money < 200 * g.rate; $('paybribe').disabled = g.money < 100 * g.rate; $('caught').hidden = false; g.freePointer = true; document.exitPointerLock?.(); audio.sfx('fail'); say('caught', null, true); $(g.money < 200 * g.rate ? 'bemurga' : 'payfine').focus({ preventScroll: true });
  }
  function done(mode = 'walk') { $('caught').hidden = true; g.freePointer = false; g.mode = mode; g.crime = 0; mercy = time + 9; if (g.by) g.by.wait = 3; if (!TOUCH) $('gl').requestPointerLock?.()?.catch?.(() => {}); hud(); }
  const empty = () => { g.bag = { cig: 0, gutka: 0, bottle: 0 }; g.chew = 0; }, fine = n => { n = Math.min(n, g.money); g.money -= n; empty(); };
  $('payfine').onclick = () => { fine(200 * g.rate); audio.sfx('coin'); toast(`₹${200 * g.rate} fine. Your things are gone too`); done(); };
  $('paybribe').onclick = () => { g.money -= 100 * g.rate; if (Math.random() < .6) { audio.sfx('coin'); say('bribe_ok', null, true); toast('He saw nothing'); } else { say('bribe_no', null, true); fine(200); toast('Wrong man! ₹200 more'); } done(); };
  $('bemurga').onclick = () => { empty(); done('murga'); g.murga = 7; laughAt(me, 12, 6); say('murga', null, true); };
  $('runaway').onclick = () => { const p = g.by; done(); if (Math.random() < .5) { p.stun = 2.5; audio.sfx('thud'); toast('He slipped. Run!'); later(() => staff.forEach(q => { if (q.pos.distanceTo(me.pos) < 30) chase(q); }), 2.4); g.why = 'You ran away from the staff.'; } else { fine(300); audio.sfx('no'); toast('He held your collar. ₹300 fine'); } };

  // ---------- toilets ----------
  function hide(t) {
    const p = staff.filter(p => p.chase && p.pos.distanceTo(me.pos) < 5 && line(p))[0]; g.mode = 'hide'; g.toilet = t; g.vel.set(0, 0, 0); me.pos.set(t.cx, 0, t.cz); audio.sfx('door'); event('toilet'); later(() => say('toilet'), 1.5);
    if (p) { toast('He saw you go in!'); later(() => { if (g.mode === 'hide') { leave(); caught(p); } }, 2.2); } else toast('Nobody can see you here');
  }
  function leave() { const t = g.toilet; me.pos.set(t.x, 0, t.z); me.ok = null; me.yaw = me.root.rotation.y = 0; settle(me, .35); g.mode = 'walk'; trail.length = 0; audio.sfx('door'); }

  // ---------- dares ----------
  function stepDare(dt) {
    if (g.dare) { const b = Math.ceil(g.dare.left); g.dare.left -= dt; if (Math.ceil(g.dare.left) !== b) hud(); if (g.dare.left <= 0) { g.dare = null; nextDare = 40 + Math.random() * 30; audio.sfx('fail'); score(-10, 'Dare lost'); say('dare_fail'); friends.forEach(f => { f.laugh = 3; f.lookAt = me; }); hud(); } }
    else if (g.inside && g.mode === 'walk' && !staff.some(p => p.chase) && (nextDare -= dt) <= 0) { const l = DARES.filter(d => (!d.need || g.bag[d.need] >= d.n) && d.k !== lastDare), d = l[Math.random() * l.length | 0]; lastDare = d.k; g.dare = { ...d, done: 0, left: d.s }; audio.sfx('coin'); say('dare', null, true); toast('Dare: ' + d.t); hud(); }
  }
  let lastDare = '';

  return {
    staff, chase, pull, event, laughAt, crime, strike, heat,
    alarm(x, z, why) { const p = staff.filter(p => !p.chase).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos))[0]; g.why = why; if (!p) return; p.pos.set(x, 0, z); p.ok = null; settle(p); chase(p); audio.sfx('whistle'); say('staff_see', null, true); },
    step(dt) {
      time += dt; stepScenes(dt); stepStaff(dt); stepFight(dt); stepShoe(dt); stepStuff(dt); stepDare(dt);
      for (const p of everyone) { if (p.laugh > 0) { p.laugh -= dt; if (!p.scene && !p.held && p.root.parent === scene) { p.pose = 'laugh'; turn(p, Math.atan2(p.lookAt.pos.x - p.pos.x, p.lookAt.pos.z - p.pos.z), dt, 6); } } p.spitT = Math.max(0, (p.spitT || 0) - dt); p.drinkT = Math.max(0, (p.drinkT || 0) - dt); }
      if (g.mode === 'murga') { me.pose = 'murga'; const d = Math.atan2(Math.sin(me.yaw + .95 - g.yaw), Math.cos(me.yaw + .95 - g.yaw)); g.yaw += d * (1 - Math.exp(-dt * 4)); g.pitch += (-.12 - g.pitch) * (1 - Math.exp(-dt * 4)); // seen from the front, where it hurts
        if ((g.murga -= dt) <= 0) { g.mode = 'walk'; me.pose = 'idle'; score(-15, 'Everyone saw that'); } }
    },
    action(near) {
      if (g.mode === 'hide') return ['Come out', leave];
      if (g.mode !== 'walk') return null;
      if (near(PAAN.x, PAAN.z + 1.7, 2)) { const k = g.shop || 'cig', [name, cost] = ITEMS[k]; return [`Buy ${name.toLowerCase()} ₹${cost}`, () => { if (g.money < cost) { audio.sfx('no'); return toast('Not enough money'); } if (g.bag[k] >= 3) return toast('Three is enough'); if (!g.met) { g.met = true; say('paan', null, true); } g.money -= cost; g.bag[k]++; g.hidden = false; audio.sfx('coin'); toast(k === 'bottle' ? 'Hide it before the gate' : 'Tobacco is bad for you. Hide it before the gate'); hud(); }]; }
      const t = TOILETS.find(t => near(t.x, t.z, 1.4)); return t ? ['Hide in the toilet', () => hide(t)] : null;
    },
    chips(near) {
      const l = [], n = g.bag; if (g.mode !== 'walk' && g.mode !== 'hide') return l;
      if (near(PAAN.x, PAAN.z + 1.7, 2)) l.push(['KeyN', 'N', 'Next item']); else if (!g.inside && !g.hidden && n.cig + n.gutka + n.bottle) l.push(['KeyH', 'H', 'Hide in socks']);
      if (g.water) return l; if (g.mode === 'walk' && rival(2.1)) l.push(['KeyT', 'T', 'Thappad'], ['KeyP', 'P', 'Punch'], ['KeyK', 'K', 'Kick']); if (n.cig || g.smoke > 0) l.push(['KeyO', 'O', g.smoke > 0 ? 'Throw it away' : 'Smoke']); if (g.chew > 0 || n.gutka) l.push(['KeyG', 'G', g.chew > 0 ? 'Spit gutka' : 'Eat gutka']); if (n.bottle) l.push(['KeyB', 'B', 'Bottle']); if (g.mode === 'walk' && !(g.chew > 0)) l.push(['KeyZ', 'Z', 'Spit']); if (g.mode === 'walk') l.push(['KeyJ', 'J', 'Joota throw']);
      if (g.mode === 'walk' && this.victim()) l.push(['KeyU', 'U', 'Utaro pant']); return l;
    },
    victim: () => [...friends, ...pals.values()].filter(f => f.pant && !f.scene && !f.held && f.root.parent === scene && f.pos.distanceTo(me.pos) < 2.8).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos))[0],
    shopping(near) { if (!near(PAAN.x, PAAN.z + 1.7, 2)) return false; const l = Object.keys(ITEMS); g.shop = l[(l.indexOf(g.shop || 'cig') + 1) % 3]; return true; },
    press(code, near) {
      if (g.mode !== 'walk' && g.mode !== 'hide') return;
      if (g.mode === 'walk' && !g.water) { if (code === 'KeyT') return strike('slap'); if (code === 'KeyP') return strike('punch'); if (code === 'KeyZ') return spit(); if (code === 'KeyJ') return throwShoe(); if (code === 'KeyK') return strike('kick'); }
      if (code === 'KeyH' && g.item !== 'pichkari') { if (!near(PAAN.x, PAAN.z + 1.7, 2) && !g.inside && !g.hidden && g.bag.cig + g.bag.gutka + g.bag.bottle) { g.hidden = true; toast('Hidden in your socks'); audio.sfx('spit'); hud(); } }
      if (code === 'KeyO') smoke(); if (code === 'KeyG') gutka(); if (code === 'KeyB') drink();
    },
    gate() { // the guard checks your pockets; true = go in
      if (!(g.bag.cig + g.bag.gutka + g.bag.bottle)) return true; const hidden = g.hidden; g.hidden = false;
      if (!frisk(hidden, Math.random())) { score(30, 'Smuggled in'); return true; }
      empty(); audio.sfx('no'); say('frisk', null, true); score(-20, 'The guard took everything'); return true;
    },
    pocket: () => Object.entries(ITEMS).filter(([k]) => g.bag[k]).map(([k, [n]]) => `${g.bag[k]} ${n.toLowerCase()}`).join(', '),
  };
}
