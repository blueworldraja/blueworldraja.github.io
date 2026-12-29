import * as THREE from 'three';
import { Batch, sign, buildWorld, drawLogo, BINS, BENCHES, STALL, BOUNDS, POOLS, LAKES, floorAt } from './world.js';
import { buildRides, YARDS } from './rides.js';
import { buildMore, ZONES, LAND, RACKS } from './more.js';
import { loadAnimals, buildAnimals } from './animals.js';
import { Person, LOOKS, CROWD, HEROES, loadPeople } from './people.js';
import { LINES } from './lines.js';
import { buildWeather } from './weather.js';
import { buildNight } from './night.js';
import { buildDrone } from './drone.js';
import { buildFar } from './far.js';
import { buildJets } from './jets.js';
import { buildBlur, buildContact, buildSky, wet as wetGround } from './look.js';
import { buildAds } from './ads.js';
import { buildHoli } from './holi.js';
import { buildMonkeys } from './monkeys.js';
import { buildTraffic } from './traffic.js';
import { buildBirds } from './birds.js';
import { startPhoto } from './photo.js';
import { startExtras } from './extras.js';
import { startStory } from './story.js';
import { buildFair, startFair, STALLS } from './fair.js';
import { buildDress, startDress, COUNTER, ROOMS, CROWD_AT } from './dress.js';
import { buildCarts, startCarts, model as cartModel } from './cart.js';
import { buildFun, MATS } from './fun.js';
import { buildDecor, CARTS, BALLOONS } from './decor.js';
import { buildMasti, startMasti, PAAN, TOILETS } from './masti.js';
import { connect, cleanCode, cleanText } from './net.js';
import { box, rail, boxes, circles, pushOut, settle, blocked, clearPath, camReach } from './collide.js';
import { newMeters, stepMeters, dizzyLevel, cutLine, clamp } from './state.js';
import * as audio from './audio.js';

const best = Number(localStorage.getItem('jalwa')) || 0;
const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
const TOUCH = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch'); document.body.classList.toggle('touch', TOUCH);
let ratio = Math.min(devicePixelRatio, TOUCH ? 1 : 1.25);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = .92;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .12, 520);
const resize = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

{ const c = $('logo'); c.width = 1024; c.height = 768; drawLogo(c.getContext('2d'), 1024, 768); }
await Promise.all([loadAnimals(), loadPeople(k => { $('boot').style.setProperty('--load', k * .85); }, !TOUCH)]);
const { sun, sunDir, animate } = buildWorld(scene), rides = buildRides(scene), more = buildMore(scene); rides.push(...more); if (TOUCH) sun.shadow.mapSize.set(1024, 1024);
const DRINKS = { x: 4.6, z: 33.5 }; // the mango drink table just inside the gate
{ const { x, z } = DRINKS, b = new Batch('wood').box('#fff', 2.6, .08, 1, x, .92, z); for (const X of [-1.2, 1.2]) for (const Z of [-.4, .4]) b.box('#8a6a50', .07, .9, .07, x + X, .45, z + Z); b.use('plain').box('#ffb400', 2.64, .5, .03, x, .7, z + .52).box('#1f8a3b', 2.64, .1, .035, x, .46, z + .52);
  for (let i = 0; i < 27; i++) b.box('#ffb400', .075, .13, .05, x - 1.05 + (i % 9) * .19, 1.03, z - .3 + (i / 9 | 0) * .2).box('#1f8a3b', .077, .035, .052, x - 1.05 + (i % 9) * .19, .985, z - .3 + (i / 9 | 0) * .2).box('#fff', .008, .08, .008, x - 1.05 + (i % 9) * .19, 1.13, z - .3 + (i / 9 | 0) * .2); b.box('#2f6fc4', .5, .36, .4, x + .95, 1.14, z);
  box(x - 1.3, z - .5, x + 1.3, z + .5, 1.1); scene.add(b.mesh(), sign(['COLD MANGO DRINK', 'free with your band'], 2.4, .44, '#1f8a3b', '#fff', x, .74, z + .56)); }
buildDress(scene); buildMasti(scene); buildFair(scene, rides); buildDecor(scene, rides); const carts = buildCarts(scene), traffic = buildTraffic(scene, TOUCH); buildContact();
const weather = buildWeather(scene, sun, TOUCH, buildSky(scene, sunDir, TOUCH)), night = buildNight(scene, rides, TOUCH, n => audio.sfx(n)); let raining = false, dark = false, skyTime;
const ALL = [...rides, ...ZONES]; // everything that counts as visited
const gateBar = rail(-4.9, 39.7, 4.9, 40.3);
const bar = new THREE.Mesh(new THREE.BoxGeometry(9.8, .14, .14), new THREE.MeshStandardMaterial({ color: '#e2374f' })); bar.position.set(0, 1.05, 40); scene.add(bar);

// ---------- people ----------
const everyone = [];
const spawn = (look, x, z, yaw = 0, name) => { const p = new Person(look); p.name = name; p.who = look.kind || name; p.yaw = yaw; p.root.rotation.y = yaw; p.pos.set(x, 0, z); scene.add(p.root); everyone.push(p); return p; };
const pick = a => a[Math.random() * a.length | 0];
const me = spawn(LOOKS.player, 0, 64, Math.PI, 'player');
const friends = ['golu', 'pintu', 'lala', 'bablu'].map((n, i) => { const f = spawn(LOOKS[n], -3 + i * 2, 66, Math.PI, n); f.route = []; return f; });
const guard = spawn(LOOKS.guard, 4.2, 41.6, 0, 'guard'); circles.push({ x: 4.2, z: 41.6, r: .3, rz: .3, h: 1.8 });
spawn(LOOKS.clerk, -14, 45.02, 0, 'clerk').pos.z = 44.2; spawn(LOOKS.nimbu, STALL.x, STALL.z - 1.35, 0, 'nimbu'); circles.push({ x: STALL.x, z: STALL.z - 1.35, r: .3, rz: .3, h: 1.8 });

{ const u = CROWD.findIndex(c => c.kind === 'uncle'), p = spawn(CROWD[u], PAAN.x, PAAN.z - 1.3, 0, 'paan'); p.who = 'paan'; circles.push({ x: PAAN.x, z: PAAN.z - 1.3, r: .3, rz: .3, h: 1.8 }); }
for (const [i, c] of CARTS.entries()) { const men = CROWD.filter(c => c.kind !== 'aunty'), p = spawn(men[(i * 4 + 1) % men.length], c.x + .45, c.z - 1.15, 0, 'vendor'); c.man = p; }
for (const [i, s] of STALLS.entries()) { const men = CROWD.filter(c => c.kind !== 'aunty'), x = s.x + (s.id === 'bell' ? 1.5 : s.id === 'cricket' ? 2.9 : 1.85), z = s.z + (s.id === 'bell' ? -.4 : s.id === 'cricket' ? .6 : -.75); spawn(men[(i * 3 + 2) % men.length], x, z, 0, 'vendor'); circles.push({ x, z, r: .3, rz: .3, h: 1.8 }); }
for (const [i, [x, z, r]] of BENCHES.entries()) if (i % 2 && (!TOUCH || i % 4 === 1)) for (const s of [-.45, .45]) { const p = spawn(CROWD[(i * 5 + (s > 0 ? 3 : 0)) % CROWD.length], x + Math.cos(r) * s, z - Math.sin(r) * s, r, 'vendor'); p.pos.y = -.36; p.held = true; p.pose = 'sit'; } // people resting
const server = spawn(CROWD[0], DRINKS.x, DRINKS.z - .95, 0, 'vendor'); server.who = 'frooti'; spawn(LOOKS.clerk, COUNTER.x, COUNTER.z - 2.4, 0, 'vendor').who = 'dress'; for (const { x, z } of [DRINKS, { x: COUNTER.x, z: COUNTER.z - 1.45 }]) circles.push({ x, z: z - .95, r: .3, rz: .3, h: 1.8 });
for (const [i, [x, z]] of CROWD_AT.entries()) { const p = spawn(CROWD[[2, 5, 0, 9][i]], x, z, Math.PI, 'vendor'); p.jostle = i; } // the scrum at the dress counter
const slotZ = i => 46.2 + i * .98, SLOTS = 7;
const queue = Array.from({ length: SLOTS }, (_, i) => { const p = spawn(CROWD[(i * 3 + 5) % CROWD.length], -14, slotZ(i), Math.PI); p.route = []; return p; });

const nodes = []; // open spots people stroll between
for (let x = -136; x <= 148; x += 6.7) for (let z = -236; z <= 35; z += 5) if (!blocked(x, z, 1.1)) nodes.push({ x, z });
const inYard = n => YARDS.some(([a, b, c, d]) => n.x > a && n.x < c && n.z > b && n.z < d) || n.x > -125 && n.x < -96 && n.z > -109 && n.z < -86; // fenced off, or in the maze
const spots = (() => { // only what you can walk to from the gate
  const all = nodes.filter(n => !inYard(n)), left = new Set(all), go = [all.reduce((a, b) => Math.hypot(a.x, a.z - 30) < Math.hypot(b.x, b.z - 30) ? a : b)], ok = []; left.delete(go[0]);
  while (go.length) { const n = go.pop(); ok.push(n); for (const m of left) if (Math.abs(m.x - n.x) < 7 && Math.abs(m.z - n.z) < 11 && clearPath(n, m)) { left.delete(m); go.push(m); } } return ok;
})();
const birds = buildBirds(scene, spots, TOUCH, n => audio.sfx(n));
const crowd = Array.from({ length: TOUCH ? 26 : 72 }, (_, i) => { const near0 = spots.filter(n => Math.hypot(n.x, n.z - 5) < 60), s = pick(near0), p = spawn(CROWD[i % CROWD.length], s.x + Math.random(), s.z + Math.random(), Math.random() * 6); p.wait = Math.random() * 4; p.pace = 1 + Math.random() * .5; return p; });

for (let i = 0; i < (TOUCH ? 8 : 16); i++) { const z = ZONES.filter(z => z.deep)[i % 5], a = i * 2.4, p = spawn(CROWD[(i * 5 + 2) % CROWD.length], z.x + Math.cos(a) * z.r * .6, z.z + Math.sin(a) * z.rz * .6, a); Object.assign(p, { home: z, wait: i % 4, pace: .8 }); crowd.push(p); } // people already in the pools
for (const r of rides) { // strangers already on the rides; the first five seats are for our group
  r.riders = r.seats.map((s, i) => {
    if (i < 5 || Math.random() < (['wheel', 'ship', 'coaster'].includes(r.id) ? (r.id === 'wheel' ? .45 : .1) : TOUCH ? .85 : .6)) return null;
    const p = new Person(pick(CROWD)); p.pose = 'sit'; p.sit = s.userData.sit; s.add(p.root); p.root.position.y = -.92; return p;
  });
}
const sitOn = (p, s) => { s.add(p.root); p.root.position.set(0, -.92, 0); p.root.rotation.y = 0; p.pose = 'sit'; p.sit = s.userData.sit; };
const standAt = (p, x, z, yaw) => { scene.add(p.root); p.pos.set(x, 0, z); p.yaw = yaw; p.root.rotation.y = yaw; p.pose = 'idle'; p.root.visible = true; };

// ---------- game state ----------
const g = { on: false, said: {}, drank: 0, mode: 'walk', money: 1500, points: 0, ticket: false, inside: false, done: new Set(), slot: -1, ride: null, m: newMeters(), yaw: 0, pitch: -.12, look: { x: 0, y: 0 }, outside: false, vel: V(0, 0, 0), dist: 4.2, eye: 1.6, up: 0, busy: false, down: 0, sick: 0, vomitIn: 0, fainted: false, won: false, done2: new Set(), water: null, under: 0, air: 1, carry: null };
const stick = { x: 0, y: 0, on: false }, keys = {}, trail = [];

