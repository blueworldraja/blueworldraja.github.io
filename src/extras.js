// Things that find you while you wander: hidden golden samosas, a pickpocket to chase, and cheat codes.
import * as THREE from 'three';
import { glowMap } from './night.js';
import { Batch } from './world.js';
import { STALLS } from './fair.js';

export const SAMOSAS = 20;
export function startExtras({ holi, g, me, friends, crowd, everyone, scene, spots, rides, say, toast, score, hud, audio, walkTo, settle, clearPath, setBalloons, setSky, party, saved }) {
  // ---------- golden samosas ----------
  const geo = new THREE.ConeGeometry(.24, .34, 3), gold = new THREE.MeshStandardMaterial({ color: '#ffc02a', emissive: '#a86400', metalness: .3, roughness: .35, flatShading: true }), shine = new THREE.SpriteMaterial({ map: glowMap, color: '#ffc640', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending });
  let found; try { found = new Set(JSON.parse(saved('samosa')) || []); } catch { found = new Set(); }
  const tops = rides.filter(r => r.top).slice(0, 5).map(r => ({ x: r.top.x, y: r.top.y, z: r.top.z - (r.id === 'monorail' ? 0 : 1.2) })), far = []; // five on the slide towers, the rest spread as wide as they go
  for (let s = spots[spots.length >> 1]; far.length < SAMOSAS - tops.length;) { far.push({ x: s.x, y: 0, z: s.z }); let best = -1; for (const n of spots) { const d = Math.min(...far.map(f => Math.hypot(f.x - n.x, f.z - n.z))); if (d > best) { best = d; s = n; } } }
  const all = [...far, ...tops].map((p, i) => { const m = new THREE.Mesh(geo, gold), s = new THREE.Sprite(shine); s.scale.setScalar(1.1); m.add(s); m.position.set(p.x, p.y + 1, p.z); m.visible = !found.has(i); scene.add(m); return m; });
  function eat(i) { found.add(i); all[i].visible = false; saved('samosa', JSON.stringify([...found])); g.money += 50; audio.sfx('win'); score(30, `Golden samosa ${found.size}/${SAMOSAS}!`); if (found.size === SAMOSAS) { g.money += 3000; score(300, 'All samosas! ₹3000,'); party(15); say('win', null, true); } hud(); }

  // ---------- the pickpocket ----------
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.16, .34, 12).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ff3b3b' })); cone.visible = false; scene.add(cone);
  let next = 110, T = null, big = false;
  function rob() {
    const p = crowd.find(p => p.who === 'ladka' && !p.home && !p.held && !p.fight && !(p.stun > 0) && p.pos.distanceTo(me.pos) < 28 && p.pos.distanceTo(me.pos) > 1.5 && clearPath(p.pos, me.pos)); if (!p) return false;
    T = { p, loot: 0, t: 0, go: null }; g.thief = p; p.thief = true; p.goal = null; return true;
  }
  function end(got) { const p = T.p; p.thief = false; p.goal = null; p.wait = 4; cone.visible = false; if (got) { p.stun = Math.max(p.stun || 0, 4); audio.sfx('slap'); if (T.loot) { g.money += T.loot + 100; score(60, `Got it back! ₹${T.loot} + ₹100 reward,`); say('thief_got', null, true); } } else if (T.loot) { toast('The thief got away'); audio.sfx('fail'); } T = g.thief = null; next = 150 + Math.random() * 120; hud(); }
  function run(dt) {
    const { p } = T, d = p.pos.distanceTo(me.pos); T.t += dt; if (p.fight || p.held) return end(false);
    if (T.loot && (p.stun > 0 || p.reel > 0 || d < .95 && g.mode === 'walk' && T.t > 2.5)) return end(true);
    if (!T.loot) { if (g.mode !== 'walk' || g.water || T.t > 14) return end(false); if (d > .75) { walkTo(p, me.pos, 4.2, dt); return settle(p); } T.loot = Math.min(500, Math.max(50, Math.round(g.money * .15 / 10) * 10)); T.t = 0; g.money -= T.loot; hud(); audio.sfx('drama'); toast(`Pickpocket! ₹${T.loot} gone. Catch him!`); say('thief', null, true); g.shake = .15; }
    if (d > 60 || T.t > 70 || !/walk|drive/.test(g.mode)) return end(false);
    if (!T.go || Math.hypot(T.go.x - p.pos.x, T.go.z - p.pos.z) < 1 || (T.left -= dt) < 0) { const l = spots.filter(n => { const q = Math.hypot(n.x - p.pos.x, n.z - p.pos.z); return q > 5 && q < 20 && clearPath(p.pos, n); }).map(n => [Math.hypot(n.x - me.pos.x, n.z - me.pos.z) - Math.hypot(n.x - p.pos.x, n.z - p.pos.z) * .4 + Math.random() * 6, n]).sort((a, b) => b[0] - a[0]); T.go = l[0]?.[1] || spots[Math.random() * spots.length | 0]; T.left = 5; }
    walkTo(p, T.go, T.t < 3 ? 5.7 : 4.7, dt); settle(p); cone.visible = true; cone.position.set(p.pos.x, 2.25 + Math.sin(T.t * 6) * .08, p.pos.z);
  }

  // ---------- the fashion stall: things you wear ----------
  const black = '#14161a', WEAR = {
    chashma: ['sunglasses', 200, 'head', b => { b.box(black, .062, .042, .012, .036, .1, .104).box(black, .062, .042, .012, -.036, .1, .104).box(black, .03, .008, .01, 0, .11, .106); for (const s of [-1, 1]) b.box(black, .006, .01, .11, s * .074, .108, .052); }],
    topi: ['red cap', 150, 'head', b => b.add(new THREE.SphereGeometry(.124, 18, 10, 0, 6.3, 0, 1.5).scale(1, .85, 1.12), '#d8232f', 0, .145, .004).add(new THREE.CylinderGeometry(.095, .1, .012, 18, 1, false, -1.57, 3.14), '#a81522', 0, .155, .085)],
    chain: ['gold chain', 900, 'spine', b => b.add(new THREE.TorusGeometry(.105, .011, 8, 30).scale(1, 1.25, 1).rotateX(-.28), '#ffc72a', 0, .4, .085).add(new THREE.CylinderGeometry(.034, .034, .012, 18).rotateX(Math.PI / 2 - .2), '#ffc72a', 0, .262, .13)],
  }, kit = {}; let owned, item = 0; try { owned = JSON.parse(saved('wear')) || {}; } catch { owned = {}; } // name → worn or not
  function dress() { for (const k in WEAR) { if (!owned[k]) { kit[k]?.removeFromParent(); continue; } if (!kit[k]) { const b = new Batch('metal'); WEAR[k][3](b); kit[k] = b.mesh(); } me.b[WEAR[k][2]].add(kit[k]); } } dress();
  // the same things on other players, from one number: 1 glasses, 2 cap, 4 chain, 8 crown
  const worn = () => Object.keys(WEAR).reduce((n, k, i) => n | (owned[k] ? 1 << i : 0), 0) | (g.story.crowned() ? 8 : 0);
  function dressPal(p, mask) { if (p.mask === mask && p.maskLook === p.look) return; p.mask = mask; p.maskLook = p.look; p.kit?.forEach(m => m.removeFromParent()); p.kit = Object.keys(WEAR).flatMap((k, i) => { if (!(mask & 1 << i)) return []; const b = new Batch('metal'); WEAR[k][3](b); const m = b.mesh(); p.b[WEAR[k][2]].add(m); return [m]; }); if (mask & 8) { const m = g.story.crown(); p.b.head.add(m); p.kit.push(m); } }
  const shop = STALLS.find(s => s.id === 'shop'), atShop = () => !!shop && g.mode === 'walk' && Math.hypot(me.pos.x - shop.door.x, me.pos.z - shop.door.z) < 1.9;

  // ---------- cheat codes ----------
  const CODES = {
    PAISA: ['₹5000 in your pocket', () => { g.money += 5000; }], HAWA: ['Six balloons. Jump and hold Space', () => setBalloons(6)], SHARIF: ['Guards have forgotten you', () => { g.wanted = 0; g.crime = 0; for (const p of everyone) p.chase = null; }], BADMASH: ['Five stars. Run!', () => { g.wanted = 5; }],
    RAAT: ['Night', () => setSky(700)], DIN: ['Day', () => setSky(60)], NAACHO: ['Everybody dance!', () => { for (const p of [...crowd, ...friends]) { p.goal = null; p.wait = 20; p.dancing = 20; } }], GOLGAPPA: ['Big heads', () => { g.bigHeads = !g.bigHeads; }], ROCKET: ['You run like the wind', () => { g.rocket = !g.rocket; }], DIWALI: ['Fireworks!', () => party(30)], HOLI: ['Holi hai!', () => holi()],
  };
  return {
    cheat(t) { const c = CODES[t.trim().toUpperCase()]; if (!c) { audio.sfx('no'); return 'No such code'; } c[1](); audio.sfx('horn'); hud(); return c[0]; }, get found() { return found.size; }, rob, all,
    dress, worn, dressPal, atShop, shopping: () => atShop() && (item = (item + 1) % 3, true),
    action() { if (!atShop()) return null; const k = Object.keys(WEAR)[item], [name, cost] = WEAR[k], has = k in owned; return [has ? `${owned[k] ? 'Take off' : 'Put on'} the ${name}` : `Buy ${name} ₹${cost}`, () => { if (!has) { if (g.money < cost) { audio.sfx('no'); return toast('Not enough money'); } g.money -= cost; audio.sfx('coin'); score(20, 'Looking sharp!'); say('style', null, true); } owned[k] = !owned[k]; saved('wear', JSON.stringify(owned)); dress(); hud(); }]; },
    step(dt, time) {
      for (let i = 0; i < all.length; i++) { const m = all[i]; if (!m.visible) continue; m.rotation.y = time * 2 + i; if (g.mode === 'walk' && Math.abs(m.position.x - me.pos.x) < 1 && Math.abs(m.position.z - me.pos.z) < 1 && Math.abs(m.position.y - 1 - me.pos.y) < 1.4) eat(i); }
      if (g.bigHeads || big) { big = g.bigHeads; for (const p of everyone) p.b.head.scale.setScalar(big ? 2.1 : 1); }
      if (T) run(dt); else if (g.inside && g.mode === 'walk' && !g.story.m && !g.wanted && !g.dare && g.money > 300 && (next -= dt) < 0 && !rob()) next = 6;
    },
  };
}
