// The costume counter and changing rooms, where the real park has them: between London Circle and the water park. Rent a costume, change, swim, hand it back.
import * as THREE from 'three';
import { Batch, sign } from './world.js';
import { box } from './collide.js';
import { YARDS } from './rides.js';

const X = 54, Z = -88; // the building stands behind this line; you come from +z
export const COUNTER = { x: X - 3.6, z: Z + 8.4 }, ROOMS = [0, 1, 2].map(i => ({ x: X + 1.6 + i * 2.1, z: Z + 8.2 })), CROWD_AT = [[-1.1, .3], [1, .2], [-.4, 1.5], [.7, 1.4]].map(([x, z]) => [COUNTER.x + x, COUNTER.z + z]);
export function buildDress(scene) {
  const b = new Batch('wall'), C = COUNTER.x; YARDS.push([X - 7.5, Z - 7, X + 7.5, Z + 12]);
  box(X - 7, Z - 6.5, X + 7, Z + 5, 5); box(X - 7, Z + 5, X + .4, Z + 7.2, 1.2); for (let i = 0; i <= 3; i++) box(X + .5 + i * 2.1, Z + 5, X + .62 + i * 2.1, Z + 7.4, 2.6);
  b.box('#fff4e0', 14, 4.6, 11.5, X, 2.3, Z - .75).use('stone').box('#d8c8b0', 14.1, .7, 11.6, X, .35, Z - .75).use('metal').box('#1a9fc4', 14.8, .3, 15, X, 4.75, Z + .9);
  for (const x of [X - 7.1, X, X + 7.1]) b.cyl('#e9edf2', .09, .09, 4.7, x, 2.35, Z + 8.2, 10);
  // counter: shelves of folded costumes behind, a rail of hanging ones
  b.use('plain').box('#22303a', 6.4, 2.7, .1, C, 2.3, Z + 5.05).use('wood').box('#fff', 7.2, .12, 1.1, C, 1.12, Z + 6.7).use('metal').box('#0b3d91', 7, 1.05, .9, C, .54, Z + 6.7); const cols = ['#1450b8', '#f2b90f', '#d8232f', '#2f9e4a'];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) b.use('plain').box(cols[(i + r) % 4], .46, .2, .3, C - 2.8 + i * .56, 1.5 + r * .55, Z + 5.25).box(cols[(i + r + 1) % 4], .44, .16, .3, C - 2.8 + i * .56, 1.68 + r * .55, Z + 5.25);
  b.use('metal').beam('#c9d1da', [C - 3.2, 3.55, Z + 6.4], [C + 3.2, 3.55, Z + 6.4], .04); for (let i = 0; i < 9; i++) b.use('plain').box(cols[i % 4], .5, .62, .06, C - 2.7 + i * .68, 3.15, Z + 6.4).box('#0c2c6e', .46, .4, .06, C - 2.7 + i * .68, 2.64, Z + 6.4);
  // changing rooms: three curtained cubicles
  b.use('wood'); for (let i = 0; i <= 3; i++) b.box('#f3e3c8', .12, 2.6, 2.4, X + .56 + i * 2.1, 1.3, Z + 6.2); b.use('metal').beam('#c9d1da', [X + .5, 2.35, Z + 7.3], [X + 6.9, 2.35, Z + 7.3], .04);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 11; k++) b.use('plain').cyl(['#d8232f', '#1450b8', '#2f9e4a'][i], .085, .1, 1.95, X + .8 + i * 2.1 + k * .165, 1.36, Z + 7.3 + (k % 2) * .05, 7);
  for (let i = 0; i < 12; i++) b.use('metal').box(i % 2 ? '#8fa2b5' : '#a9b9c8', .56, 1.5, .1, X + 7.06, .8 + (i / 6 | 0) * 1.55, Z - 4 + (i % 6) * .6, 0, Math.PI / 2); // lockers on the side wall
  scene.add(b.mesh(), sign(['DRESS COUNTER', '₹100 + ₹100 deposit'], 6.4, 1.1, '#c4161c', '#fff', C, 4.2, Z + 8.45), sign(['CHANGING ROOM'], 6.2, 1, '#0b3d91', '#fff', X + 3.7, 4.2, Z + 8.45));
}
export function startDress({ g, me, near, audio, say, toast, score, hud, later, $ }) {
  let pushed = 0, told = false; g.costume = false; // rented, whether worn or not
  const on = () => me.swim.value > .5;
  const pay = () => { if (g.money < 200) { audio.sfx('no'); return toast('You need ₹200'); } g.money -= 200; g.costume = true; pushed = 0; audio.sfx('coin'); say('dress', null, true); toast('Now go to a changing room'); hud(); };
  const back = () => { g.costume = false; g.money += 100; audio.sfx('coin'); toast('₹100 deposit back'); hud(); };
  const change = r => { g.mode = 'act'; g.vel.set(0, 0, 0); audio.sfx('door'); $('fade').style.opacity = 1; later(() => { me.swim.value = on() ? 0 : 1; me.yaw = me.root.rotation.y = 0; }, .7); later(() => { $('fade').style.opacity = 0; g.mode = 'walk'; audio.sfx('door'); if (on()) { score(25, 'Ready for the water!'); say('dress_on', null, true); } else toast('Back in your own clothes'); }, 1.4); };
  return {
    action() {
      if (g.mode !== 'walk') return null;
      if (near(COUNTER.x, COUNTER.z + .4, 2.3)) {
        if (g.costume) return on() ? ['Change first, then return it', () => { audio.sfx('no'); toast('Use a changing room'); }] : ['Return the costume, get ₹100', back];
        return pushed < 3 ? [`Push through the crowd ${pushed}/3`, () => { pushed++; audio.sfx('slap'); if (pushed !== 2) say('dress_push', null, true); }] : ['Rent a costume ₹200', pay];
      }
      const r = ROOMS.find(r => near(r.x, r.z, 1.2)); if (!r) return null;
      return g.costume ? [on() ? 'Wear your own clothes' : 'Put on the costume', () => change(r)] : ['Get a costume first', () => { audio.sfx('no'); toast('Rent one at the dress counter'); }];
    },
    step() { if (g.water && !on() && !told) { told = true; toast('Costumes: dress counter near London Bridge'); } },
  };
}