let masti = null, wheels = null, fair = null, story = null, extras = null, dress = null; const camYaw = { t: 0 };
let said = 0; let talking = false; const waiting = [];
const NAMES = { golu: 'Golu', pintu: 'Pintu', lala: 'Lala', bablu: 'Bablu', guard: 'Guard', clerk: 'Ticket wala', nimbu: 'Nimbu wala', paan: 'Paan wala', frooti: 'Frooti wala', dress: 'Dress wala', uncle: 'Chacha', aunty: 'Aunty', ladka: 'Launda', ladki: 'Ladki', player: 'Tum' };
let spice = 1; // 0 Family, 1 Normal, 2 Adult: never saved, so every visit starts at Normal
function pickLine(trigger, who) {
  let c = LINES[trigger].filter(l => (!who || l.who === who) && l.spice <= spice); if (!c.length && who === 'ladki') return pickLine(trigger, 'aunty'); if (spice === 2 && Math.random() < .8 && c.some(l => l.spice === 2)) c = c.filter(l => l.spice === 2);
  c.sort((a, b) => (a.said || 0) - (b.said || 0)); return pick(c.slice(0, Math.ceil(c.length / 2))); // from the half heard longest ago
}
function say(trigger, who, now) {
  const l = pickLine(trigger, who); if (!l) return; l.said = ++said;
  if (now) waiting.length = 0;
  if (waiting.length < 2) waiting.push(l);
  if (!talking) nextLine();
}
function nextLine() {
  const l = waiting.shift(); if (!l) { talking = false; $('sub').textContent = ''; return; }
  talking = true;
  const name = document.createElement('b'); name.textContent = NAMES[l.who] + ': '; $('sub').replaceChildren(name, l.ro);
  const near = everyone.filter(p => p.voice === l.who && p.root.parent === scene).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos))[0];
  if (near) near.talk = 2.5;
  const she = l.who === 'player' && me.look.woman;
  const dx = near && near !== me ? near.pos.x - camera.position.x : 0, dz = near && near !== me ? near.pos.z - camera.position.z : 0, far = Math.hypot(dx, dz), side = far > 1 ? (dx * camera.matrixWorld.elements[0] + dz * camera.matrixWorld.elements[2]) / far : 0;
  audio.speak(she ? { ...l, who: 'didi', id: l.id + '_f' } : l, () => { talking = false; $('sub').textContent = ''; nextLine(); }, side, far);
}
let toastT; const toast = t => { $('toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => $('toast').textContent = '', 2600); };
const score = (n, why) => { g.points = Math.max(0, g.points + n); if (g.points > best) try { localStorage.setItem('jalwa', g.points); } catch { /* private window */ } toast(`${why}  ${n > 0 ? '+' : ''}${n} points`); hud(); };
const goal = () => !g.ticket ? { x: -14, z: 56 } : !g.inside ? { x: 0, z: 41 } : g.story?.m && story.target() || nextRide();
const nextRide = () => ALL.filter(r => !g.done.has(r.id)).map(r => ({ x: r.door.x, z: r.door.z, name: r.name, d: r.door.distanceToSquared(me.pos) })).sort((a, b) => a.d - b.d)[0];
function hud() {
  $('money').textContent = '₹' + g.money; $('points').textContent = 'Points ' + g.points;
  const next = nextRide(), list = [...(g.inside ? [] : [['Buy a ticket', g.ticket], ['Show it at the gate', g.inside]]), [`Rides and pools: ${g.done.size} of ${ALL.length}`, g.done.size === ALL.length]]; if (g.inside && next) list.push(['Next: ' + next.name, false]); if (story?.line) list.unshift([story.line, false]); else if (g.inside && story?.target()) list.unshift([`${story.number}: go to the yellow light`, false]); if (g.dare) list.push([`Dare: ${g.dare.t}${g.dare.n > 1 ? ` ${g.dare.done}/${g.dare.n}` : ''} (${Math.max(0, Math.ceil(g.dare.left))} s)`, false]); $('pocket').textContent = masti?.pocket() ? 'Pocket: ' + masti.pocket() + (g.hidden ? ' (in socks)' : '') : '';
  $('tasks').replaceChildren(...list.map(([t, ok]) => { const li = document.createElement('li'); li.textContent = (ok ? '✓ ' : '○ ') + t; li.className = ok ? 'ok' : ''; return li; }));
}
const later = (f, s) => { timers.push({ f, s }); }, timers = []; // game time, so pause works
function fade(f) { if (g.busy) return; g.busy = true; $('fade').style.opacity = 1; later(() => { f(); $('fade').style.opacity = 0; g.busy = false; }, .45); }

// ---------- ticket line ----------
const inLine = () => queue.filter(p => p !== me);
function joinLine(front) {
  g.mode = 'queue'; if (front) { queue.splice(1, 0, me); queue[2].stun = 1.4; me.route = [{ x: -12, z: 46.4 }]; audio.sfx('thud'); } else { queue.push(me); me.route = [{ x: -14, z: 55.6 }]; } g.slot = queue.indexOf(me); say(front ? 'shove' : 'line_join', front ? queue[2].who : null, true);
  nextServe = 3.5;
}
function leaveLine() { queue.splice(queue.indexOf(me), 1); g.mode = 'walk'; trail.length = 0; friends.forEach(f => f.route = []); }
let nextServe = 4;
function serve(dt) {
  if (queue[0] === me || (nextServe -= dt) > 0) return;
  nextServe = 3.2 + Math.random();
  const p = queue.shift(); if (!p) return;
  p.route = [{ x: -11.6, z: 46.6 }, { x: -11.4, z: 57 }, { x: -18 - Math.random() * 3, z: 58 }]; p.leaving = 9; leavers.push(p);
}
const leavers = [];
function stepLine(dt) {
  serve(dt);
  queue.forEach((p, i) => {
    p.slotNow = i;
    if (p.stun > 0) { p.stun -= dt; p.pose = 'fall'; return; }
    if (!p.route.length) walkTo(p, { x: -14, z: slotZ(i) }, 1.5, dt, Math.PI); else followRoute(p, 2.2, dt);
  });
  for (let i = leavers.length - 1; i >= 0; i--) { const p = leavers[i]; followRoute(p, 1.7, dt); if (!p.route.length) { leavers.splice(i, 1); p.route = [{ x: -14, z: 56 }]; queue.push(p); } }
}

// ---------- movement ----------
const turn = (p, yaw, dt, k = 9) => { let d = (yaw - p.yaw + Math.PI) % (Math.PI * 2); if (d < 0) d += Math.PI * 2; p.yaw += (d - Math.PI) * (1 - Math.exp(-dt * k)); p.root.rotation.y = p.yaw; };
function walkTo(p, t, speed, dt, face) {
  const dx = t.x - p.pos.x, dz = t.z - p.pos.z, d = Math.hypot(dx, dz);
  if (d < .12) { p.pose = 'idle'; p.speed = 0; if (face !== undefined) turn(p, face, dt); return true; }
  const s = Math.min(speed, d * 3 + .2); p.pos.x += dx / d * Math.min(d, s * dt); p.pos.z += dz / d * Math.min(d, s * dt);
  p.pose = 'walk'; p.speed = s; turn(p, Math.atan2(dx, dz), dt); return false;
}
const followRoute = (p, speed, dt) => { const t = p.route[0]; if (t && (walkTo(p, t, speed, dt) || Math.hypot(t.x - p.pos.x, t.z - p.pos.z) < .5)) p.route.shift(); }; // close is enough, someone may stand on the spot
function stroll(p, dt) {
  if (p.held || p.scene || p.fight || p.thief) return;
  if (p.stun > 0) { p.stun -= dt; p.pose = 'fall'; return; }
  if (!p.home && p.pos.distanceToSquared(me.pos) > 6400 && /walk|drive/.test(g.mode)) { const c = spots.filter(n => { const d = Math.hypot(n.x - me.pos.x, n.z - me.pos.z); return d > 45 && d < 70 && (n.x - me.pos.x) * Math.sin(g.yaw) + (n.z - me.pos.z) * Math.cos(g.yaw) > 0; }); if (c.length) { const n = pick(c); p.pos.set(n.x, 0, n.z); p.goal = null; } } // the crowd follows you round the big park, and arrives behind your back
  if (p.panic > 0) p.panic -= dt;
  if (p.goal) {
    if (walkTo(p, p.goal, p.panic > 0 ? 4.6 : p.pace, dt)) p.goal = null;
    if ((p.left -= dt) < 0) p.goal = null;
  } else if ((p.wait -= dt) < 0) {
    p.wait = 1 + Math.random() * 6;
    if (p.home) { const z = p.home, a = Math.random() * 6.28, k = Math.sqrt(Math.random()) * .65, t = { x: z.x + Math.cos(a) * z.r * k, z: z.z + Math.sin(a) * z.rz * k }; if (z.id === 'raindance' || Math.random() < .4) p.dancing = 5; else if (clearPath(p.pos, t)) { p.goal = t; p.left = 8; } return; }
    for (let i = 0; i < 12; i++) { const n = p.near?.length && i < 9 ? pick(p.near) : pick(p.near = spots.filter(q => Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 22).concat(spots[0])), d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z); if (d > 3 && d < 22 && clearPath(p.pos, n)) { p.goal = { x: n.x + Math.random() * .8 - .4, z: n.z + Math.random() * .8 - .4 }; p.left = d / p.pace + 3; break; } }
  } else p.pose = p.dancing > 0 ? 'dance' : 'idle';
  p.dancing = Math.max(0, (p.dancing || 0) - dt);
}
let bumpT = 0;
const STILL = new Set([guard, ...everyone.filter(p => p.name === 'clerk' || /^(nimbu|paan|vendor)$/.test(p.name))]);
function separate() { // people never stand inside each other
  const a = [...everyone, ...pals.values()].filter(p => p.root.parent === scene && !p.held && !p.fly && !(p === me && /air|dead|wait|hide|drive|game/.test(g.mode)));
  const still = a.map(p => STILL.has(p) || !!p.net || queue.includes(p) || p === me && g.mode !== 'walk');
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
    const p = a[i], q = a[j]; if (still[i] && still[j]) continue;
    let dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d >= .7) continue;
    if (d < .01) { dx = Math.cos(i + j); dz = Math.sin(i + j); d = 1; q.pos.x += dx * .02; q.pos.z += dz * .02; } // exactly on top of each other: pick a side
    const k = (.7 - Math.min(d, .69)) / d, kp = still[i] ? 0 : still[j] ? 1 : p === me ? .25 : .5; p.pos.x -= dx * k * kp; p.pos.z -= dz * k * kp; q.pos.x += dx * k * (1 - kp); q.pos.z += dz * k * (1 - kp);
    if (p === me && q.pace && g.vel.length() > 2 && time > bumpT) { bumpT = time + 7; audio.sfx('thud'); if (LINES.bump.some(l => l.who === q.who)) say('bump', q.voice); }
  }
  a.forEach((p, i) => { if (!still[i]) settle(p); });
}
function moveMe(dt) {
  if (g.down > 0) { g.down -= dt; me.pose = 'fall'; g.vel.set(0, 0, 0); return; }
  if (g.sick > 0) { g.sick -= dt; me.pose = 'vomit'; g.vel.set(0, 0, 0); return; }
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const fl = floorAt(me.pos.x, me.pos.z, me.pos.y), duck = me.duck = !!keys.KeyC && !g.hop && !g.water && !g.carry;
  if (!g.hop && me.pos.y - fl > .9) { g.hop = true; g.vy = 0; g.top = me.pos.y; }
  if (g.hop) { g.vy -= (13 - (g.balloons || 0) * 1.3) * dt; if (g.balloons === 6 && keys.Space) g.vy = Math.max(g.vy, me.pos.y < 14 ? Math.min(2.6, g.vy + 9 * dt) : 0); me.pos.y += g.vy * dt; g.top = Math.max(g.top, me.pos.y); if (me.pos.y <= fl && g.vy < 0) { me.pos.y = fl; if (land(g.top - fl)) return; } }
  me.pass = duck || g.hop && me.pos.y - fl > .4 && me.pos.y - fl + .35;
  const n = Math.hypot(f, s) || 1, push = Math.hypot(stick.x, stick.y), run = stick.on ? push > .8 : keys.ShiftLeft || keys.ShiftRight;
  // Running is the normal pace and never runs out. Shift, or the stick pushed right out, is the fast run.
  const top = duck ? 1.7 : run ? g.rocket ? 14 : 10.5 : stick.on ? 2 + push * 4 : 6, diz = clamp((g.m.dizzy - 40) / 50);
  const want = V((-Math.sin(g.yaw) * f + Math.cos(g.yaw) * s) / n * top, 0, (-Math.cos(g.yaw) * f - Math.sin(g.yaw) * s) / n * top);
  if (g.hop && g.leap && !f && !s && !stick.on) want.set(-Math.sin(g.yaw) * 3.2, 0, -Math.cos(g.yaw) * 3.2); // a jump always goes forward
  if ((f || s) && diz) { const w = Math.sin(time * 1.9) * diz * 1.9; want.x += Math.cos(g.yaw) * w; want.z -= Math.sin(g.yaw) * w; if (Math.random() < dt * diz * (run ? .45 : .14)) fall(); }
  if (stick.on) want.set(Math.cos(g.yaw) * stick.x + Math.sin(g.yaw) * stick.y, 0, -Math.sin(g.yaw) * stick.x + Math.cos(g.yaw) * stick.y).multiplyScalar(top / (push || 1));
  if ((camYaw.t -= dt) <= 0 && !g.hop) { const side = stick.on ? stick.x : s / n, ahead = stick.on ? -stick.y : f / n; if (ahead > -.4) g.yaw -= side * 1.9 * dt; } // the view turns with you, so one thumb or the arrow keys are enough
  const depth = g.water && !g.hop ? -floorAt(me.pos.x, me.pos.z) : 0; g.crawl = depth > .7 && run && !g.under && !g.carry && g.item !== 'tube' && want.length() > 1; // Shift in deep water: swim on top
  if (g.water) want.clampLength(0, g.under ? 2.6 : g.crawl ? 4.4 : Math.max(2, 5.5 - depth * 3.4));
  g.vel.lerp(want, 1 - Math.exp(-dt * 10));
  for (let i = 0; i < 2; i++) { me.pos.x += g.vel.x * dt / 2; me.pos.z += g.vel.z * dt / 2; settle(me, .35); }
  if (me.pass && time > overT && boxes.some(b => b.low && me.pos.x > b.x0 && me.pos.x < b.x1 && me.pos.z > b.z0 && me.pos.z < b.z1) || me.pass && time > overT && circles.some(c => c.low && Math.abs(Math.hypot((me.pos.x - c.x) / c.r, (me.pos.z - c.z) / c.rz) - 1) * c.r < .15)) { overT = time + 4; if (g.inside) { masti.event('fence'); masti.crime(2.5, 'You climbed over a fence.'); score(10, 'Over the fence'); } }
  if (!g.inside && me.pos.z < 39.2 && Math.abs(me.pos.x) < 5) { g.inside = g.ticket = true; boxes.splice(boxes.indexOf(gateBar), 1); score(60, 'In without a ticket!'); masti.alarm(-7, 31, 'You came in without a ticket.'); later(() => say('park_in'), 5); hud(); }
  const v = me.speed = g.vel.length(); g.still = v > .3 ? 0 : (g.still || 0) + dt; g.fastT = v > 8 ? (g.fastT || 0) + dt : 0; if (g.still > 14) { g.still = -20; say('me_idle'); } if (g.fastT > 3) { g.fastT = -25; say('me_run'); }
  if (v > .5 && !g.hop && (g.walked = (g.walked || 0) + v * dt) > (duck ? .5 : v > 4 ? 1.15 : .78)) { g.walked = 0; audio.sfx(g.water ? 'wade' : 'step'); if (!g.water) fun.foot(v); }
  if (g.face > 0 && !g.hop) { me.pose = 'guard'; }
  else if (g.hop || duck) { me.pose = g.hop ? 'jump' : 'duck'; if (v > .3) turn(me, Math.atan2(g.vel.x, g.vel.z), dt, 12); }
  else if (g.under || g.crawl) { me.pose = 'swim'; if (v > .3) turn(me, Math.atan2(g.vel.x, g.vel.z), dt, 6); }
  else if (g.carry || (g.five = Math.max(0, (g.five || 0) - dt)) > 0) { me.pose = 'lift'; if (v > .3) turn(me, Math.atan2(g.vel.x, g.vel.z), dt, 12); }
  else if (depth > .6) { me.pose = 'wade'; if (v > .3) turn(me, Math.atan2(g.vel.x, g.vel.z), dt, 8); }
  else if (v > .3) { me.pose = 'walk'; turn(me, Math.atan2(g.vel.x, g.vel.z), dt, 12); }
  else if (keys.KeyN || (g.bearDance = Math.max(0, (g.bearDance || 0) - dt)) > 0) { me.pose = 'dance'; if (time > danceT) { danceT = time + 9; say('dance'); friends.forEach(p => p.dancing = 7); crowd.forEach(p => { if (p.pos.distanceTo(me.pos) < 7) { p.goal = null; p.wait = 6; p.dancing = 6; } }); if (!g.danced) { g.danced = true; score(30, 'Snake dance!'); } masti.event('dance'); } }
  else me.pose = 'idle';
  const last = trail[trail.length - 1]; if (!last || Math.hypot(last.x - me.pos.x, last.z - me.pos.z) > .35) { trail.push({ x: me.pos.x, z: me.pos.z }); if (trail.length > 60) trail.shift(); }
}
let danceT = 0, overT = 0, hitT = 0;
function jump() { if (fun.flip()) return; if (g.hop || g.down > 0 || g.sick > 0 || g.carry || g.water && g.water.deep > .4) return; g.hop = true; g.leap = g.balloons !== 6; g.vy = 6.2; g.top = me.pos.y; audio.sfx(Math.random() < .25 ? 'boing' : 'whoosh'); }
function land(drop) { // true when it hurt
  if (fun.land()) return false;
  g.hop = g.leap = false; g.vy = 0; if (drop < 3.2) { audio.sfx('step'); return false; } if (g.balloons === 6) { audio.sfx('step'); return false; } audio.sfx('thud');
  if (drop > 7) { die(`${NAMES.player} fell from ${Math.round(drop)} metres.`); return true; }
  g.down = 2.6; g.m.dizzy = Math.min(100, g.m.dizzy + 30); score(-10, 'That hurt'); return true;
}
function stepHits() { // stand in the way of a moving ride and it knocks you over
  for (const r of rides) {
    if (r.dark || r.door.distanceToSquared(me.pos) > 3600) continue; const e = r.near ??= r.seats.map(() => V(0, 1e4, 0));
    r.seats.forEach((s, i) => { const m = s.matrixWorld.elements, x = m[12], y = m[13], z = m[14], o = e[i], moved = Math.hypot(x - o.x, z - o.z, y - o.y); o.set(x, y, z);
      if (time > hitT && g.mode === 'walk' && moved > .012 && moved < 2 && Math.hypot(x - me.pos.x, z - me.pos.z) < .85 && Math.abs(y - me.pos.y - .9) < .95) { hitT = time + 4; g.down = 2; g.hop = false; audio.sfx('thud'); g.m.dizzy = Math.min(100, g.m.dizzy + 15); const a = Math.atan2(me.pos.x - r.door.x, me.pos.z - r.door.z - 6); me.pos.x += Math.sin(a) * .7; me.pos.z += Math.cos(a) * .7; settle(me, .35); say('bump'); toast('Stay out of the way of the ride!'); } });
  }
}
function stepFriends(dt) {
  friends.forEach((f, i) => {
    if (f.root.parent !== scene || f.held || f.fly || f.scene || f.fight) return; if (f.stun > 0) { f.stun -= dt; f.pose = 'fall'; return; }
    if (f.route.length) return followRoute(f, 3, dt);
    if (f.pos.distanceTo(me.pos) > 45 && g.mode === 'walk') { const c = spots.filter(n => { const d = Math.hypot(n.x - me.pos.x, n.z - me.pos.z); return d > 18 && d < 34; }); if (c.length) { const n = pick(c); f.pos.set(n.x, 0, n.z); f.ok = f.goal = null; settle(f); } } // they go about on their own, but never too far to find
    f.pace = 1.4; f.wait ??= i * 2; stroll(f, dt);
  });
}
function fall() { if (g.down > 0) return; g.down = 2.2; audio.sfx('thud'); say('fall'); }

