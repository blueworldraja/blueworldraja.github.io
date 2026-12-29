// Missions: walk into the yellow light, do the job, get paid. Ten of them make you Blue World Ka Raja; after that, delivery jobs without end.
import * as THREE from 'three';
import { Batch } from './world.js';
import { CARTS } from './decor.js';
import { STALLS } from './fair.js';
import { LAND } from './more.js';

// A step is one of: at (go there), ev (something happens n times), test (a state of the game). secs is the time for that step.
export const MISSIONS = [
  { name: 'Snack attack', from: [-10, 26], pay: 150, steps: [{ t: 'Buy a snack from any cart', ev: 'snack', n: 1 }, { t: 'Take the gang to the fountain', at: [0, 21], r: 6 }, { t: 'Dance there (N)', ev: 'dance', n: 1 }] },
  { name: 'Selfie king', from: [8, 14], pay: 200, steps: [{ t: 'Take selfies at sights', ev: 'selfie', n: 3 }] },
  { name: 'Hot samosa', from: [-26, 10], pay: 250, steps: [{ t: 'Pick up the parcel', at: [-14, -8], r: 3 }, { t: 'Take it to the castle, run!', at: [20, -60], r: 5, secs: 24 }] },
  { name: 'Chaddi gang', from: [-14, -50], pay: 250, steps: [{ t: 'Pull down 2 friends’ pants (U)', ev: 'pant', n: 2, secs: 120 }] },
  { name: 'Mela king', from: [-18, 3], pay: 300, steps: [{ t: 'Win at the fair games', ev: 'fair', n: 2 }] },
  { name: 'Borrowed wheels', from: [6, -8], pay: 400, steps: [{ t: 'Get into a battery cart', test: g => g.mode === 'drive' }, ...[[-12, 10], [-46, 8], [-44, -18], [-14, -30], [-14, -62]].map((at, i) => ({ t: `Drive through light ${i + 1} of 5`, at, r: 4.5, cart: true, secs: 15 }))] },
  { name: 'Asli pehelwan', from: [-30, -30], pay: 400, steps: [{ t: 'Win fights (T, P, K)', ev: 'ko', n: 2 }] },
  { name: 'Catch me', from: [-14, -72], pay: 500, steps: [{ t: 'Make trouble until you have 2 stars', test: g => g.wanted >= 2 }, { t: 'Get away! Lose every star', test: g => g.wanted <= 0 }] },
  { name: 'Heart of steel', from: [-40, -88], pay: 500, steps: [{ t: 'Finish the ROLLER COASTER', ev: 'ride:coaster', n: 1 }, { t: 'Finish the FREE FALL', ev: 'ride:freefall', n: 1 }] },
  { name: 'Holi hai', from: [2, 18], pay: 500, steps: [{ t: 'Take a pichkari from the Holi tub', test: g => g.item === 'pichkari' }, { t: 'Colour people (hold H)', ev: 'holi', n: 6, secs: 150 }] },
  { name: 'Monkey business', from: [-10, -14], pay: 600, steps: [{ t: 'Buy a snack and wait for a monkey', test: g => g.loot?.mode === 'run' }, { t: 'Catch the monkey before it eats!', ev: 'monkey', n: 1, secs: 14 }] },
  { name: 'Blue World Ka Raja', from: [0, 10], pay: 2000, steps: [{ t: 'Get into a battery cart', test: g => g.mode === 'drive' }, { t: 'Drive to the castle', at: [20, -58], r: 7, cart: true, secs: 35 }, { t: 'Dance for your people (N)', ev: 'dance', n: 1 }] },
];