// ---------- vomit ----------
const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 6, 5), new THREE.MeshStandardMaterial({ color: '#b9b23a', roughness: .3 }), 90), dropData = [], dm = new THREE.Matrix4();
drops.frustumCulled = false; scene.add(drops); for (let i = 0; i < 90; i++) drops.setMatrixAt(i, dm.makeScale(0, 0, 0));
const puddles = [];
function vomit() {
  g.sick = 2.4; audio.sfx('ulti');
  const bin = BINS.find(([x, z]) => Math.hypot(x - me.pos.x, z - me.pos.z) < 2);
  if (bin) me.yaw = Math.atan2(bin[0] - me.pos.x, bin[1] - me.pos.z);
  const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
  me.root.rotation.y = me.yaw;
  dropData.length = 0;
  for (let i = 0; i < 90; i++) dropData.push({ t: -.35 - (i / 30 | 0) * .6 - Math.random() * .3, x: me.pos.x + fx * .55, z: me.pos.z + fz * .55, vx: fx * (.7 + Math.random() * .5) + Math.random() * .4 - .2, vz: fz * (.7 + Math.random() * .5) + Math.random() * .4 - .2 });
  if (bin) { say('vomit_bin'); score(20, 'Vomited in the bin'); }
  else {
    say('vomit'); score(-20, 'Vomited on the ground');
    const m = new THREE.Mesh(new THREE.CircleGeometry(.42, 18), new THREE.MeshStandardMaterial({ color: '#a9a23c', roughness: .2 })); m.rotation.x = -Math.PI / 2; m.scale.x = 1.3;
    m.position.set(me.pos.x + fx * 1.05, .085 + puddles.length * .002, me.pos.z + fz * 1.05); scene.add(m); puddles.push(m); if (puddles.length > 5) scene.remove(puddles.shift());
  }
  later(() => { g.m.dizzy = Math.min(g.m.dizzy, 25); }, 2.2);
}
function stepDrops(dt) {
  if (!dropData.length) return; let live = false;
  dropData.forEach((d, i) => { d.t += dt; const y = 1.15 - 4.9 * d.t * d.t, on = d.t > 0 && y > .08; live ||= d.t < .6; const k = on ? 1 : 0; dm.makeScale(k, k, k).setPosition(d.x + d.vx * d.t, Math.max(y, 0), d.z + d.vz * d.t); drops.setMatrixAt(i, dm); });
  drops.instanceMatrix.needsUpdate = true; if (!live) dropData.length = 0;
}

// ---------- rides ----------
function board(r, follow) {
  if (!follow) net?.send({ t: 'board', r: r.id });
  r.riding = true; if (r.id === 'coaster') say('golu_out'); else say('board');
  later(() => fade(() => {
    const group = friends.filter(f => f.root.parent === scene && !f.held && f.pos.distanceTo(me.pos) < 9 && !(r.id === 'coaster' && f.name === 'golu')); // only those who happen to be here ride along
    if (r.need) hold(null); r.start(); g.ride = r; g.mode = 'ride'; g.hop = false; g.cap = ''; g.look.x = 0; g.look.y = r.dark && !r.film ? .1 : 0; g.outside = false; g.fainted = false; g.said = {}; g.m.breath = 1;
    sitOn(me, r.seats[0]); group.forEach((f, i) => { f.route = []; if (r.seats[i + 1]) sitOn(f, r.seats[i + 1]); });
    if (r.drive) toast('Drive with the move keys');
  }), 1.6);
  g.mode = 'boarding';
}
function hearShow() { // full sound inside, a muffled hint of it at the door
  const r = g.ride?.theme ? g.ride : g.ride ? null : rides.find(r => r.theme && r.door.distanceToSquared(me.pos) < 144);
  audio.show(r?.theme || null, g.ride ? r?.stage || 0 : 0, g.ride ? 1 : r ? .55 * clamp(1.15 - Math.hypot(r.door.x - me.pos.x, r.door.z - 2 - me.pos.z) / 11) : 0);
}
function leaveRide(r) { // everyone back outside the door
  const d = r.door; standAt(me, d.x, d.z + 1.2, 0); g.yaw = Math.PI; g.pitch = -.12; g.mode = 'walk'; g.ride = null; g.vel.set(0, 0, 0); trail.length = 0; audio.setWind(0);
  friends.forEach((f, i) => { if (f.root.parent !== scene) standAt(f, d.x - 2.4 + i * 1.2 + (i > 1 ? 1.2 : 0), d.z + .7, 0); f.ok = null; settle(f); }); me.ok = null; settle(me, .35);
}
function endRide() {
  const r = g.ride; if (g.busy) return;
  fade(() => {
    leaveRide(r);
    masti.event('ride'); masti.event('ride:' + r.id); const first = !g.done.has(r.id); g.done.add(r.id);
    if (g.fainted) score(first ? 30 : 5, r.name + ' (fainted)'); else score(first ? 100 : 20, r.name + ' done!');
    const lvl = dizzyLevel(g.m.dizzy);
    if (lvl === 'ulti') { toast('You feel sick! Run to a dustbin'); g.vomitIn = 7; } else say(lvl === 'ok' ? 'after_ok' : 'after_dizzy');
    if (g.done.size === ALL.length && !g.won) { g.won = true; later(() => { audio.sfx('win'); say('win', null, true); score(200, `${NAMES.player === 'You' ? 'You are' : NAMES.player + ' is'} Blue World ${me.look.woman ? 'Ki Rani' : 'Ka Raja'}!`); friends.forEach(f => f.dancing = 9); }, 5); }
    hud();
  });
}
let screamT = 0;
function stepRides(dt) {
  for (const r of rides) {
    const mine = g.ride === r; r.riding = mine || g.jumped === r;
    if (!mine && r.G) { const far = Math.hypot(r.door.x - camera.position.x, r.door.z - camera.position.z); r.G.visible = far < (TOUCH ? 110 : 190); if (far > 85) continue; } else if (r.G) r.G.visible = true;
    const done = r.update(dt, mine, keys); if (r.bang) { r.bang = false; audio.sfx('thud'); }
    if (mine) { me.root.getWorldPosition(head); if (g.lastHead && dt > 0) g.rideVel = head.clone().sub(g.lastHead).divideScalar(dt); g.lastHead = head.clone(); }
    for (const p of r.riders) if (p) p.pose = r.thrill > .62 ? 'scream' : 'sit';
    if (!mine) continue;
    const yell = stepMeters(g.m, { thrill: r.thrill, spin: r.spin, scream: keys.Space, eyes: keys.KeyC }, dt);
    me.pose = yell ? 'scream' : 'sit'; friends.forEach(f => { if (f.root.parent !== scene) f.pose = r.thrill > .6 ? 'scream' : 'sit'; });
    if (yell && time > screamT) { screamT = time + 1.05; audio.scream(.75 + Math.random() * .15); }
    if (r.thrill > .65 && Math.random() < dt * 1.1) audio.scream(1 + Math.random() * .6);
    if (r.lift && (r.clack = (r.clack || 0) + dt) > .16) { r.clack = 0; audio.sfx('clack'); }
    audio.setWind(r.wind); if (r.caption && r.caption !== g.cap) toast(g.cap = r.caption);
    if (r.moment && !g.said[r.moment]) { g.said[r.moment] = 1; const m = r.moment; say(m, null, true); later(() => { if (g.ride === r && r.moment === m) say(m); }, 5); }
    if (g.m.fear >= 100 && !g.fainted) { g.fainted = true; $('fade').style.opacity = .94; say('faint', null, true); later(() => { if (!g.busy) $('fade').style.opacity = 0; g.m.fear = 45; }, 3); }
    if (done && g.ride === r) endRide();
  }
}

// ---------- mats and tubes ----------
const props = { tube: new THREE.Mesh(new THREE.TorusGeometry(.42, .15, 10, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f2c230', roughness: .35 })), mat: new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .95, 14).rotateZ(1.2), new THREE.MeshStandardMaterial({ color: '#1c62c4' })) };
props.tube.position.y = .98; props.mat.position.set(0, 1.25, -.27); for (const m of Object.values(props)) { m.visible = false; m.castShadow = true; me.root.add(m); }
function hold(kind) { g.item = kind; for (const k in props) props[k].visible = k === kind; }
// ---------- playing with real friends ----------
const pals = new Map(); let net = null;
function nameTag(p, text) {
  p.tag?.removeFromParent(); p.tag?.material.map.dispose(); p.tag?.material.dispose();
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 56; x.font = '700 30px system-ui'; const w = Math.min(250, x.measureText(text).width + 28);
  x.fillStyle = '#10203ae0'; x.beginPath(); x.roundRect(128 - w / 2, 4, w, 48, 12); x.fill(); x.fillStyle = '#ffd84d'; x.textAlign = 'center'; x.fillText(text, 128, 39, 236);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; p.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); p.tag.scale.set(1.5, .33, 1); p.tag.position.y = 2.1; p.root.add(p.tag);
}
// Chat with real players standing close: straight from browser to browser, shown for a few seconds, kept nowhere.
const bubbles = [], CHAT = 8, palFar = p => { me.root.getWorldPosition(head); return Math.hypot(p.net.x - head.x, p.net.z - head.z); }, chatPals = () => [...pals.values()].filter(p => palFar(p) < CHAT);
function pop(b) { b.s.removeFromParent(); b.s.material.map.dispose(); b.s.material.dispose(); bubbles.splice(bubbles.indexOf(b), 1); }
function bubble(p, name, text) {
  const old = bubbles.find(b => b.p === p); if (old) pop(old);
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '600 34px system-ui', rows = ['']; x.font = F;
  for (const w of text.split(/(?<= )/).flatMap(w => x.measureText(w).width > 440 ? [...w] : [w])) x.measureText(rows.at(-1) + w).width > 450 && rows.at(-1) ? rows.push(w) : rows[rows.length - 1] += w;
  const W = Math.max(...rows.map(r => x.measureText(r).width)) + 44, H = rows.length * 42 + 22; c.width = W; c.height = H + 16; x.font = F;
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, W, H, 18); x.moveTo(W / 2 - 14, H); x.lineTo(W / 2, H + 16); x.lineTo(W / 2 + 14, H); x.fill(); x.fillStyle = '#10203a'; x.textAlign = 'center'; rows.forEach((r, i) => x.fillText(r.trim(), W / 2, 44 + i * 42));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(c.width / 230, c.height / 230, 1); s.center.y = 0; p.root.add(s); bubbles.push({ p, s, end: time + 5 + text.length * .06 });
  const li = document.createElement('p'), b = document.createElement('b'); b.textContent = name + ': '; li.append(b, text); $('chatlog').append(li); while ($('chatlog').children.length > 4) $('chatlog').firstChild.remove(); setTimeout(() => li.remove(), 9000);
}
function openChat() { if (g.mode === 'dead' || !chatPals().length) return; for (const k in keys) keys[k] = false; $('chat').hidden = false; $('chatsay').value = ''; $('chatsay').focus(); }
function closeChat() { if ($('chat').hidden) return; $('chat').hidden = true; $('chatsay').blur(); }
$('chat').onsubmit = e => { e.preventDefault(); const x = cleanText($('chatsay').value), to = chatPals(); closeChat(); if (!x) return; if (!to.length) return toast('Too far to talk'); to.forEach(p => net?.send({ t: 'chat', to: p.net.i, x })); bubble(me, 'You', x); };
$('chatsay').onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') closeChat(); }; $('chatsay').onblur = () => setTimeout(closeChat, 150); // late enough for a tap on Send
const listPals = () => $('mppals').replaceChildren(...[...pals.values()].filter(p => p.net.n).map(p => { const b = document.createElement('button'); b.type = 'button'; b.textContent = (p.mute ? 'Unmute ' : 'Mute ') + p.net.n; b.onclick = () => { p.mute = !p.mute; listPals(); }; return b; }));
const palCount = () => { $('mpstatus').textContent = pals.size ? `${pals.size} ${pals.size === 1 ? 'friend is' : 'friends are'} playing with you.` : 'Waiting for friends.'; };
function dropPal(i) { const p = pals.get(i); if (!p) return; toast(p.net.n + ' left'); p.root.removeFromParent(); pals.delete(i); palCount(); listPals(); friends.forEach(f => f.bumped = false); }
function onNet(m) {
  if (m.t === 'end') return [...pals.keys()].forEach(dropPal);
  if (m.t === 'bye') return dropPal(m.i);
  let p = pals.get(m.i);
  if (m.t === 's') {
    if (!p) { p = new Person(HEROES[m.h]); p.pos.set(m.x, m.y, m.z); p.yaw = m.w; p.net = { h: m.h }; scene.add(p.root); pals.set(m.i, p); palCount(); audio.sfx('coin'); toast(m.n + ' joined the park'); }
    if (p.net.h !== m.h) p.wear(HEROES[m.h]); const named = p.net.n !== m.n; if (named) nameTag(p, m.n); p.net = m; if (named) listPals(); return;
  }
  if (m.t === 'chat') { if (!p?.net.n || p.mute || m.to !== net?.id || !g.on || time < (p.chatT || 0) || palFar(p) > CHAT + 4) return; p.chatT = time + .5; audio.sfx('click'); return bubble(p, p.net.n, m.x); }
  if (m.t === 'splash') return splashAt(m.x, m.z, 30);
  const mine = m.to === net?.id, who = mine ? me : pals.get(m.to);
  if (m.t === 'pant' && who?.pant && (!mine || g.mode === 'walk')) { masti.pull(who, null); if (mine) toast((p?.net.n || 'Someone') + ' pulled your pants down!'); }
  if (m.t === 'hit') {
    if (p) { p.strike = m.k; p.strikeT = .42; } if (!who || !m.to) return; later(() => { if (mine && (me.look.woman || g.mode !== 'walk')) return; who.reel = .55; who.reelSide = Math.random() < .5 ? 1 : -1; audio.sfx(m.k); if (!mine) return; g.shake = .25; if (time > (g.hitEnd || 0)) g.hits = 0; g.hitEnd = time + 10; toast((p?.net.n || 'Someone') + ' hit you!'); if (++g.hits >= 4) { g.hits = 0; g.down = 2.4; audio.sfx('boom'); } }, .17); return;
  }
  if (m.t === 'five') { if (mine) { g.five = .9; audio.sfx('clap'); toast('High five with ' + (p?.net.n || 'a friend')); } }
  if (m.t === 'board') { // whoever stands at the same door rides along; for everyone else the ride still starts at the same moment
    const r = rides.find(r => r.id === m.r); if (!r || g.ride === r || g.jumped === r) return;
    if (g.on && g.mode === 'walk' && g.ticket && g.inside && !g.busy && !g.carry && r.door.distanceTo(me.pos) < 8) { toast('Riding with ' + (p?.net.n || 'a friend')); board(r, true); } else later(() => { if (g.ride !== r) r.start(); }, 1.9);
  }
}
function stepPals(dt) {
  for (const b of [...bubbles]) if (time > b.end) pop(b); else b.s.position.y = (b.p.tag?.position.y ?? 1.9) + .2;
  let n = 0; friends.forEach(f => f.bumped = false);
  for (const p of pals.values()) {
    const s = p.net, r = s.r && rides.find(r => r.id === s.r), k = r ? Math.min(r.seats.length - 1, n++ + (g.ride === r ? 1 : 0)) : 0;
    if (r) { const seat = r.seats[k]; if (p.root.parent !== seat) sitOn(p, seat); p.pose = s.p; for (const f of friends) if (f.root.parent === seat) f.bumped = true; }
    else {
      if (p.root.parent !== scene) standAt(p, s.x, s.z, s.w);
      const far = Math.hypot(s.x - p.pos.x, s.z - p.pos.z) > 8, e = far ? 1 : 1 - Math.exp(-dt * 10); p.pos.x += (s.x - p.pos.x) * e; p.pos.y += (s.y - p.pos.y) * e; p.pos.z += (s.z - p.pos.z) * e;
      turn(p, s.w, dt); p.pose = s.p; p.speed = s.v;
    }
    if (s.c && !r) { if (!p.cart) { p.cart = cartModel('#2f8fe0'); p.root.add(p.cart); p.cart.position.set(.34, 0, -.12); } p.cart.position.y = -p.pos.y; p.cart.visible = true; p.tag.position.y = 2.75; for (const w of p.cart.userData.wheels) w.rotation.x += (s.v || 0) * dt / .3; } else if (p.cart?.visible) { p.cart.visible = false; p.tag.position.y = 2.1; }
    extras?.dressPal(p, s.e || 0);
    p.detail(0); p.update(dt, time);
  }
}
setInterval(() => { if (!net?.live) return; const r = g.mode === 'ride' ? g.ride.id : null, f = v => Math.round(v * 100) / 100; if (!r) head.copy(me.pos); else me.root.getWorldPosition(head); net.send({ t: 's', n: NAMES.player === 'You' ? 'Player' : NAMES.player, h: hero, x: f(head.x), y: f(head.y), z: f(head.z), w: f(me.yaw), v: f(g.cart ? Math.abs(g.cart.v) : me.speed || 0), p: g.mode === 'air' ? 'fly' : me.pose, r, c: g.cart ? 1 : 0, e: extras.worn() }); }, 100);
// ---------- things you can do ----------
const SHOP = [['Buy tea and samosa', 40, 15], ['Buy a burger', 80, 20], ['Buy lunch', 150, 40], ['Buy juice', 40, 30], ['Buy ice cream', 60, 20], ['Buy a photo', 50, 0]];
const near = (x, z, r) => Math.hypot(x - me.pos.x, z - me.pos.z) < r;
function action() {
  if (g.busy || g.down > 0 || g.sick > 0) return null;
  if (g.mode === 'queue') return queue[0] === me && near(-14, slotZ(0), .4) ? ['Buy ticket ₹600', () => { g.money -= 600; g.ticket = true; audio.sfx('coin'); say('ticket', null, true); leaveLine(); hud(); }] : ['Leave the line', () => { leaveLine(); me.route = []; standAt(me, -11.9, clamp(me.pos.z, 47, 60), 0); }];
  if (g.mode === 'sit') return ['Stand up', () => { const b = g.bench; standAt(me, b[0] + Math.sin(b[2]) * .95, b[1] + Math.cos(b[2]) * .95, b[2]); g.mode = 'walk'; }];
  if (g.mode === 'walk' && near(traffic.cow.x, traffic.cow.z, 2.1)) return ['Feed the cow ₹10', () => { if (time < (g.moo || 0)) return; g.moo = time + 3; if (g.money < 10) { audio.sfx('no'); return toast('Not enough money'); } g.money -= 10; audio.sfx('moo'); score(10, 'Gau mata is happy'); }];
  const colour = holi.action(); if (colour) return colour;
  const fun = dress.action() || extras.action(near) || story.action(near) || fair.action(near) || wheels.action(near) || masti.action(near); if (fun) return fun;
  if (g.mode !== 'walk') return null;
  if (g.inside && near(DRINKS.x, DRINKS.z + 1.2, 1.9)) return band.parent ? [g.drank ? 'One more mango drink ₹20' : 'Take your free mango drink', () => { if (g.drank) { if (g.money < 20) { audio.sfx('no'); return toast('Not enough money'); } g.money -= 20; audio.sfx('coin'); hud(); } say('frooti_take', null, true); act2('drink'); }] : ['Mango drink: band needed', () => { audio.sfx('no'); toast('No band, no free drink'); }];
  if (!g.ticket && near(-14, 55.8, 2.6)) return ['Join the ticket line', () => joinLine()];
  if (!g.ticket && near(-12.4, 46.3, 2.4)) return ['Push in at the counter', () => joinLine(true)];
  if (!g.inside && near(0, 41, 4.4) && me.pos.z > 40) return ['Show ticket to the guard', () => {
    if (!g.ticket) { audio.sfx('no'); return say('gate_no', null, true); }
    if (!masti.gate()) return; openGate(); act2('band'); say('gate_band', null, true); hud();
  }];
  for (const r of rides) if (near(r.door.x, r.door.z, 2.8) && me.pos.y < 2 || r.top && near(r.top.x, r.top.z, 2.2) && Math.abs(me.pos.y - r.top.y) < 1) return r.need && g.item !== r.need ? [`Take a ${r.need} first`, () => { audio.sfx('no'); toast(`Get a ${r.need} from the yellow ${r.need.toUpperCase()}S stand`); }] : ['Ride ' + r.name, () => board(r)];
  if (near(STALL.x, STALL.z + 1.6, 1.9)) return ['Buy lemon water ₹30', () => { if (g.money < 30) return say('nimbu_poor'); g.money -= 30; audio.sfx('coin'); g.m.dizzy = Math.max(0, g.m.dizzy - 45); g.vomitIn = 0; say('nimbu', null, true); hud(); }];
  for (const k of RACKS) if (near(k.x, k.z, 2.4)) return g.item === k.kind ? ['Put the ' + k.kind + ' back', () => hold(null)] : ['Take a ' + k.kind, () => { hold(k.kind); audio.sfx('coin'); toast(k.kind === 'mat' ? 'Now go to a mat slide' : 'Now go to a tube slide, or float in a pool'); }];
  for (let i = 0; i < SHOP.length; i++) if (near(50.4, -14 - i * 8.6, 2.6)) { const [t, cost, cure] = SHOP[i]; return [`${t} ₹${cost}`, () => { if (g.money < cost) { audio.sfx('no'); return toast('Not enough money'); } g.money -= cost; audio.sfx('coin'); g.m.dizzy = Math.max(0, g.m.dizzy - cure); g.m.fear = Math.max(0, g.m.fear - cure); score(10, 'Nice!'); later(() => say('shop'), .5); }]; }
  for (const c of CARTS) if (near(c.x, c.z + 1.5, 1.7)) return [`${c.text} ₹${c.cost}`, () => buyCart(c)];
  for (const l of LAND) if (near(l.x, l.z, l.r) && !g.done2.has(l.name)) return l.note ? ['Look at ' + l.name, () => { g.done2.add(l.name); toast(l.note); }] : [l.bear ? 'Dance with the bear' : 'Take a selfie at ' + l.name, () => { g.done2.add(l.name); audio.sfx('coin'); if (!l.bear) masti.event('selfie'); if (l.bear) { say('bear', null, true); g.bearDance = 7; friends.forEach(f => f.dancing = 7); } else { $('fade').style.background = '#fff'; $('fade').style.opacity = .9; later(() => { $('fade').style.opacity = 0; }, .1); later(() => { $('fade').style.background = '#000'; }, .6); } if (!l.bear) later(() => say('selfie', null, true), .5); score(l.bear ? 40 : 15, l.bear ? 'Bear dance!' : 'Selfie taken'); }];
  for (const [i, b] of BENCHES.entries()) if ((i % 2 === 0 || TOUCH && i % 4 !== 1) && near(b[0], b[1], 1.5)) return ['Sit and rest', () => { g.mode = 'sit'; g.bench = b; g.vel.set(0, 0, 0); g.hop = false; me.pos.set(b[0], -.36, b[1]); me.yaw = me.root.rotation.y = b[2]; me.pose = 'sit'; say('sit'); }];
  return null;
}
// ---------- carts: balloons lift you, snacks go in the hand ----------
const bunch = new THREE.Group(), snack = new THREE.Group(); bunch.position.set(.42, 1.15, .1); me.root.add(bunch); let snackT = 0;
{ const string = new THREE.LineBasicMaterial({ color: '#f4f4f4' }), ball = new THREE.SphereGeometry(.23, 14, 12).scale(1, 1.2, 1); for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a) * .24, y = 1.65 + (i % 2) * .28, z = Math.sin(a) * .24, o = new THREE.Group(), b = new THREE.Mesh(ball, new THREE.MeshStandardMaterial({ color: BALLOONS[i], roughness: .25 })); b.position.set(x, y, z); b.castShadow = true; o.add(b, new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(x, y - .27, z)]), string)); o.visible = false; bunch.add(o); }
  const m = (g, c) => new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: .8 })), up = (o, y) => { o.position.y = y; return o; };
  snack.userData = { candy: [m(new THREE.CylinderGeometry(.012, .012, .3, 5), '#fff'), up(m(new THREE.IcosahedronGeometry(.13, 1), '#ff9ccb'), .2)], kulfi: [m(new THREE.CylinderGeometry(.01, .01, .16, 5), '#e8d2a0'), up(m(new THREE.CylinderGeometry(.03, .045, .16, 10), '#f3e3b4'), .13)], corn: [m(new THREE.CylinderGeometry(.045, .03, .26, 8), '#ffd447')], golgappa: [m(new THREE.SphereGeometry(.05, 8, 6), '#dca04a')], frooti: [m(new THREE.BoxGeometry(.075, .13, .05), '#ffb400'), up(m(new THREE.BoxGeometry(.077, .035, .052), '#1f8a3b'), -.045), up(m(new THREE.SphereGeometry(.026, 12, 8).scale(1, 1.2, 1.15), '#ff7a00'), .012), up(m(new THREE.CylinderGeometry(.005, .005, .1, 6), '#fff'), .11)] };
  for (const l of Object.values(snack.userData)) snack.add(...l); }