export function startStory({ g, me, friends, crowd, scene, spots, say, toast, score, hud, later, audio, $, saved, party, rides, carts }) {
  const s = g.story = { i: 0, m: null, k: 0, n: 0, left: 0, rest: 4 }, near = ([x, z]) => spots.reduce((a, b) => Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b);
  const fade = document.createElement('canvas'); fade.width = 1; fade.height = 64; { const c = fade.getContext('2d'), q = c.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#0000'); q.addColorStop(1, '#fff'); c.fillStyle = q; c.fillRect(0, 0, 1, 64); }
  const light = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 36, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb400', map: new THREE.CanvasTexture(fade), transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, fog: false })); light.visible = false; light.renderOrder = 3; scene.add(light);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 26, 12, 1, true), light.material); beam.position.y = 13; beam.visible = false; scene.add(beam);
  const crown = new Batch('metal').add(new THREE.CylinderGeometry(.115, .1, .06, 20, 1, true), '#ffc72a', 0, 0, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; crown.add(new THREE.ConeGeometry(.03, .09, 6), '#ffc72a', Math.sin(a) * .112, .07, Math.cos(a) * .112).add(new THREE.SphereGeometry(.013, 6, 5), i % 2 ? '#e2374f' : '#2f8fe0', Math.sin(a) * .118, .005, Math.cos(a) * .118); } const hat = crown.mesh(); hat.material = hat.material.clone(); hat.material.side = THREE.DoubleSide;
  s.crowned = () => s.i >= MISSIONS.length; s.crown = () => { const m = hat.clone(); m.position.set(0, .235, .01); return m; };
  s.wearCrown = () => { if (s.i < MISSIONS.length) return; hat.position.set(0, .235, .01); me.b.head.add(hat); };
  const job = () => { if (s.i < MISSIONS.length) return MISSIONS[s.i]; if (!s.job) { const p = () => spots[Math.random() * spots.length | 0], busy = [...STALLS, ...CARTS, ...LAND, ...rides.map(r => r.door)], open = spots.filter(q => !busy.some(k => Math.hypot(k.x - q.x, k.z - q.z) < 5)), a = open.reduce((m, q) => Math.hypot(q.x - me.pos.x, q.z - me.pos.z) < Math.hypot(m.x - me.pos.x, m.z - me.pos.z) ? q : m); let b = p(); // never on top of something you can play or buy
    for (let i = 0; i < 20 && !(Math.hypot(b.x - a.x, b.z - a.z) > 45); i++) b = p(); const d = Math.hypot(b.x - a.x, b.z - a.z); s.job = { name: 'Parcel job', from: [a.x, a.z], pay: Math.round(d * 1.5 / 10) * 10, steps: [{ t: 'Deliver the parcel', at: [b.x, b.z], r: 3.5, secs: Math.round(d / 3.1) + 8 }] }; } return s.job; };
  const big = (a, b, bad) => { const e = $('big'); e.replaceChildren(Object.assign(document.createElement('b'), { textContent: a }), Object.assign(document.createElement('span'), { textContent: b })); e.className = bad ? 'hud bad' : 'hud'; e.hidden = false; clearTimeout(s.bigT); s.bigT = setTimeout(() => { e.hidden = true; }, 3600); };
  const step = () => s.m?.steps[s.k], enter = () => { s.n = 0; s.left = step().secs || 0; s.old = -1; hud(); };
  function begin() { s.m = job(); s.k = 0; g.done2.clear(); audio.sfx('horn'); big(s.m.name, s.m.steps[0].t); say('mission', null, true); enter(); }
  function next() {
    if (++s.k < s.m.steps.length) { audio.sfx('coin'); enter(); return toast(step().t); }
    const m = s.m; s.m = null; s.job = null; s.rest = 6; g.money += m.pay; audio.sfx('win'); score(Math.round(m.pay / 2), 'Mission done!'); big('Mission passed!', `₹${m.pay} earned`); friends.forEach(f => { f.dancing = 4; }); later(() => say('mission_win', null, true), 1);
    if (s.i < MISSIONS.length && ++s.i === MISSIONS.length) { s.wearCrown(); party(20); crowd.forEach(p => { if (p.pos.distanceTo(me.pos) < 30) { p.goal = null; p.wait = 15; p.dancing = 15; } }); later(() => { big(`${$('who').textContent === 'You' ? 'You are' : $('who').textContent + ' is'} Blue World ${me.look.woman ? 'Ki Rani' : 'Ka Raja'}!`, 'All missions done. Parcel jobs are open'); say('win', null, true); }, 4); } hud(); save();
  }
  function fail(why) { s.m = null; s.rest = 5; audio.sfx('fail'); big('Mission failed', why, true); later(() => say('mission_fail', null, true), 1); hud(); }
  // no fixed place: point the map at the nearest thing that will do
  const close = l => { const p = l.map(o => o.door || o).sort((a, b) => Math.hypot(a.x - me.pos.x, a.z - me.pos.z) - Math.hypot(b.x - me.pos.x, b.z - me.pos.z))[0]; return p ? { x: p.x, z: p.z, hint: true } : null; };
  const guide = q => q.ev === 'snack' ? close(CARTS) : q.ev === 'fair' ? close(STALLS.filter(s => s.id !== 'shop')) : q.ev === 'selfie' ? close(LAND.filter(l => !l.note && !l.bear && !g.done2.has(l.name))) : q.ev?.startsWith('ride:') ? close(rides.filter(r => r.id === q.ev.slice(5))) : /cart/.test(q.t) ? close(carts) : null;
  const target = () => { const q = step(); if (q) return q.at ? { ...near(q.at), r: q.r } : guide(q); return g.inside && s.rest <= 0 ? { ...near(job().from), r: 1.5, start: true } : null; };
  // ---------- keep the progress on this device ----------
  let last = ''; const save = () => { if (!g.ticket) return; const t = JSON.stringify({ money: g.money, points: g.points, done: [...g.done], i: s.i }); if (t !== last) saved('park', last = t); };
  s.load = () => { try { const d = JSON.parse(saved('park')); if (!d) return false; g.money = Math.max(1500, +d.money || 0); g.points = Math.max(0, +d.points || 0); g.done = new Set((Array.isArray(d.done) ? d.done : []).filter(id => rides.some(r => r.id === id))); g.won = g.done.size === rides.length; s.i = Math.min(MISSIONS.length, Math.max(0, d.i | 0)); s.wearCrown(); return s.i > 0 || g.done.size > 0; } catch { return false; } };
  let saveT = 0;
  return {
    target, get line() { const q = step(); return q ? `${q.t}${q.n > 1 ? ` ${s.n}/${q.n}` : ''}${q.secs ? ` (${Math.max(0, Math.ceil(s.left))} s)` : ''}` : null; }, get number() { return s.i < MISSIONS.length ? `Mission ${s.i + 1} of ${MISSIONS.length}` : 'Parcel job'; }, load: s.load,
    event(k) { const q = step(); if (q?.ev === k && ++s.n >= q.n) next(); else if (q?.ev === k) hud(); },
    step(dt, time) {
      if ((saveT -= dt) < 0) { saveT = 4; save(); } if (s.rest > 0 && !s.m && (s.rest -= dt) <= 0) hud(); const q = step(), to = target(), spot = to && !to.hint;
      if (q && /murga|dead/.test(g.mode) || q && !$('caught').hidden) return fail(g.mode === 'dead' ? 'You are out' : 'You got caught');
      if (q?.secs) { s.left -= dt; if (Math.ceil(s.left) !== s.old) { s.old = Math.ceil(s.left); hud(); if (s.old <= 5 && s.old > 0) audio.sfx('click'); } if (s.left <= 0) return fail('Too late'); }
      light.visible = beam.visible = !!spot && g.mode !== 'ride'; if (spot) { const r = to.r, P = me.pos; light.material.opacity = Math.min(1, .12 + Math.max(0, Math.hypot(to.x - P.x, to.z - P.z) - r) / 6); light.position.set(to.x, .8, to.z); light.scale.set(r * (1 + Math.sin(time * 3) * .04), 1.7, r * (1 + Math.sin(time * 3) * .04)); beam.position.set(to.x, 13, to.z); beam.visible = Math.hypot(P.x - to.x, P.z - to.z) > 12;
        if (q && Math.hypot(P.x - to.x, P.z - to.z) < r && (q.cart ? g.mode === 'drive' : /walk|drive/.test(g.mode))) return next(); }
      if (q?.test?.(g)) next();
    },
    action(near2) { const t = !s.m && g.mode === 'walk' && target(); return t && near2(t.x, t.z, 1.7) ? [`Start: ${job().name}`, begin] : null; },
  };
}