function setBalloons(n) { g.balloons = n; bunch.children.forEach((b, i) => { b.visible = i < n; }); }
function inPack(kind) { for (const k in snack.userData) snack.userData[k].forEach(m => { m.visible = k === kind; }); snack.position.set(0, -.3, .04); snack.rotation.x = Math.PI / 2; }
function inHand(kind, secs) { inPack(kind); me.b.foreR.add(snack); snackT = secs; me.drinkT = 1.6; }
// ---------- the gate: a paper band on the wrist, then a mango drink picked up from the table ----------
let scene2 = null; const band = new THREE.Mesh(new THREE.CylinderGeometry(.047, .047, .03, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ff2f86', emissive: '#ff2f86', emissiveIntensity: .25, roughness: .5, side: THREE.DoubleSide }));
const openGate = () => { g.inside = true; const i = boxes.indexOf(gateBar); if (i >= 0) boxes.splice(i, 1); }, wearBand = () => { band.position.y = -.19; for (const p of friends) p.b.foreL.add(band.clone()); me.b.foreL.add(band); };
const act2 = kind => { scene2 = { kind, t: 0 }; g.mode = 'act'; g.vel.set(0, 0, 0); g.hop = false; };
function stepGate(dt) {
  for (const p of everyone) if (p.jostle >= 0) p.root.rotation.z = Math.sin(time * 5 + p.jostle * 2) * .05;
  if (!scene2) return; const drink = scene2.kind === 'drink', t = scene2.t, at = s => t < s && t + dt >= s, k = 1 - Math.exp(-dt * 5), end = drink ? 5.6 : 2.8, who = drink ? server : guard;
  let d = ((t < end - .8 ? me.yaw + (drink && t < 2 ? -2.4 : .5) : 0) - g.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; g.yaw += d * k; g.pitch += (-.1 - g.pitch) * k; // see it from the front
  if (t < 1.9) turn(me, Math.atan2(who.pos.x - me.pos.x, who.pos.z - me.pos.z), dt, 8);
  if (!drink) { if (t < 1.8) me.bandT = .1; if (at(.9)) { wearBand(); audio.sfx('coin'); toast('Band on. Now get your free drink'); } }
  else {
    if (at(.1)) { server.b.foreR.add(snack); inPack('frooti'); } if (t < 1.7) server.aimT = .1; if (t > .8 && t < 1.7) me.bandT = .1; // he picks one up and holds it out
    if (at(1.7)) { inHand('frooti', 13); me.drinkT = 3.8; audio.sfx('gulp'); g.m.fear = 0; } if (at(3.2)) audio.sfx('gulp');
  }
  scene2.t += dt; if (scene2.t < end) return; scene2 = null; g.mode = 'walk'; if (!drink) return void later(() => { if (!g.drank) say('gate_ok'); }, 2);
  score(20, 'Cold and sweet!'); if (g.drank++) return; say('frooti', null, true); later(() => say('park_in'), 6);
}
function buyCart(c) {
  if (g.money < c.cost) { audio.sfx('no'); return toast('Not enough money'); }
  if (c.kind === 'balloon' && g.balloons >= 6) return toast('Your hands are full of balloons');
  g.money -= c.cost; audio.sfx('coin'); c.man.talk = 2; hud(); masti.event('snack'); if (Math.random() < .5) later(() => say('cart'), .4);
  if (c.kind === 'balloon') { setBalloons((g.balloons || 0) + 1); return toast(g.balloons < 3 ? 'Buy more, then jump' : g.balloons < 6 ? 'You jump higher now' : 'Jump and hold Space to float!'); }
  inHand(c.kind, 14);
  if (c.kind !== 'golgappa') { g.m.fear = Math.max(0, g.m.fear - 25); g.m.dizzy = Math.max(0, g.m.dizzy - 15); audio.sfx('gulp'); return score(10, 'Yum!'); }
  snackT = 1.2; audio.sfx('gulp'); g.spice = time - (g.spiceT || -99) < 25 ? g.spice + 1 : 1; g.spiceT = time;
  if (g.spice < 7) return score(5 * g.spice, `Golgappa number ${g.spice}`); g.spice = 0; g.m.dizzy = Math.min(78, g.m.dizzy + 45); me.pose = 'shock'; audio.scream(1.1); score(20, 'Too spicy! Get lemon water');
}
function stepSnack(dt) {
  stepGate(dt);
  if (snackT > 0) { snackT -= dt; if (snackT % 3 < dt) me.drinkT = 1.2; if (snackT <= 0) snack.removeFromParent(); }
  if (g.balloons) { bunch.rotation.set(-clamp(me.speed || 0, 0, 6) * .07 + Math.sin(time * 1.7) * .04, 0, Math.cos(time * 1.3) * .05); if (g.water || g.mode === 'ride') { setBalloons(0); toast('Your balloons flew away'); } }
}
function press(code) {
  if (code === 'Enter') return openChat();
  if (code === 'KeyX') return $('insta').click(); // the mouse is locked while you play, so a key opens it
  if (g.mode === 'game') { if (code === 'KeyE' || code === 'Space') fair.fire(true); if (code === 'KeyL') fair.stop(true); if (!/KeyM|KeyQ|Digit/.test(code)) return; }
  if (code === 'KeyE') { const a = action(); if (a) { audio.sfx('click'); a[1](); } }
  if (code === 'KeyN' && (extras.shopping() || masti.shopping(near))) { keys.KeyN = false; return; }
  if (code === 'Space' && g.mode === 'walk') return jump();
  if (code === 'KeyH' && g.mode === 'drive') return wheels.horn(); if (code === 'KeyR' && g.mode === 'drive') return wheels.radio();
  if (code === 'KeyM') return bigMap();
  if (code === 'Digit9') g.allKeys = !g.allKeys; if (code === 'Digit4') keysOff = !keysOff; if (code === 'KeyI' && $('photo').hidden) photoBooth.snap();
  for (const id in FOLD) if (code === 'Digit' + FOLD[id][0]) fold(id);
  if (code === 'KeyQ') toast(audio.toggleMute() ? 'Sound off' : 'Sound on');
  if (code === 'KeyV' && g.mode === 'ride') g.outside = !g.outside;
  if (code === 'Slash') $('help').hidden = !$('help').hidden;
  if (code === 'KeyJ' && g.mode === 'ride' && !g.busy) return jumpOff();
  if (g.water && g.mode === 'walk') {
    if (code === 'KeyP' && time > cutT) { cutT = time + .9; const p = mate(3.5); const sx = me.pos.x - Math.sin(g.yaw) * 1.2, sz = me.pos.z - Math.cos(g.yaw) * 1.2; splashAt(sx, sz, 30); net?.send({ t: 'splash', x: sx, z: sz }); if (p) { p.stunWet = 1; if (friends.includes(p)) say('wet', p.voice); if (!g.said.wet) { g.said.wet = 1; score(10, 'Splash!'); } } return; }
    if (code === 'KeyL') return g.carry ? throwMate() : liftMate();
  }
  if (code === 'KeyU' && g.mode === 'walk' && !g.carry && !g.hop) { const f = masti.victim(); if (!f) return toast('Get closer to a friend'); masti.pull(f, me); if (f.net) net?.send({ t: 'pant', to: f.net.i }); return; }
  masti.press(code, near);
  if (code === 'KeyF' && g.mode === 'walk' && time > cutT) {
    const pal = [...pals.values()].find(p => p.root.parent === scene && p.pos.distanceTo(me.pos) < 3); if (pal) { cutT = time + 1; g.five = .9; audio.sfx('clap'); net?.send({ t: 'five', to: pal.net.i }); return; }
    const p = crowd.filter(c => near(c.pos.x, c.pos.z, 4) && !(c.stun > 0)).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos))[0]; if (!p) return toast('Nobody is close enough');
    cutT = time + 2; p.goal = null; p.wait = 5; p.dancing = 4; g.five = .9; turn(p, Math.atan2(me.pos.x - p.pos.x, me.pos.z - p.pos.z), 1); audio.sfx('clap'); masti.event('five'); say('hi5', p.voice, true); if (!p.met) { p.met = true; score(10, 'New friend!'); } return;
  }
  if (code === 'KeyP' && g.mode === 'queue') {
    if (g.slot <= 0 || me.route.length || time < cutT) return; cutT = time + 1.5;
    const r = cutLine(g.slot, queue.length - 1, Math.random()); queue.splice(g.slot, 1); queue.splice(r.index, 0, me);
    if (r.caught) { fade(() => me.pos.set(-14, 0, slotZ(queue.indexOf(me)))); audio.sfx('no'); say('line_caught', null, true); score(-20, 'Caught! Back of the line'); } else { const v = queue[r.index + 1]; if (v) v.stun = 1.2; audio.sfx('thud'); if (v && Math.random() < .5) say('shove', v.voice, true); else say('line_cut', null, true); score(15, 'You pushed ahead!'); }
  } else if (code === 'KeyR' && g.mode === 'walk' && time > cutT) {
    const p = crowd.filter(c => near(c.pos.x, c.pos.z, 4)).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos))[0]; if (!p) return toast('Nobody is close enough');
    cutT = time + 5; p.goal = null; p.wait = 6; turn(p, Math.atan2(me.pos.x - p.pos.x, me.pos.z - p.pos.z), 1); me.talk = 2; masti.event('tease'); say('taana', null, true); say('reply', p.voice);
  }
}
let cutT = 0;

// ---------- jumping off, falling, drowning ----------
function jumpOff() {
  const r = g.ride; me.root.getWorldPosition(head); if (head.y < 1.6 || r.dark) return fade(() => { leaveRide(r); toast('You got off early'); });
  g.jumped = r; g.from = head.y + .5; standAt(me, head.x, head.z, me.yaw); me.pos.y = head.y + .3; g.vel.copy(g.rideVel || V(0, 0, 0)).clampLength(0, 14); g.vel.y = Math.max(0, g.vel.y) + 2.4; g.ride = null; g.mode = 'air'; g.yaw = Math.atan2(me.pos.x - r.door.x, me.pos.z - r.door.z) + Math.PI; g.pitch = -.35; audio.scream(.8); say('jump', null, true);
}
function die(why) { g.mode = 'dead'; me.pose = 'fall'; g.vel.set(0, 0, 0); if (g.carry) { g.carry.held = false; g.carry = null; } audio.setWind(0); $('deadwhy').textContent = why; $('dead').hidden = false; bigMap(false); document.exitPointerLock?.(); g.freePointer = true; audio.sfx('boom'); say('dead', null, true); score(-50, 'Ouch'); }
function revive() {
  if (g.mode !== 'dead') return; $('dead').hidden = true; g.freePointer = false; if (!TOUCH) $('gl').requestPointerLock?.()?.catch?.(() => {});
  const r = g.jumped, z = g.water; g.jumped = null; g.water = null; g.leaveCart();  g.air = 1; g.under = 0; Object.assign(g.m, newMeters()); g.money = Math.max(0, g.money - 100); me.pos.y = 0;
  if (r) leaveRide(r); else { const d = z?.door || V(0, 0, 30); standAt(me, d.x, d.z + 1, 0); g.mode = 'walk'; } hud(); toast('Hospital bill ₹100');
}
function stepAir(dt) {
  g.vel.y -= 9.8 * dt; me.pos.addScaledVector(g.vel, dt); me.pose = 'fly'; turn(me, Math.atan2(g.vel.x, g.vel.z), dt); audio.setWind(clamp(-g.vel.y / 15));
  const lake = LAKES.some(([x, z, a, b]) => Math.hypot((me.pos.x - x) / a, (me.pos.z - z) / b) < 1) && !(Math.hypot(me.pos.x - 20, me.pos.z + 87) < 15) || POOLS.some(p => p.d > .9 && Math.hypot((me.pos.x - p.x) / p.r, (me.pos.z - p.z) / p.rz) < .8);
  if (me.pos.y > 0) return; me.pos.y = lake ? -.6 : 0; const h = g.from;
  if (lake) { splashAt(me.pos.x, me.pos.z, 90); audio.sfx('thud'); g.mode = 'wait'; say('splash', null, true); score(60, 'Lucky water landing'); return later(() => fade(() => { leaveRide(g.jumped); g.jumped = null; }), 1.4); }
  audio.sfx('thud'); if (h > 5) return die(`${NAMES.player} fell ${h.toFixed(0)} metres and died.`);
  g.mode = 'wait'; me.pose = 'fall'; g.m.dizzy = Math.min(100, g.m.dizzy + 45); score(-10, 'That hurt'); later(() => fade(() => { leaveRide(g.jumped); g.jumped = null; }), 1.8);
}

// ---------- water fun ----------
const mate = r => [...friends, ...crowd.filter(p => p.who !== 'aunty')].filter(p => p.root.parent === scene && !p.held && p.pos.distanceTo(me.pos) < r).sort((a, b) => a.pos.distanceToSquared(me.pos) - b.pos.distanceToSquared(me.pos))[0];
const WET = 420, wet = new THREE.InstancedMesh(new THREE.SphereGeometry(.02, 5, 4), new THREE.MeshBasicMaterial({ color: '#e4f5fb', transparent: true, opacity: .6, depthWrite: false }), WET), wetD = Array.from({ length: WET }, () => null), wetO = new THREE.Object3D(), wetUp = V(0, 1, 0), wetV = V(0, 0, 0); let wetI = 0; wet.frustumCulled = false; scene.add(wet); for (let i = 0; i < WET; i++) wet.setMatrixAt(i, dm.makeScale(0, 0, 0));
const rings = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f2fbff', transparent: true, depthWrite: false })); m.visible = false; m.life = 9; scene.add(m); return m; }); let ringI = 0, wakeT = 0;
const ripple = (x, z, big) => { const m = rings[ringI++ % 8]; m.position.set(x, (floorAt(x, z) < 0 ? 0 : floorAt(x, z)) + .05, z); m.life = 0; m.big = big; };
function splashAt(x, z, n) { audio.sfx('splash'); ripple(x, z, Math.min(2.6, .8 + n / 30)); for (let i = 0; i < n * 3; i++) { const a = Math.random() * 6.28, v = .3 + Math.random() * 2.2; wetD[wetI++ % WET] = { x: x + Math.cos(a) * .2, z: z + Math.sin(a) * .2, y: 0, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.2 + Math.random() * 3.4 }; } }
function stepWet(dt) {
  let any = false; wetD.forEach((d, i) => { if (!d) return; any = true; d.vy -= 9.8 * dt; d.x += d.vx * dt; d.z += d.vz * dt; d.y += d.vy * dt; wetV.set(d.vx, d.vy, d.vz); const v = wetV.length(); wetO.position.set(d.x, d.y, d.z); wetO.quaternion.setFromUnitVectors(wetUp, wetV.divideScalar(v || 1)); if (d.y < -.2) { wetO.scale.setScalar(0); wetD[i] = null; } else wetO.scale.set(1, 1 + v * .5, 1); wetO.updateMatrix(); wet.setMatrixAt(i, wetO.matrix); }); if (any) wet.instanceMatrix.needsUpdate = true;
  for (const m of rings) { m.life += dt; const k = m.life / 1.1; m.visible = k < 1; if (m.visible) { m.scale.setScalar(.25 + m.big * k); m.material.opacity = .5 * (1 - k); } }
  if (g.water && !g.under && me.speed > .8 && (wakeT -= dt) < 0) { wakeT = .28; ripple(me.pos.x, me.pos.z, .9); }
}
function liftMate() { const p = mate(2.4); if (!p) return toast('Get closer to someone'); g.carry = p; p.held = true; p.goal = null; p.route = []; if (friends.includes(p)) say('thrown', p.voice, true); }
function throwMate() { const p = g.carry; g.carry = null; p.fly = V(-Math.sin(g.yaw) * 5.5, 4.2, -Math.cos(g.yaw) * 5.5); score(20, 'Big throw!'); }
function stepWater(dt) {
  const z = ZONES.find(z => Math.hypot((me.pos.x - z.x) / z.r, (me.pos.z - z.z) / z.rz) < 1), pool = z?.deep ? z : null;
  if (pool && !g.water) { splashAt(me.pos.x, me.pos.z, 12); if (pool.deep > .4) say(Math.random() < .5 ? 'me_swim' : 'water_in'); toast(pool.line); }
  g.water = pool; g.inZone = z ? (g.inZone || 0) + dt : 0;
  if (z && !g.done.has(z.id) && (z.quick || g.inZone > 5)) { g.done.add(z.id); audio.sfx('win'); score(80, z.name + ' done!'); hud(); }
  const float = g.item === 'tube', dive = !float && pool && pool.deep > .9 && keys.KeyC && floorAt(me.pos.x, me.pos.z) < -.75 && !g.carry;
  if (dive && !g.under) splashAt(me.pos.x, me.pos.z, 24);
  if (g.under && !dive) { splashAt(me.pos.x, me.pos.z, 18); if (g.air < .45) { say('breath', null, true); if (!g.said.breath) { g.said.breath = 1; score(30, 'Long dive!'); } } }
  g.under = dive ? g.under + dt : 0; g.air = clamp(g.air + (dive ? -dt / 14 : dt / 5));
  if (g.air <= 0) return die(`${NAMES.player} stayed under water too long.`);
  if (pool?.id === 'wavepool') { const w = pool.wave(me.pos.x - pool.x, me.pos.z - pool.z, time); if (w > .28 && !dive) { me.pos.z += w * 3 * dt; if (w > .42 && Math.random() < dt * .5) splashAt(me.pos.x, me.pos.z, 14); } }
  const p = g.carry; if (p) { p.pose = 'fly'; p.pos.set(me.pos.x, me.pos.y + 1.55, me.pos.z); p.yaw = me.yaw + 1.57; p.root.rotation.y = p.yaw; if (!pool) { g.carry = null; p.held = false; } }
  for (const p of everyone) {
    if (p.fly) { p.fly.y -= 9.8 * dt; p.pos.addScaledVector(p.fly, dt); p.pose = 'fly'; if (p.pos.y < floorAt(p.pos.x, p.pos.z) + .1 && p.fly.y < 0) { splashAt(p.pos.x, p.pos.z, 50); p.fly = null; p.held = false; p.ok = null; settle(p); if (!friends.includes(p)) p.stun = 1; } }
    else if (!p.held && p.root.parent === scene && g.mode !== 'sit' && (p !== me || g.mode === 'walk' && !g.hop)) p.pos.y += ((p === me && dive ? -.95 : p === me && g.crawl ? -.2 : p === me && float ? Math.max(-.72, floorAt(p.pos.x, p.pos.z)) + (pool ? pool.wave(p.pos.x - pool.x, p.pos.z - pool.z, time) : 0) : floorAt(p.pos.x, p.pos.z, p.pos.y)) - p.pos.y) * (1 - Math.exp(-dt * 8));
  }
}

// ---------- camera ----------
const eye = V(0, 0, 0), q = new THREE.Quaternion(), look = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), head = V(0, 0, 0), want = V(0, 0, 0);
function moveCamera(dt) {
  const diz = clamp((g.m.dizzy - 35) / 60), roll = Math.sin(time * 1.3) * diz * .16; let fov = 62;
  me.root.visible = true;
  if (g.mode === 'game') { fair.view(); fov = g.game.s.id === 'shoot' ? 50 : 58; }
  else if (g.mode === 'ride' && !g.outside) {
    const s = g.ride.seats[0]; s.updateWorldMatrix(true, false); s.getWorldQuaternion(q);
    camera.position.copy(eye.set(0, .72, .12).applyMatrix4(s.matrixWorld)); camera.quaternion.copy(q).multiply(look.setFromEuler(eu.set(g.look.y, Math.PI + g.look.x, roll)));
    me.root.visible = false; fov = 72 + g.ride.wind * 14;
  } else if (g.mode === 'ride') {
    me.root.getWorldPosition(head); camera.position.copy(g.ride.view); camera.up.set(0, 1, 0); camera.lookAt(head); fov = clamp(1900 / camera.position.distanceTo(head), 28, 62);
  } else {
    g.eye += ((g.mode === 'murga' ? .75 : g.under ? .9 : me.duck ? 1.1 : 1.6) - g.eye) * (1 - Math.exp(-dt * 10)); const far = g.mode === 'drive' ? 6.4 : g.mode === 'murga' ? 2.6 : 4.2; fov += clamp((me.speed - 6) / 4.5) * 12; if (g.cart) { head.set(g.cart.x, 2.1, g.cart.z); fov = 62 + Math.abs(g.cart.v) * 1.1; } else head.set(me.pos.x, g.eye + me.pos.y, me.pos.z);
    const cp = Math.cos(g.pitch); want.set(head.x + Math.sin(g.yaw) * cp * far, head.y + .25 - Math.sin(g.pitch) * far, head.z + Math.cos(g.yaw) * cp * far); want.y = Math.max(want.y, Math.min(.35, head.y - .1)); // looking up: slide along the ground
    const reach = g.mode === 'air' ? far : Math.max(.05, camReach(head, want)) * far; // falling off a ride: stay behind, never inside the car
    g.dist = reach < g.dist ? reach : g.dist + (reach - g.dist) * (1 - Math.exp(-dt * 4)); // in at once, out slowly
    g.up += ((g.mode === 'air' || g.under ? 0 : clamp((2 - g.dist) / 1.6)) - g.up) * (1 - Math.exp(-dt * 14)); // a wall behind you: look down from above instead of from inside your head
    camera.position.copy(head).lerp(want, g.dist / far); camera.position.y += g.up * 1.7; if (g.shake > 0) { g.shake -= dt; camera.position.x += (Math.random() - .5) * g.shake * .35; camera.position.y += (Math.random() - .5) * g.shake * .35; } camera.quaternion.setFromEuler(eu.set((g.pitch - .05) * (1 - g.up) - 1.12 * g.up, g.yaw, roll)); me.root.visible = camera.position.distanceTo(head) > .55 && g.mode !== 'hide';
  }
  if (g.intro > 0) { // first sight: come down from the sky, over the park, to your back
    g.intro -= dt; const k = 1 - Math.max(0, g.intro) / 5, e = 1 - (1 - k) ** 3; if (g.vel.length() > .4 && g.intro > .5) g.intro = Math.max(.5, g.intro - dt * 5); // walking off skips it
    want.copy(camera.position); q.copy(camera.quaternion); camera.position.lerpVectors(g.from.p, want, e); camera.position.y += Math.sin(e * Math.PI) * 9; camera.quaternion.copy(g.from.q).slerp(q, e); me.root.visible = true;
  }
  for (const p of everyone) if (p !== me) p.root.visible = !p.bumped && (g.mode === 'ride' || Math.hypot(p.pos.x - camera.position.x, p.pos.z - camera.position.z) > .55 || camera.position.y > 2.4);
  if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 5)); camera.updateProjectionMatrix(); }
  const blur = keys.KeyC && g.mode === 'ride' ? 'brightness(.08)' : diz > .5 ? `blur(${((diz - .5) * 4).toFixed(1)}px)` : ''; if ($('gl').style.filter !== blur) $('gl').style.filter = blur;
  const c = g.mode === 'ride' ? me.root.getWorldPosition(head).setY(0) : me.pos; sun.target.position.set(Math.round(c.x / 2) * 2, 0, Math.round(c.z / 2) * 2); sun.position.copy(sun.target.position).addScaledVector(sunDir, 85);
}

// ---------- map: a real photo of the park from above, taken once while loading ----------
const PX = TOUCH ? 3 : 4, base = document.createElement('canvas'), BW = BOUNDS.x1 - BOUNDS.x0, BH = BOUNDS.z1 - BOUNDS.z0, MX = x => (x - BOUNDS.x0) * PX, MZ = z => (z - BOUNDS.z0) * PX, mc = $('map').getContext('2d'), bc = $('bigpic').getContext('2d');
base.width = $('bigpic').width = BW * PX; base.height = $('bigpic').height = BH * PX;
function photo() {
  const cam = new THREE.OrthographicCamera(-BW / 2, BW / 2, BH / 2, -BH / 2, 1, 400), size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(), hidden = [];
  cam.position.set((BOUNDS.x0 + BOUNDS.x1) / 2, 200, (BOUNDS.z0 + BOUNDS.z1) / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z);
  scene.traverse(o => { if (o.isSkinnedMesh && o.visible) { o.visible = false; hidden.push(o); } }); scene.fog.near = 1e4; scene.fog.far = 2e4; // the weather sets the fog again on the next frame
  renderer.setPixelRatio(1); renderer.setSize(base.width, base.height, false); renderer.render(scene, cam); base.getContext('2d').drawImage(renderer.domElement, 0, 0);
  hidden.forEach(o => { o.visible = true; }); renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false);
}
const mark = (c, x, y, r, col, text) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = r / 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); if (text) { c.fillStyle = '#fff'; c.font = `800 ${r * 1.15}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 1); } };
const arrow = (c, x, y, s, turn) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = '#ffd84d'; c.strokeStyle = '#10203a'; c.lineWidth = s / 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * .72, s * .8); c.lineTo(0, s * .4); c.lineTo(-s * .72, s * .8); c.closePath(); c.stroke(); c.fill(); c.restore(); };
const MID = 160, ZOOM = 3.4; // small map: 47 metres around you, the way you look is up
function drawMap() {
  me.root.getWorldPosition(head); const X = head.x, Z = head.z, s = Math.sin(g.yaw), k = Math.cos(g.yaw), to = goal(), pulse = Math.sin(time * 5);
  const at = (x, z, edge) => { let a = ((x - X) * k - (z - Z) * s) * ZOOM, b = ((x - X) * s + (z - Z) * k) * ZOOM; const d = Math.hypot(a, b); if (d > 142) { if (!edge) return null; a *= 142 / d; b *= 142 / d; } return [MID + a, MID + b]; };
  mc.fillStyle = '#7f9a6a'; mc.fillRect(0, 0, 320, 320); mc.save(); mc.translate(MID, MID); mc.rotate(g.yaw); mc.scale(ZOOM / PX, ZOOM / PX); mc.drawImage(base, -MX(X), -MZ(Z)); mc.restore();
  for (const r of ALL) { const p = at(r.door.x, r.door.z); if (p) mark(mc, ...p, 9, g.done.has(r.id) ? '#2f9e4a' : '#d3222f'); }
  if (g.loot?.mode === 'run') mark(mc, ...at(g.loot.pos.x, g.loot.pos.z, true), 11, '#8a5a2a', 'B');
  if (g.thief?.thief) mark(mc, ...at(g.thief.pos.x, g.thief.pos.z, true), 12, '#e01030', '₹');
  const job = !g.story.m && story.target(); if (job) mark(mc, ...at(job.x, job.z, true), 12, '#d99a00', 'M');
  if (to) mark(mc, ...at(to.x, to.z, true), 13 + pulse * 2, '#d3222f', '!');
  const friend = []; for (const p of pals.values()) { p.root.getWorldPosition(want); friend.push([want.x, want.z]); mark(mc, ...at(want.x, want.z, true), 11, '#b01fd0'); }
  for (const f of friends) { const p = f.root.parent === scene && at(f.pos.x, f.pos.z); if (p) mark(mc, ...p, 8, '#1769e0', NAMES[f.who][0]); }
  arrow(mc, MID, MID, 17, 0);
  if ($('bigmap').hidden) return;
  bc.drawImage(base, 0, 0); const R = PX * 5;
  ALL.forEach((r, i) => mark(bc, MX(r.door.x), MZ(r.door.z), R, g.done.has(r.id) ? '#2f9e4a' : '#d3222f', i + 1));
  mark(bc, MX(COUNTER.x + 3), MZ(COUNTER.z), R, '#0b3d91', 'C'); // costumes and changing rooms
  mark(bc, MX(-14), MZ(50), R, '#0b3d91', '₹'); for (const [x, z] of friend) mark(bc, MX(x), MZ(z), R, '#b01fd0');
  if (to) { bc.strokeStyle = '#ffd84d'; bc.lineWidth = PX * 1.5; bc.beginPath(); bc.arc(MX(to.x), MZ(to.z), R * 1.6 + pulse * PX, 0, 7); bc.stroke(); }
  arrow(bc, MX(X), MZ(Z), PX * 7, -g.yaw);
}
// The map's buttons: pick a group, press a place, and you stand there.
const SHOWS = ['bharat', 'samandar', 'filmy', 'haveli', 'space', 'show7d'], AT = (name, x, z, out) => ({ name, x, z, out });
const GROUPS = { Rides: [], Water: [], Shows: [], Places: [] }; let group = 'Rides';
ALL.forEach((r, i) => GROUPS[SHOWS.includes(r.id) ? 'Shows' : r.need || r.id === 'raft' || ZONES.includes(r) && r.id !== 'maze' ? 'Water' : 'Rides'].push({ ...AT(r.name, r.door.x, r.door.z), n: i + 1, id: r.id }));
GROUPS.Places.push(AT('Ticket counter', -14, 56.4, true), AT('Paan shop', PAAN.x, PAAN.z + 2, true), AT('Mango drink', DRINKS.x, DRINKS.z + 1.4), AT('Dress counter', COUNTER.x, COUNTER.z + 1.9), AT('Changing room', ROOMS[0].x, ROOMS[0].z + .6), AT('Food street', 48.6, -14), AT('Toilet', TOILETS[0].x, TOILETS[0].z), { name: 'Battery cart', get x() { return carts[0].x + 2; }, get z() { return carts[0].z; } },
  ...STALLS.map(s => AT(s.name, s.door.x, s.door.z)), ...LAND.map(l => AT(l.name, l.x, l.z + 1)));
const NOGO = { ride: 'Get off the ride first', dead: 'You are in no state to walk', caught: 'Deal with the guard first' };
function goTo(p) {
  if (g.busy || g.carry || g.hop || !/walk|sit|queue|drive/.test(g.mode)) { audio.sfx('no'); return toast(NOGO[g.mode] || 'Finish this first'); }
  if (!p.out && !g.inside) { // from outside, the ticket is bought on the way in
    if (!g.ticket) { if (g.money < 600) { audio.sfx('no'); return toast('You need ₹600 for the ticket'); } g.money -= 600; g.ticket = true; }
    if (g.mode === 'queue') leaveLine(); openGate(); wearBand();
  }
  bigMap(false); audio.sfx('click');
  fade(() => { if (g.mode === 'queue') leaveLine(); g.leaveCart(); me.route = []; g.water = null; g.under = 0; g.vel.set(0, 0, 0); standAt(me, p.x, p.z, Math.PI); me.ok = null; settle(me); g.mode = 'walk'; g.yaw = 0; g.pitch = -.12; hud(); toast(p.name); });
}
function fillMap() {
  $('maptabs').replaceChildren(...Object.keys(GROUPS).map(k => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.setAttribute('aria-pressed', k === group); b.onclick = () => { group = k; fillMap(); $('maptabs').children[Object.keys(GROUPS).indexOf(k)].focus(); }; return b; }));
  $('biglist').replaceChildren(...GROUPS[group].map(p => { const b = document.createElement('button'); b.type = 'button'; if (p.n) { const n = document.createElement('i'); n.textContent = p.n; b.append(n); } b.append(p.name); if (g.done.has(p.id)) b.className = 'ok'; b.onclick = () => goTo(p); return b; })); $('biglist').scrollLeft = 0;
}
function bigMap(open = $('bigmap').hidden) {
  if (open === !$('bigmap').hidden) return; $('bigmap').hidden = !open;
  if (open) { fillMap(); g.freePointer = true; document.exitPointerLock?.(); return; } // the mouse is needed for the buttons
  document.activeElement?.blur(); if (!/dead|caught/.test(g.mode) && $('photo').hidden) { g.freePointer = false; if (!TOUCH && g.on) $('gl').requestPointerLock?.()?.catch?.(() => {}); }
}

// ---------- every panel on the game screen folds away ----------
const FOLD = { left: ['1', 'Meters'], right: ['2', 'Tasks'], mapbox: ['3', 'Map'] }; let keysOff = false;
for (const [id, [key, label]] of Object.entries(FOLD)) { const b = Object.assign(document.createElement('button'), { className: 'fold', type: 'button', tabIndex: -1 }); b.onclick = e => { e.stopPropagation(); fold(id); }; $(id).append(b); b.dataset.key = key; b.dataset.label = label; }
function fold(id, off) { const el = $(id), b = el.querySelector('.fold'), min = el.classList.toggle('min', off); b.textContent = (TOUCH ? '' : b.dataset.key + ' ') + (min ? b.dataset.label : '–'); b.setAttribute('aria-label', (min ? 'Show ' : 'Hide ') + b.dataset.label.toLowerCase()); b.setAttribute('aria-expanded', !min); }
for (const id in FOLD) fold(id, false);
$('map').onclick = () => bigMap(true); $('bigshut').onclick = () => bigMap(false);
$('biglist').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); $('biglist').scrollLeft += e.deltaY; } }, { passive: false }); // a plain mouse wheel also moves the row

// ---------- loop ----------
let avg = .02, first = null, keepT = 0, time = 0, chatT = 8, slow = 0, calm = 0, wait = 300, sharp = TOUCH ? Math.min(devicePixelRatio, 1.6) : ratio,  frame = 0;
function step(dt) {
  time += dt;
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].s -= dt) <= 0) timers.splice(i, 1)[0].f();
  stepRides(dt); stepLine(dt); g.slot = queue.indexOf(me);
  if (g.mode === 'walk') { moveMe(dt); stepWater(dt); stepHits(); if (!g.carry && !g.busy && g.mode === 'walk') { const r = rides.find(r => r.walkIn && Math.abs(me.pos.x - r.door.x) < 1.5 && me.pos.z < r.door.z - 2.3 && me.pos.z > r.door.z - 5); if (r) board(r); } } else if (g.mode === 'air') stepAir(dt);
  stepWet(dt); more.tick(time); for (const z of ZONES) { const n = z.door.distanceToSquared(camera.position) < 8100; if (z.G) z.G.visible = n || z.door.distanceToSquared(camera.position) < 36000; if (n) z.tick?.(time); }
  if (g.mode !== 'ride') stepMeters(g.m, { rest: g.mode === 'sit' }, dt);
  if (g.vomitIn > 0 && g.mode === 'walk' && (g.vomitIn -= dt) <= 0) { g.vomitIn = 0; vomit(); }
  stepSnack(dt); dress.step(); stepFriends(dt); crowd.forEach(p => stroll(p, dt)); masti.step(dt); wheels.step(dt); fair.step(dt, time); story.step(dt, time); extras.step(dt, time); monkeys.step(dt, time); animals.step(dt, time, camera.position); holi.step(dt); drone.step(dt, time); traffic.step(dt, time, camera.position, n => audio.sfx(n)); birds(dt, time, me.pos, me.speed > 4 || g.mode === 'drive', dark); separate(); stepDrops(dt);
  bar.rotation.z += ((g.inside ? 1.45 : 0) - bar.rotation.z) * (1 - Math.exp(-dt * 3)); bar.position.set(4.8 - Math.cos(bar.rotation.z) * 4.9, 1.05 - Math.sin(-bar.rotation.z) * 4.9, 40); bar.rotation.y = Math.PI; 
  if (g.mode === 'walk' && !talking && (chatT -= dt) < 0) { const p = crowd.filter(c => near(c.pos.x, c.pos.z, 9))[0]; chatT = 7 + Math.random() * 8; if (p) say('chatter', p.voice); }
  animate(dt);
  for (const p of everyone) if (p === me || p.scene || p.root.parent !== scene || p.pos.distanceToSquared(camera.position) < 3600) p.update(dt, time);
  fun.step(dt, time, dark);
  if ((frame & 7) === 0) for (const p of everyone) { const d = p.root.parent === scene ? p.pos.distanceToSquared(camera.position) : p.held || g.ride?.riders.includes(p) ? 9 : 400; p.detail(p === me && !TOUCH || d < (TOUCH ? 6 : 26) ? 0 : p === me || d < (TOUCH ? 60 : 220) ? 1 : 2); };
  for (const r of rides) { const near = r === g.ride || r.door.distanceToSquared(camera.position) < 4900; for (const p of r.riders) if (p) { p.root.visible = near; if (near) p.update(dt, time); } }
  stepPals(dt);
  if (g.cart && wheels.tuned()) audio.setMusic(0); else if (g.mode !== 'ride') audio.setMusic(.7 * clamp(1.2 - Math.hypot(me.pos.x, me.pos.z - 14) / 60)); else audio.setMusic(g.ride?.theme ? 0 : .06); hearShow();
}
masti = startMasti({ g, me, friends, crowd, everyone, scene, onEvent: k => { if (k === 'ko') g.slow = 1.5; story?.event(k); }, netHit: (to, k) => net?.send({ t: 'hit', to, k }), say, toast, score, hud, later, turn, walkTo, stroll, trail, audio, $, TOUCH, pals, spawnStaff: () => { const n = pick(spots); return spawn(LOOKS.guard, n.x, n.z, Math.random() * 6, 'guard'); } });
dress = startDress({ g, me, near, audio, say, toast, score, hud, later, $ }); fair = startFair({ g, me, friends, crowd, scene, camera, audio, say, toast, score, hud, later, $, masti });
buildAds(scene); const jets = buildJets(scene, 0, 14, .8, TOUCH);
const HOLI_AT = spots.filter(s => ![0, 1, 2, 3, 4, 5, 6, 7].some(i => blocked(s.x + Math.cos(i * .785) * 1.7, s.z + Math.sin(i * .785) * 1.7, .3)) && s.x > 3).sort((a, b) => Math.hypot(a.x - 9, a.z - 20) - Math.hypot(b.x - 9, b.z - 20))[0]; spots.splice(spots.indexOf(HOLI_AT), 1);
const fun = buildFun(scene, { g, me, spots, doors: [...ALL, ...STALLS].map(r => r.door), blocked, few: TOUCH, score, audio, toast, wet: wetGround, ripple }); GROUPS.Places.push(...MATS.map((m, i) => AT(`Bounce mat ${i + 1}`, m.x, m.z + 2.4)));
const holi = buildHoli(scene, HOLI_AT, { g, me, keys, hold, crowd, friends, staff: masti.staff, chase: p => masti.chase(p), audio, say, toast, score, heat: n => masti.heat(n), blocked, event: k => masti.event(k) });
const drone = buildDrone(scene, { g, me, heat: n => masti.heat(n), audio, toast });
const animals = buildAnimals(scene, spots, LAKES, { g, me, settle, clearPath, blocked, circles, audio, toast, score, few: TOUCH });
const monkeys = buildMonkeys(scene, spots, { g, me, clearPath, settle, holding: () => snackT > 0, drop: () => { snackT = 0; snack.removeFromParent(); }, audio, say, toast, score, event: k => masti.event(k), crowd });
wheels = startCarts({ g, me, friends, crowd, staff: masti.staff, scene, keys, stick, carts, audio, say, toast, score, masti, settle, camYaw });
const show = () => { $('fear').style.width = g.m.fear + '%'; $('dizzy').style.width = g.m.dizzy + '%'; $('heat').style.width = (g.heat || 0) * 100 + '%'; { const s = Math.floor((g.wanted || 0) + .001); $('stars').textContent = s ? '★'.repeat(s) + '☆'.repeat(5 - s) : ''; } $('breath').style.width = (g.water ? g.air : g.m.breath) * 100 + '%'; { const row = [g.m.fear > 2, g.m.dizzy > 2, g.heat > .02 || g.wanted > 0, (g.water ? g.air : g.m.breath) < .98]; row.forEach((on, i) => { $('left').children[i].hidden = !on; }); $('left').classList.toggle('calm', !row.some(Boolean)); } $('gl').classList.toggle('under', g.under > .3); setKeys(); const a = action(), t = a ? (TOUCH ? '' : 'E   ') + a[0] : ''; $('prompt').classList.toggle('show', !!a); if ($('prompt').textContent !== t) $('prompt').textContent = t; if (frame % 3 === 0) drawMap(); };
// Draw everything once while the ticket is printing, so nothing new has to load in the middle of play.
{ const back = []; scene.traverse(o => { back.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); for (const [o, v, f] of back) { o.visible = v; o.frustumCulled = f; } photo(); }

// ---------- who you are: name and body, chosen on the ticket ----------
const saved = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private window */ } };
const setName = v => { const n = v.trim().slice(0, 14); NAMES.player = n || 'You'; $('who').textContent = NAMES.player; saved('name', n); };
story = startStory({ g, me, friends, crowd, scene, spots, say, toast, score, hud, later, audio, $, saved, rides: ALL, carts, party: t => night.party(t) }); const back = story.load();
extras = startExtras({ g, me, friends, crowd, everyone, scene, spots, rides, say, toast, score, hud, audio, walkTo, settle, clearPath, setBalloons, setSky: t => { skyTime = t; }, party: t => night.party(t), holi: () => { holi.all(); hold('pichkari'); }, saved });
let hero = 0;
const setHero = i => { hero = i; me.wear(HEROES[i]); me.detail(0); g.story.wearCrown(); extras?.dress(); saved('hero', i); };
{ // a small portrait of everyone you can be, drawn with the game's own renderer
  const set = new THREE.Scene(), cam = new THREE.PerspectiveCamera(17, 3 / 4, .1, 10), key = new THREE.DirectionalLight('#fff', 4.5), size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(), mine = HEROES[+saved('hero')] ? +saved('hero') : 0;
  set.environment = scene.environment; set.environmentIntensity = 1.8; set.background = new THREE.Color('#9fd0ea'); key.position.set(.6, .6, 3); set.add(key); renderer.setPixelRatio(1); renderer.setSize(120, 160, false);
  HEROES.forEach((look, i) => {
    const p = new Person(look); p.detail(0); for (let k = 0; k < 6; k++) p.update(.2, 0); set.add(p.root); const y = p.model.joints[2].y; cam.position.set(.35, y, 2); cam.lookAt(0, y + .01, 0); renderer.render(set, cam); set.remove(p.root);
    const label = document.createElement('label'), radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'hero', checked: i === mine }), pic = Object.assign(document.createElement('canvas'), { width: 120, height: 160 });
    pic.getContext('2d').drawImage(renderer.domElement, 0, 0); radio.setAttribute('aria-label', look.label); radio.onchange = () => { setHero(i); if (time === 0) { g.show = performance.now() / 1000 + 3.5; audio.startAudio(); say('me_idle', null, true); } }; label.append(radio, pic); $('row').append(label); if (i === mine) requestAnimationFrame(() => label.scrollIntoView({ block: 'nearest', inline: 'center' }));
  });
  renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); setHero(HEROES[mine] ? mine : 0);
}
{ // making or joining a shared game
  const show = (kind, text, code) => {
    $('mpstatus').textContent = text; const on = kind === 'host' || kind === 'on'; $('mpstart').hidden = on || kind === 'wait'; $('mpshare').hidden = kind !== 'host'; $('mpleave').hidden = kind === 'off'; $('mpcode').textContent = kind === 'host' ? code : '';
    if (kind === 'on') toast('Connected'); if (kind === 'off') net = null;
  };
  const go = code => { net?.close(); net = connect({ code, heroes: HEROES.length, onMessage: onNet, onStatus: show }); };
  const join = () => { const c = cleanCode($('code').value); $('code').value = c; if (c.length !== 5) { $('mpstatus').textContent = 'The code has 5 letters.'; return; } me.pos.x += time === 0 ? 1.3 : 0; go(c); };
  $('mpmake').onclick = () => go(); $('mpjoin').onclick = join; $('code').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); join(); } };
  $('mpleave').onclick = () => { net?.close(); onNet({ t: 'end' }); show('off', 'You are playing alone.'); };
  $('mpshare').onclick = async () => { const url = `${location.origin}${location.pathname}?join=${$('mpcode').textContent}`; try { if (TOUCH && navigator.share) await navigator.share({ title: 'Blue World Ka Raja', url }); else { await navigator.clipboard.writeText(url); $('mpstatus').textContent = 'Link copied. Send it to a friend.'; } } catch (e) { if (e.name !== 'AbortError') $('mpstatus').textContent = url; } };
  const c = cleanCode(new URLSearchParams(location.search).get('join') || ''); if (c.length === 5) { $('code').value = c; $('mpstatus').textContent = 'Type your name, then press Join.'; }
}
$('name').value = saved('name') || ''; setName($('name').value); $('name').oninput = e => setName(e.target.value); $('name').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('play').click(); } };
const blur = TOUCH ? () => {} : buildBlur(renderer); let last = performance.now(); const far = buildFar(scene, TOUCH ? 48 : 95);
function loop(now) {
  requestAnimationFrame(loop);
  const real = (now - last) / 1000, dt = Math.max(0, Math.min(.25, real)); last = now; // a frame can be stamped earlier than the last one
  frame++;
  if (g.on) {
    g.slow = Math.max(0, (g.slow || 0) - dt); document.body.classList.toggle('filmy', g.slow > 0); const pace = g.slow > 0 ? dt * .28 : dt; for (let n = Math.ceil(pace / .05), i = 0; i < n; i++) step(pace / n); show(); moveCamera(dt); // a slow phone gets fewer pictures, not a slower game
    slow = real > .021 && real < .2 ? slow + 1 : Math.max(0, slow - .5); // weak laptop: drop resolution before frames
    if (real < .2) avg += (real - avg) * .04;
    if (slow > 40 && frame > keepT) {
      if (ratio > .6) { first ||= { ratio, avg }; ratio = Math.max(.6, ratio - .2); slow = calm = 0; wait *= 2; resize(); }
      else if (first && slow > 100) { if (avg > first.avg * .88) { ratio = first.ratio; keepT = frame + 3600; resize(); } first = null; slow = 0; } // a softer picture did not help (power saving, slow processor): give the sharp one back
    }
    calm = real < .0185 ? calm + 1 : Math.max(0, calm - 8); if (calm > wait && ratio < sharp) { ratio = Math.min(sharp, ratio + .2); calm = 0; resize(); } // phones start soft and get sharper; sharp again once it runs well, waiting longer each time that was wrong
  } else if (time === 0) { // menu: your hero up front, friends dancing behind, the park busy at the back
    const t = now / 1000, near = innerWidth < innerHeight ? 1.6 : 0, land = Math.min(1, t / 6);
    camera.position.set(.5 + Math.sin(t * .22) * .7, 1.5 + (1 - land) ** 3 * 9, 32.3 + near + Math.cos(t * .17) * .25 + (1 - land) ** 3 * 8); camera.lookAt(.35, 1.42, 26);
    sun.target.position.set(0, 0, 20); sun.position.copy(sun.target.position).addScaledVector(sunDir, 85);
    if (!g.stage) g.stage = [me, ...friends].map(p => [p, p.pos.clone(), p.yaw]);
    [me, ...friends].forEach((p, i) => { p.pos.set([0, -1.75, 1.75, -3.1, 3.2][i], 0, [28.6, 26.6, 26.4, 25.4, 25][i]); p.root.rotation.y = p.yaw = [.08, .3, -.3, .4, -.4][i]; p.speed = 0; p.pose = i || t < (g.show || 0) ? 'dance' : 'idle'; });
    for (const p of crowd) if (p.root.parent === scene && Math.abs(p.pos.x) < 4.5 && p.pos.z > 21 && p.pos.z < 36) { p.pos.x = p.pos.x < 0 ? -5 : 5; p.goal = null; }
    animate(dt); for (const r of rides) { r.update(dt, false); for (const p of r.riders) if (p) p.update(dt, t); } crowd.forEach(p => stroll(p, dt)); everyone.forEach(p => p.update(dt, t));
  }
  const inside = g.mode === 'ride' && !!g.ride.dark, w = weather(camera, inside && (g.ride.light || .1), skyTime ?? (time > 0 ? net ? undefined : 60 + time : 482)); // alone the day starts in sunshine; with friends everybody shares the real clock
  audio.setRain(g.on ? w.rain * (inside ? .2 : 1) : 0);
  jets.step(dt, now / 1000, w.lamp > .5, camera); night(dt, now / 1000, w, camera, g.on && !inside); if (g.on && w.lamp > .5 !== dark) { dark = w.lamp > .5; toast(dark ? 'Night in the park. Look up!' : 'Good morning!'); }
  if (g.on && w.rain > .3 !== raining) { raining = w.rain > .3; toast(raining ? 'It is raining!' : 'The rain stopped'); }
  if (g.on && w.rain > .6 && Math.random() < dt / 22) audio.sfx('thunder');
  far(camera); if (frame % (TOUCH ? 3 : 2) === 0) renderer.shadowMap.needsUpdate = true; // shadows every second or third frame: less work, no visible change
  const film = g.mode === 'ride' && g.ride.film; if (film) { renderer.setRenderTarget(film.target); renderer.render(film.scene, film.camera); renderer.setRenderTarget(null); }
  renderer.render(scene, camera);
  wetGround.value += (w.rain - wetGround.value) * dt * (w.rain > wetGround.value ? .3 : .04); // the ground stays wet for a while
  blur(dt, !g.on ? 0 : g.mode === 'ride' ? g.outside || inside ? 0 : clamp(g.ride.wind) : g.cart ? clamp((Math.abs(g.cart.v) - 5) / 6) * .7 : clamp((me.speed - 7) / 3.5) * .6);
}
renderer.compile(scene, camera);
requestAnimationFrame(loop);

// ---------- input ----------
let locked = false;
const start = () => {
  audio.startAudio(); $('menu').classList.add('off'); $('topbtns').classList.add('on'); for (const id of ['left', 'right', 'mapbox', 'keys']) $(id).hidden = false;
  if (g.stage) { for (const [p, at, yaw] of g.stage) { p.pos.copy(at); p.root.rotation.y = p.yaw = yaw; p.pose = 'idle'; } g.stage = null; }
  if (time === 0) { g.intro = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 5; g.from = { p: camera.position.clone(), q: camera.quaternion.clone() }; later(() => say('intro'), 2.5); toast('The ticket counter is on your left'); }
  g.on = true; hud(); document.activeElement?.blur(); if (!TOUCH) $('gl').requestPointerLock?.()?.catch?.(() => {}); // without lock, dragging works
};
// Phones play sideways: Android turns by itself in full screen, an iPhone is asked to. Some in-app browsers never turn, so upright stays possible.
const sideways = async () => { if (!TOUCH || document.body.classList.contains('upright')) return; try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* not allowed here: the turn screen asks instead */ } };
$('wide').onclick = sideways; $('upright').onclick = () => document.body.classList.add('upright'); addEventListener('resize', () => { if (getComputedStyle($('turn')).display !== 'none') pause(); });
const tear = () => { sideways(); if (time > 0) return start(); $('ticket').classList.add('torn'); audio.startAudio(); audio.sfx('tear'); setTimeout(() => { start(); $('ticket').classList.remove('torn'); }, 620); };
const pause = () => { closeChat(); if (!g.on) return; g.on = false; bigMap(false); for (const k in keys) keys[k] = false; audio.setWind(0); audio.setMusic(0); $('stubword').textContent = 'Resume'; $('menu').classList.remove('off'); };
$('play').onclick = tear; $('play').disabled = false; $('stubword').textContent = 'Play';
$('best').textContent = best ? 'Best score: ' + best : '';
if (back) { const b = document.createElement('button'); b.type = 'button'; b.id = 'fresh'; b.textContent = 'Start over'; b.onclick = () => { if (b.dataset.sure) { saved('park', ''); saved('samosa', '[]'); saved('wear', '{}'); location.reload(); } else { b.dataset.sure = 1; b.textContent = 'Lose all progress? Tap again'; } }; $('best').textContent = `Welcome back! Missions ${g.story.i}/12, rides ${g.done.size}, ₹${g.money} `; $('best').append(b); }
const NOTICES = ['One blue slipper, left foot only, found near the lake.', 'Hold your cap on the coaster. Yesterday’s cap is still in a tree.', 'Please use the dustbin when you feel sick. It is hungry.', 'The lemon water contains lemon. We checked twice.', 'If you jump off a ride, the park will not catch you.', 'The bear has danced since morning. Please clap.', 'Twenty golden samosas are hidden in the park. Who hides samosas?', 'Overheard at the gate: type NAACHO in the code box.', 'Keep an eye on your wallet near the fountain.'];
let nt = 0; const notice = () => { $('notice').textContent = NOTICES[nt++ % NOTICES.length]; }; notice(); setInterval(() => { if (!g.on) notice(); }, 6000);
const photoBooth = startPhoto({ g, me, friends, scene, renderer, camera, audio, score, $, night: () => dark, lock: () => { if (!TOUCH) $('gl').requestPointerLock?.()?.catch?.(() => {}); } }); $('photobtn').onclick = () => photoBooth.snap();
$('cheat').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { $('cheatsay').textContent = extras.cheat(e.target.value); e.target.value = ''; } };
// ---------- main screen: Controls and Friends slide in from the side ----------
const setMode = n => { spice = n; $('modename').textContent = ['Family', 'Normal', 'Adult 18+'][n]; $('adultask').hidden = true; for (const b of $('modes').children) b.setAttribute('aria-pressed', +b.dataset.mode === n); };
$('modes').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mode === '2' && spice !== 2) { $('adultask').hidden = false; $('adultyes').focus(); } else { setMode(+b.dataset.mode); shut(); } };
$('adultyes').onclick = () => { setMode(2); shut(); }; $('adultno').onclick = () => { $('adultask').hidden = true; };
const sheets = [$('side'), $('mp'), $('mode')], shut = () => sheets.forEach(d => { d.open = false; });
$('menu').addEventListener('click', e => { if (e.target.closest('.shut') || !e.target.closest('.tab')) shut(); });
addEventListener('keydown', e => { if (e.code === 'Escape' && !g.on) shut(); });
if ($('code').value) $('mp').open = true; // came from a friend's link
document.addEventListener('pointerlockchange', () => { const was = locked; locked = !!document.pointerLockElement; if (was && !locked && !g.freePointer) pause(); });
addEventListener('blur', pause);
const turnView = (x, y) => { if (g.mode === 'game') fair.aimBy(x, y); else if (g.mode === 'ride') { g.look.x = clamp(g.look.x + x, -2, 2); g.look.y = clamp(g.look.y + y, -1.1, 1.1); } else { camYaw.t = TOUCH ? 1.2 : 4; g.yaw += x; g.pitch = clamp(g.pitch + y, -1.1, .6); } };
addEventListener('mousemove', e => {
  if (TOUCH || !g.on || !(locked || e.buttons)) return;
  turnView(-e.movementX * .0023, -e.movementY * .0023);
});
addEventListener('keydown', e => { if (!g.on || e.defaultPrevented) return; if (g.mode === 'dead' && (e.code === 'Enter' || e.code === 'KeyE') && !e.repeat) return revive(); if (e.code === 'Escape') return $('bigmap').hidden ? pause() : bigMap(false); if (/Space|Arrow/.test(e.code)) e.preventDefault(); if (!e.repeat) { keys[e.code] = true; press(e.code); } });
$('again').onclick = revive;
// ---------- key hints, which are also the buttons on a phone ----------
const RARE = ['KeyJ', 'KeyZ', 'KeyU', 'KeyR', 'KeyF', 'KeyN', 'KeyK', 'KeyP'], few = l => g.mode !== 'walk' || g.water ? l : [...l.filter(c => !RARE.includes(c[0])), ['Digit9', '9', g.allKeys ? 'Less' : 'Masti +'], ...(g.allKeys ? l.filter(c => RARE.includes(c[0])) : [])]; // the main buttons show, the rest wait behind one
const chips = () => g.mode === 'ride' ? [['Space', 'Space', 'Scream', 1], ...(g.ride.dark ? [] : [['KeyV', 'V', 'Outside view']]), ['KeyC', 'C', 'Close eyes', 1], ['KeyJ', 'J', 'Jump off']]
  : g.mode === 'queue' ? (g.slot > 0 ? [['KeyP', 'P', 'Push ahead']] : [])
  : g.mode === 'game' ? [['KeyE', TOUCH ? '' : 'Click', fair.label()], ['KeyL', 'L', 'Leave']]
  : g.mode === 'drive' ? [['KeyH', 'H', 'Horn'], ['KeyR', 'R', 'Radio'], ['ShiftLeft', 'Shift', 'Fast', 1], ['Space', 'Space', 'Brake', 1]]
  : extras.atShop() ? [['KeyN', 'N', 'Next item']]
  : g.mode !== 'walk' ? masti.chips(near) : g.water ? [...(g.water.deep > .9 && g.item !== 'tube' ? [['KeyC', 'C', 'Hold to dive', 1]] : []), ['KeyP', 'P', 'Pani splash'], ['KeyL', 'L', g.carry ? 'Throw' : 'Lift someone'], ...(masti.victim() ? [['KeyU', 'U', 'Utaro pant']] : []), ['KeyN', 'N', 'Dance', 1]]
  : [...(holi.held() ? [['KeyH', 'H', 'Holi colour', 1]] : []), ...masti.chips(near), ...([...pals.values()].some(p => p.root.parent === scene && p.pos.distanceTo(me.pos) < 3) ? [['KeyF', 'F', 'High five']] : crowd.some(c => near(c.pos.x, c.pos.z, 4)) ? [['KeyR', 'R', 'Roast'], ['KeyF', 'F', 'High five']] : []), ['Space', 'Space', 'Jump'], ['KeyC', 'C', 'Crouch', 1], ['KeyN', 'N', 'Dance', 1]];
let chipNow = '';
function setKeys() {
  const close = chatPals(), near1 = close.length && close;
  const list = keysOff && !TOUCH ? [['Digit4', '4', 'Show keys']] : [...(TOUCH ? [] : [['Digit4', '4', 'Hide keys'], ['KeyM', 'M', 'Map'], ...(g.mode === 'walk' && !g.water ? [['ShiftLeft', 'Shift', 'Fast run', 1]] : [])]), ...(TOUCH && action() ? [['KeyE', 'E', g.mode === 'sit' ? 'Stand' : 'Use']] : []), ...few(chips()), ...(near1 && g.mode !== 'dead' ? [['Enter', 'Enter', near1.length > 1 ? 'Chat with ' + near1.length + ' players' : 'Chat with ' + near1[0].net.n]] : [])], id = list.map(c => c[2]).join(); if (id === chipNow) return; chipNow = id;
  $('keys').replaceChildren(...list.map(([code, k, t]) => { const b = document.createElement('button'), kb = document.createElement('kbd'); b.type = 'button'; b.tabIndex = -1; kb.textContent = k; b.append(...(TOUCH ? [t] : [kb, t])); if (code === 'KeyE') b.className = 'main'; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (!g.on) return; keys[code] = true; press(code); }; if (code === 'Enter') { b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); }; b.onclick = openChat; return b; } b.onpointerup = b.onpointercancel = b.onpointerleave = () => { keys[code] = false; if (code === 'KeyE') fair.fire(false); }; return b; }));
  for (const c of ['Space', 'ShiftLeft', 'KeyC', 'KeyN', 'KeyE', 'KeyF', 'KeyG', 'KeyH', 'KeyT', 'KeyP', 'KeyR', 'KeyV', 'KeyJ', 'KeyB', 'KeyL', 'KeyO', 'KeyK', 'KeyU', 'KeyZ']) if (TOUCH && !list.some(l => l[0] === c)) keys[c] = false;
}
if (TOUCH) { // left thumb moves, right thumb looks
  const el = $('gl'); let L = null, R = null;
  el.addEventListener('pointerdown', e => { if (!g.on) return; if (e.clientX < innerWidth * .45 && !L) { L = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('stick').style.cssText = `left:${L.x}px;top:${L.y}px;display:block`; } else if (!R) R = { id: e.pointerId, x: e.clientX, y: e.clientY }; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (L?.id === e.pointerId) { const x = e.clientX - L.x, y = e.clientY - L.y, d = Math.hypot(x, y), k = Math.min(1, d / 48) / (d || 1); if (d > 62) { L.x += x * (1 - 62 / d); L.y += y * (1 - 62 / d); $('stick').style.left = L.x + 'px'; $('stick').style.top = L.y + 'px'; } stick.x = x * k; stick.y = y * k; stick.on = d > 8; $('knob').style.transform = `translate(${stick.x * 34}px,${stick.y * 34}px)`; keys.KeyW = stick.y < -.35; keys.KeyS = stick.y > .35; keys.KeyA = stick.x < -.35; keys.KeyD = stick.x > .35; }
    if (R?.id === e.pointerId) { turnView(-(e.clientX - R.x) * .0062, -(e.clientY - R.y) * .0062); R.x = e.clientX; R.y = e.clientY; }
  });
  const up = e => { if (L?.id === e.pointerId) { L = null; Object.assign(stick, { x: 0, y: 0, on: false }); keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; $('stick').style.display = 'none'; $('knob').style.transform = ''; } if (R?.id === e.pointerId) R = null; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  $('pausebtn').onclick = () => pause(); $('mutebtn').onclick = () => press('KeyQ');
}
addEventListener('contextmenu', e => { if (g.on) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; if (/KeyE|Space/.test(e.code)) fair.fire(false); });
if (!TOUCH) { $('gl').addEventListener('pointerdown', () => { if (g.on && g.mode === 'game') fair.fire(true); else if (g.on && holi.held()) keys.KeyH = true; }); addEventListener('pointerup', () => { fair.fire(false); keys.KeyH = false; }); }

if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') window.game = { fun, MATS, pickLine, floorAt, jets, far, holi, drone, animals, monkeys, traffic, get extras() { return extras; }, story, carts, STALLS, get fair() { return fair; }, masti, say, start, g, me, friends, crowd, queue, rides, step, show, moveCamera, keys, press, action, renderer, scene, camera, blocked, everyone, spots, pals, get net() { return net; }, set sky(t) { skyTime = t; } };
requestAnimationFrame(() => requestAnimationFrame(() => $('boot').remove())); // the first picture is drawn behind the loading screen
