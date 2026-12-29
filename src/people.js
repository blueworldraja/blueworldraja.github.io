import * as THREE from 'three';
import { shrink } from './state.js';

// People are Rocketbox avatars prepared by tools/people.py: one skinned mesh each, 34 bones, three levels of detail.
// Face +z, feet at y = 0. The order of the bones is the order of RIG in tools/people.py.
const TREE = { hips: '', spine: 'hips', head: 'neck', armL: 'clavL', foreL: 'armL', armR: 'clavR', foreR: 'armR', legL: 'hips', shinL: 'legL', legR: 'hips', shinR: 'legR', chest: 'spine', ribs: 'chest', neck: 'ribs', clavL: 'ribs', clavR: 'ribs', handL: 'foreL', handR: 'foreR', fingL: 'handL', tipL: 'fingL', fingR: 'handR', tipR: 'fingR', footL: 'shinL', toeL: 'footL', footR: 'shinR', toeR: 'footR', jaw: 'head', lidL: 'head', lidR: 'head', thumbL: 'handL', thumbR: 'handR', lipL: 'head', lipR: 'head', brow: 'head' };
const NAMES = Object.keys(TREE), PARENT = NAMES.map(n => NAMES.indexOf(TREE[n]));
const models = {};

export async function loadPeople(progress, relief) { // relief: folds and stitching, only where the graphics card has room
  const get = async (f, kind) => { const r = await fetch('./assets/folk/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r[kind](); };
  const list = Object.entries(await get('people.json', 'json')), tex = new THREE.TextureLoader(); let n = 0;
  await Promise.all(list.map(async ([name, d]) => {
    const [bin, ...maps] = await Promise.all([get(name + '.bin', 'arrayBuffer'), ...Array.from({ length: d.skins }, (_, i) => tex.loadAsync(`./assets/folk/${name}${i || ''}.webp`))]), normalMap = relief ? await tex.loadAsync(`./assets/folk/${name}_n.webp`) : null;
    const lods = d.lods.map(({ at, v, i }) => {
      const g = new THREE.BufferGeometry(), take = (T, count, bytes) => { const a = new T(bin, at, count); at += bytes; return a; };
      const at16 = take(Int16Array, v * 4, v * 8), xyz = new Float32Array(v * 3); for (let k = 0; k < v; k++) for (let c = 0; c < 3; c++) xyz[k * 3 + c] = at16[k * 4 + c] / 12000;
      g.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(take(Uint16Array, v * 2, v * 4), 2, true));
      g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, v * 4, v * 4), 4, true));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, v * 4, v * 4), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, v * 4, v * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(take(Uint16Array, i, i * 2), 1));
      return g;
    });
    const mats = maps.map(map => { shrink(map); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return new THREE.MeshStandardMaterial({ map, normalMap, emissiveMap: map, emissive: '#fff', emissiveIntensity: .22, roughness: .78, alphaTest: .45, side: THREE.DoubleSide }); });
    models[name] = { lods, mats, joints: d.joints.map(j => new THREE.Vector3(...j)), inverses: d.joints.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z)) };
    progress?.(++n / list.length);
  }));
}

// The colour a body is painted at the spot nearest to (x, y, z) in its rest pose.
const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d', { willReadFrequently: true });
function tint(model, map, ...spots) {
  const { position: p, uv } = model.lods[2].attributes; cx.clearRect(0, 0, 128, 128); cx.drawImage(map.image, 0, 0, 128, 128);
  return spots.map(([x, y, z]) => { let best = 9, at = 0; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - x, p.getY(i) - y, p.getZ(i) - z); if (d < best) { best = d; at = i; } } const [r, g, b] = cx.getImageData(Math.min(127, uv.getX(at) * 128 | 0), Math.min(127, (map.flipY ? 1 - uv.getY(at) : uv.getY(at)) * 128 | 0), 1, 1).data; return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); });
}
// Loose trousers: one cloth tube per leg and one round the seat, re-shaped every frame between the falling waistband and the hem.
const SEG = 18, ROWS = 14, P = [0, 1, 2].map(() => new THREE.Vector3()), O = new THREE.Vector3();
function looseCloth(p) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(3 * ROWS * (SEG + 1) * 3), ix = [];
  for (let t = 0; t < 3; t++) for (let r = 0; r < ROWS - 1; r++) for (let s = 0; s < SEG; s++) { const a = (t * ROWS + r) * (SEG + 1) + s, b = a + SEG + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: p.cloth, roughness: .95, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false; p.root.add(m); return m;
}
const clamp01 = v => Math.min(1, Math.max(0, v));
export class Person {
  constructor(look) {
    this.root = new THREE.Group(); this.phase = Math.random() * 6; this.pose = 'idle'; this.speed = 0;
    this.wear(look);
  }
  // Put on a body; calling it again swaps the old one out.
  wear(look) {
    this.mesh?.removeFromParent(); this.mesh?.skeleton.dispose();
    const m = this.model = models[look.model]; this.look = look; this.b = {};
    const bones = NAMES.map(name => this.b[name] = new THREE.Bone());
    PARENT.forEach((p, i) => { bones[i].position.copy(m.joints[i]); if (p >= 0) { bones[i].position.sub(m.joints[p]); bones[p].add(bones[i]); } bones[i].home = bones[i].position.clone(); });
    this.v = Object.fromEntries(NAMES.slice(0, 11).map(n => [n, { rotation: this.v?.[n].rotation || new THREE.Euler() }])); this.v.hips.position = { y: m.joints[0].y }; this.hold = this.hold || [0, 0];
    this.tall = m.joints[0].y / .92;
    const mesh = this.mesh = new THREE.SkinnedMesh(m.lods[2], m.mats[look.skin || 0]);
    mesh.add(bones[0]);
    mesh.bind(new THREE.Skeleton(bones, m.inverses), new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.7);
    mesh.castShadow = true;
    if (look.pal || look.woman) this.shorts(look.short, look.woman);
    const w = look.wide || 1, h = look.size || 1; mesh.scale.set(w * h, h, w * h);
    this.root.add(mesh);
  }
  // Prank: trousers drop to the ankles and heart-print boxers stay on. Painted in the shader, so no second model.
  // Also the rented water-park costume: blue tee and shorts (full-length leggings for women).
  shorts(bare, woman) {
    const m = this.mesh.material = this.mesh.material.clone(), u = { value: 0 }, swim = this.swim = { value: this.swim?.value || 0 }, j = this.model.joints, hip = j[0].y;
    const [cloth, shin, skin] = tint(this.model, m.map, [j[7].x * 1.3, hip * .74, .09], [j[8].x, j[8].y * .55, .07], [.045, j[2].y + .05, .1]);
    if (!woman) this.pant = u; this.cloth = cloth; this.hem = bare ? j[8].y - .02 : .1; if (bare) skin.copy(shin); this.loose?.removeFromParent(); this.loose = null; // short trousers end at the knee
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uPant: u, uSwim: swim, uSkin: { value: skin } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPant; varying vec3 vAt; varying float vLow, vFore, vHead;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vLow = vFore = vHead = 0.; for (int i = 0; i < 4; i++) { float b = skinIndex[i]; if (b > 1.5 && b < 2.5 || b > 25.5 && b < 28.5 || b > 30.5) vHead += skinWeight[i]; if (b > 3.5 && b < 4.5 || b > 5.5 && b < 6.5 || b > 15.5 && b < 21.5 || b > 28.5 && b < 30.5) vFore += skinWeight[i]; if (b < .5 || b > 6.5 && b < 10.5 || b > 21.5 && b < 25.5) vLow += skinWeight[i]; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPant, uSwim; uniform vec3 uSkin; varying vec3 vAt; varying float vLow, vFore, vHead;').replace('#include <map_fragment>', `#include <map_fragment>
        if (uSwim > .5 && vHead < .35) {
          vec3 blue = mix(vec3(.01, .09, .42), vec3(1., .62, .02), step(abs(abs(vAt.x) - ${(j[7].x * 1.75).toFixed(3)}), .012));
          if (vLow > .5 && vAt.y < ${(hip + .06).toFixed(3)}) { if (vAt.y > ${woman ? '.1' : (hip * .56).toFixed(3)}) diffuseColor.rgb = blue; else if (vAt.y > .1) diffuseColor.rgb = uSkin; }
          else if (vFore < .5) diffuseColor.rgb = abs(vAt.y - ${(j[2].y - .2).toFixed(3)}) < .035 ? vec3(1., .62, .02) : vec3(.02, .3, .75);
          else if (${woman ? 'false' : 'length(vAt.xy - vec2(sign(vAt.x) * ' + Math.abs(j[4].x).toFixed(3) + ', ' + j[4].y.toFixed(3) + ')) < .24'}) diffuseColor.rgb = uSkin;
        }
        if (uPant > .01 && vLow > .5 && vAt.y > mix(${(hip + .1).toFixed(3)}, .27, uPant) && vAt.y < ${(hip + .1).toFixed(3)}) {
          vec2 h = fract(vec2(atan(vAt.x, vAt.z) * 2., vAt.y * 11.)) - .5; h.y += .1; float a = h.x * h.x * 5. + pow(h.y * 2.2 - sqrt(abs(h.x)) * .9, 2.);
          diffuseColor.rgb = vAt.y > ${(hip * .66).toFixed(3)} ? (a < .28 ? vec3(.75, .02, .05) : vec3(.95, .93, .88)) : uSkin;
        }`);
    };
  }
  drape() { // called after the bones have moved
    const u = this.pant?.value || 0; if (u < .02) { if (this.loose) this.loose.visible = false; return; }
    const m = (this.loose ??= looseCloth(this)), b = this.b, j = this.model.joints, a = m.geometry.attributes.position, wide = this.mesh.scale.x, hip = j[7].y, knee = j[8].y, top = j[0].y + .1, band = top + (.27 - top) * u, hem = Math.min(this.hem, band - .17), squash = clamp01(1 - (band - hem) / (top - this.hem)); m.visible = true;
    this.root.updateWorldMatrix(true, true); const leg = [[b.legL, b.shinL], [b.legR, b.shinR]].map(([t, s]) => { const q = [t.getWorldPosition(new THREE.Vector3()), s.getWorldPosition(new THREE.Vector3()), s.localToWorld(new THREE.Vector3(0, .07 - knee, 0))]; q.forEach(v => this.root.worldToLocal(v)); return q; });
    const along = ([h, k, f], y, out) => y > knee ? out.lerpVectors(h, k, (hip - y) / (hip - knee)) : out.lerpVectors(k, f, (knee - y) / (knee - .07));
    const row = (t, r, c, rx, rz, f) => { for (let s = 0; s <= SEG; s++) { const q = s / SEG * Math.PI * 2, w = 1 + f * (.5 * Math.sin(q * 3 + r * 1.9 + t) + .4 * Math.sin(q * 5 - r * 2.7)); a.setXYZ((t * ROWS + r) * (SEG + 1) + s, c.x + Math.cos(q) * rx * w, Math.max(.02, c.y + Math.sin(q * 2 + r * 1.3) * .022 * f * 4), c.z + Math.sin(q) * rz * w); } };
    for (let t = 0; t < 2; t++) for (let r = 0; r < ROWS; r++) { const y = band - .06 + (hem - band + .06) * r / (ROWS - 1), R = (y > knee ? .085 + .03 * clamp01((y - knee) / (hip - knee)) : .068) * wide + squash * (.028 + .022 * (r % 2)); row(t, r, along(leg[t], y, P[0]), R, R * 1.08, squash * .22); }
    for (let r = 0; r < ROWS; r++) { const y = band - .16 * r / (ROWS - 1); along(leg[0], y, P[0]); along(leg[1], y, P[1]); O.addVectors(P[0], P[1]).multiplyScalar(.5); const half = Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z) / 2; row(2, r, O, half + (.1 + .012 * (r % 2) * squash) * wide, (.125 + .02 * squash) * wide + Math.abs(P[0].z - P[1].z) * .4, .05 + squash * .13); }
    a.needsUpdate = true; m.geometry.computeVertexNormals();
  }
  detail(level) { this.mesh.geometry = this.model.lods[level]; } // 0 close, 1 a few steps away, 2 far
  get voice() { return this.look.voice || this.who; }
  get pos() { return this.root.position; }
  update(dt, time) { this.move(dt, time); this.drape(); }
  move(dt, time) {
    if (dt > 0) { const y = this.root.position.y; this.rise = (y - (this.lastY ?? y)) / dt; this.lastY = y; }
    const b = this.v, B = this.b, J = this.model.joints, H = J[0].y, ease = r => 1 - Math.exp(-dt * r), k = ease(this.pose === 'walk' ? Math.max(12, this.speed * 5) : 12), t = time + this.phase, hit = this.strikeT > 0 || this.reel > 0;
    const busy = this.smoking || this.drinkT > 0; // the right hand holds something
    const to = (bone, x, z = 0, own) => { if (busy && !own && (bone === b.armR || bone === b.foreR)) return; bone.rotation.x += (x - bone.rotation.x) * k; bone.rotation.z += (z - bone.rotation.z) * k; };
    const legs = (l, sl, r, sr, open = .05) => { to(b.legL, l, open); to(b.legR, r, -open); to(b.shinL, sl); to(b.shinR, sr); }, arms = (x, z, f, fz = 0) => { to(b.armL, x, z); to(b.armR, x, -z); to(b.foreL, f, fz); to(b.foreR, f, -fz); };
    let lean = 0, air = null, hop = 0, floor = 0, tilt = 0, roll = 0, turnH = 0, turnS = 0, side = 0, gripL = .25, gripR = .25, jaw = 0, smile = this.look.woman ? .3 : .15, brow = 0, shut = 0; const want = [null, null];
    const hand = (i, on, x, y, z, px, py, pz) => { if (!(i && busy)) want[i] = [on, i ? -x : x, y, z, i ? -px : px, py, pz]; }, hands = (...a) => { hand(0, ...a); hand(1, ...a); };
    const lift = y => { air = y * this.tall; };
    this.still = this.pose === 'idle' ? (this.still || 0) + dt : 0;
    if (this.pose === 'walk') {
      const run = Math.min(1, this.speed / 5), fast = Math.min(1, Math.max(0, this.speed - 5) / 5), w = 3.5 + Math.min(this.speed, 5) * 1.7 + fast * 4.5; this.phase += dt * w;
      const s = Math.sin(this.phase), c = Math.cos(this.phase), a = Math.min(/suit|kurta/.test(this.look.model) ? .42 : .9, Math.asin(Math.min(.78, this.speed * Math.PI / w / 1.72)) + fast * .12), kn = .62 + run * .75 + fast * .4, soft = .1 + run * .22; // the stride is as long as the ground covered, so feet do not slide
      to(b.legL, -s * a - run * .12, .015); to(b.legR, s * a - run * .12, -.015); to(b.shinL, soft + Math.max(0, c) * kn); to(b.shinR, soft + Math.max(0, -c) * kn);
      const sw = .3 + run * .55 + fast * .15; to(b.armL, s * sw + run * .1, .07); to(b.armR, -s * sw + run * .1, -.07); to(b.foreL, -.3 - run * 1.15 + Math.min(0, s) * .25, -.1 * run); to(b.foreR, -.3 - run * 1.15 - Math.max(0, s) * .25, .1 * run);
      to(b.spine, .03 + run * .12 + fast * .14); to(b.head, -.02 - run * .06 - fast * .1); turnH = -s * (.09 + run * .08); turnS = s * (.16 + run * .14); roll = c * .035 * (1 - run * .5); side = -c * .018 * (1 - run); floor = run > .5 ? H - .045 + s * s * (.03 + fast * .05) - fast * .02 : 0; gripL = gripR = .25 + run * .5; jaw = fast * (.05 + .04 * c);
    } else if (this.pose === 'sit' || this.pose === 'scream') {
      const up = this.pose === 'scream', w = up ? Math.sin(t * 13) * .15 : 0; lift(.92);
      if (this.sit === 'low') legs(-1.42, .2, -1.42, .2, .05); else if (this.sit === 'bike') legs(-1.0, 1.5, -1.0, 1.5, .24); else if (this.sit === 'astride') legs(-1.05, 1.15, -1.05, 1.15, .42); else legs(-1.5, 1.42, -1.5, 1.42, .09); if (up) { arms(-2.75 + w, .28, -.25); jaw = .34 + Math.sin(t * 23) * .06; brow = 1; gripL = gripR = 0; } else { arms(-.75, 0, -.7); if (this.wheel) { hands(0, .15, H + .33, .29, .7, -.8, -.2); gripL = gripR = .9; } else if (this.sit === 'bike') hands(0, .1, H + .1, .3, .8, -.2, -.6); else if (this.sit) { hands(0, this.sit === 'low' ? .2 : .03, H + (this.sit === 'low' ? .32 : .3), .4, .7, -.8, -.3); gripL = gripR = .9; } else hands(0, .125, H + .115, .27, .7, .1, -.8); }
      to(b.spine, up ? -.05 : .04 + Math.sin(t * 1.5) * .012); to(b.head, up ? -.28 : 0); turnS = up ? 0 : Math.sin(t * .5) * .08; if (!up) b.head.rotation.y += (Math.sin(t * .43) * .4 - b.head.rotation.y) * k;
    } else if (this.pose === 'dance') { // four steps, a few seconds each: hands up, the snake, hip shake, shoulder shake
      const q = t * 8, s = Math.sin(q), c = Math.cos(q), n = (t / 3.9 | 0) % 4, flat = Math.abs(c); smile = 1; gripL = gripR = .1; turnH = s * .12;
      if (n === 0) { arms(-2.55 + c * .3, .3 + s * .22, -.75 + s * .35); legs(-.3 - s * .3, .6 + s * .3, -.3 + s * .3, .6 - s * .3, .12); to(b.spine, .06, s * .16); to(b.head, 0, -s * .2); hop = flat * .05; }
      else if (n === 1) { const w = Math.sin(q / 2); hands('head', .035, .33 + .03 * s, .12, 1, .2, -.1); legs(-.45, .85 + w * .15, -.45, .85 - w * .15, .16); to(b.spine, .1 + c * .1, w * .28); to(b.head, .1 * s, -w * .32); side = w * .07; turnS = w * .3; }
      else if (n === 2) { hand(0, 0, .2, H + .1, .02, 1, .1, -.6); to(b.armR, -2.5 + c * .2, -.35); to(b.foreR, -.6 + s * .5); legs(-.25 - Math.max(0, s) * .25, .45 + Math.max(0, s) * .4, -.25 + Math.min(0, s) * .25, .45 - Math.min(0, s) * .4, .1); side = s * .085; roll = s * .16; to(b.spine, .02, -s * .12); to(b.head, 0, s * .14); turnS = c * .14; }
      else { arms(-1.25, 1.05 + s * .1, -.5 + c * .25); turnS = Math.sin(q * 2) * .22; legs(-.35 - c * .12, .7, -.35 + c * .12, .7, .2); to(b.spine, .16 + c * .08); to(b.head, -.1 - c * .1); hop = flat * .035; }
    } else if (this.pose === 'vomit') { // hands on the knees
      const s = Math.sin(t * 9); tilt = .55; to(b.spine, .75 + s * .1); to(b.head, .1 + s * .1); legs(-1.15, .85, -1.15, .85, .13); arms(-.9, 0, -.7); hands('shin', .02, .06, .085, .8, .2, -.6); jaw = .3 + s * .05; shut = .7;
    } else if (this.pose === 'wade') { // waist deep: slow heavy steps, arms out on the water
      this.phase += dt * (1.5 + this.speed * 1.5); const s = Math.sin(this.phase), m = Math.min(1, this.speed); lift(.92);
      legs(-s * .4 * m, .15 + Math.max(0, Math.cos(this.phase)) * .5 * m, s * .4 * m, .15 + Math.max(0, -Math.cos(this.phase)) * .5 * m, .02); to(b.armL, -.75 + s * .25, .75 + Math.sin(t * 2) * .12); to(b.armR, -.75 - s * .25, -.75 - Math.sin(t * 2) * .12); to(b.foreL, -.35); to(b.foreR, -.35); to(b.spine, .1 + m * .12, s * .06 * m); to(b.head, -.05); gripL = gripR = 0; turnS = s * .2 * m;
    } else if (this.pose === 'swim') { // front crawl: one arm pulls while the other comes over
      const s = Math.sin(t * 11), q = t * 3.6, L = ((q % 6.283) + 6.283) % 6.283, R = (L + Math.PI) % 6.283; lean = 1.35; lift(.92); legs(s * .28, .25 - s * .15, -s * .28, .25 + s * .15);
      b.armL.rotation.x = -Math.PI + L; b.armR.rotation.x = -Math.PI + R; b.armL.rotation.z += (.22 - b.armL.rotation.z) * k; b.armR.rotation.z += (-.22 - b.armR.rotation.z) * k; to(b.foreL, L > Math.PI ? -1 : -.25); to(b.foreR, R > Math.PI ? -1 : -.25); turnS = Math.sin(q) * .35; to(b.spine, -.08); to(b.head, -.45); gripL = gripR = .05;
    } else if (this.pose === 'fly' || this.pose === 'lift') {
      const s = Math.sin(t * 14), up = this.pose === 'lift'; if (up) { legs(-.06, .12, -.06, .12, .09); arms(-2.7, .12, -.25); gripL = gripR = 0; } else { lean = -1.4; lift(.92); legs(s * .7, .5, -s * .7, .5); to(b.armL, -1.5 + s, .9); to(b.armR, -1.5 - s, -.9); to(b.foreL, -.2); to(b.foreR, -.2); jaw = .3; brow = 1; } to(b.spine, up ? -.08 : 0); to(b.head, up ? -.25 : 0);
    } else if (this.pose === 'pull') { // squatting, dragging a waistband to the floor
      const a = this.act || 0; tilt = .5; to(b.spine, .45 + a * .3); to(b.head, -.85 - a * .15); to(b.legL, -1.95 - a * .2, .16); to(b.legR, -1.35 - a * .2, -.12); to(b.shinL, 1.75 + a * .25); to(b.shinR, 1.95 + a * .25); arms(-1.5 + a * .45, .02, -.3); gripL = gripR = 1; smile = 1;
    } else if (this.pose === 'shock') { // hands fly to the cheeks
      const s = Math.sin(t * 26) * .06; arms(-2.3 + s, .5, -.9); hands('head', .1, .03, .06, .9, -.7, .5); legs(-.12, .2, -.12, .2, .14); to(b.spine, -.1); to(b.head, .3 + s); jaw = .36; brow = 1.4; smile = 0; gripL = gripR = 0;
    } else if (this.pose === 'cover') { // knees together, hands in front, hopping when moving
      legs(-.62, .95, -.62, .95, -.09); arms(-.5, -.3, -.55, -.35); hands(0, .035, H - .045, .2, 1, .3, -.5); tilt = .12; to(b.spine, .32); to(b.head, -.12, Math.sin(t * 4) * .14); hop = this.hop ? Math.abs(Math.sin(t * 8)) * .12 : 0; jaw = .1; brow = 1.2; smile = 0;
    } else if (this.pose === 'laugh') { // one hand on the belly, the other pointing, doubling over now and then
      const s = Math.sin(t * 15), r = Math.sin(t * 1.7) * .5 + .5; tilt = r * .22; to(b.spine, .02 + r * .4 + s * .045); to(b.head, -.3 + r * .25 + s * .06); hand(0, 'chest', .03, -.02, .15, .9, -.3, .1); to(b.armL, -.55, -.25); to(b.foreL, -1.5, -.3); to(b.armR, -1.3 - s * .05, -.05); to(b.foreR, -.12); legs(-.15 - tilt - r * .15, .3 + r * .25, -.1 - tilt, .25 + r * .15, .09); jaw = .2 + s * .09; smile = 1.5; shut = r * .75; gripR = .1; hop = s * .006;
    } else if (this.pose === 'guard') { // fists up, bouncing on the toes
      const s = Math.sin(t * 6); hand(0, 'head', .1, -.02 + s * .012, .27, .55, -1, .1); hand(1, 'head', .11, -.1 - s * .012, .2, .6, -1, 0); arms(-1, .1, -1.8); legs(-.42, .5, .12, .42, .1); to(b.spine, .14); to(b.head, .1); turnS = .25; turnH = .2; hop = Math.abs(s) * .018; gripL = gripR = 1; brow = -1; smile = 0;
    } else if (this.pose === 'jump') { // one knee drives up, both tuck at the top, legs reach for the ground on the way down
      const v = this.rise, up = clamp01(v / 4), dn = clamp01(-v / 4), mid = 1 - up - dn; lift(.95);
      to(b.legL, -1.45 * up - 1.2 * mid - .5 * dn, .06); to(b.legR, .45 * up - .8 * mid - .15 * dn, -.06); to(b.shinL, 1.3 * up + 1.45 * mid + .35 * dn); to(b.shinR, .9 * up + 1.4 * mid + .3 * dn);
      to(b.armL, .7 * up - .5 * mid - .9 * dn, .25 + .7 * dn); to(b.armR, -2.1 * up - .7 * mid - .9 * dn, -.25 - .7 * dn); to(b.foreL, -1); to(b.foreR, -.7); to(b.spine, .12 + mid * .15); to(b.head, -.1); gripL = gripR = .6; jaw = .1;
    } else if (this.pose === 'duck') { // bent low, still able to creep forward
      const s = Math.sin(t * 7) * Math.min(1, this.speed || 0); tilt = .5; to(b.spine, .55); to(b.head, -.75); legs(-2 + s * .3, 1.9 - s * .2, -2 - s * .3, 1.9 + s * .2, .14); arms(-.9, .1, -.9); turnS = s * .15;
    } else if (this.pose === 'murga') { // the school punishment: squat, head down between the knees, arms looped behind them, holding both ears; the seat bobs like a hen's tail
      const s = Math.sin(t * 4.2), d = .5 + s * .5; tilt = 1.5; to(b.spine, 1.62 - d * .06); to(b.head, .1); legs(-2.55 - d * .22, 1.3 + d * .36, -2.55 - d * .22, 1.3 + d * .36, .36); arms(.6, .3, -1.6); hands('head', .15, .06, -.02, .9, 0, -2); hop = 0; side = Math.sin(t * 2.1) * .02; roll = Math.sin(t * 2.1) * .07; gripL = gripR = 1; smile = 0; brow = 1; shut = .35;
    } else if (this.pose === 'fall') {
      lean = -1.5; lift(.92); legs(-.55, .95, -.1, .25, .2); to(b.armL, -.3, 1.2); to(b.armR, -2.2, -.7); to(b.foreL, -.5); to(b.foreR, -.6); to(b.spine, -.05); to(b.head, -.1, .3); shut = 1; jaw = .12; smile = 0;
    } else { // standing: weight on one leg, breathing, looking about; after a while folded arms, hands on hips, phone or a scratch of the head
      const s = Math.sin(t * 1.6), w = clamp(Math.sin(t * .31) * 3, -1, 1), n = this.still > 1.5 && !(this.talk > 0) && !busy && !this.calm ? ((time * .11 + this.root.id * 1.7) | 0) % 6 : 0; roll = w * .045; side = w * .035;
      legs(-.03 - Math.max(0, -w) * .2, .04 + Math.max(0, -w) * .36, -.03 - Math.max(0, w) * .2, .04 + Math.max(0, w) * .36, .06);
      if (this.talk > 0) { to(b.armL, -.75 + Math.sin(t * 5) * .28, .12 + Math.sin(t * 3.1) * .12); to(b.foreL, -1.05 + Math.sin(t * 6.3) * .3); to(b.armR, -.45 + Math.sin(t * 4.1 + 1) * .3, -.12); to(b.foreR, -.95 + Math.sin(t * 5.2) * .3); gripL = gripR = .1; } else arms(.02 + s * .015, .075, -.2);
      if (n === 1) hands(0, .19, H + .1, .01, 1, .1, -.7); else if (n === 2) { hand(0, 'ribs', -.1, -.13, .17, .8, -1, .1); hand(1, 'ribs', -.1, -.18, .21, .8, -1, .1); } else if (n === 3) { hand(1, 'ribs', .07, -.1, .3, .7, -1, -.1); gripR = .7; } else if (n === 5 && this.look.model !== 'guard') { hand(1, 'head', .06, .16 + Math.sin(t * 9) * .012, -.07, 1, .3, .3); gripR = .5; }
      this.phoneOut = n === 3; to(b.spine, s * .014, -w * .04); to(b.head, n === 3 ? .42 : s * .02 + (this.talk > 0 ? Math.sin(t * 4) * .06 : 0), -w * .03); b.head.rotation.y += ((n === 3 ? -.12 : Math.sin(t * .37) * .45 * (this.talk > 0 ? .2 : 1)) - b.head.rotation.y) * ease(4);
    }
    if (this.pose !== 'idle') { this.phoneOut = false; if (this.pose !== 'sit') b.head.rotation.y *= 1 - k; }
    if (this.smoking) { const d = clamp01(Math.sin(t * 2.6) * 2); to(b.armR, -.35, -.1, 1); to(b.foreR, -1.2, 0, 1); want[1] = d > .4 ? ['head', -.075, -.05, .17, -.8, -1, .1] : ['ribs', -.2, -.2, .24, -.7, -1, -.2]; gripR = .55; }
    if (this.drinkT > 0) { to(b.armR, -1.02, .12, 1); to(b.foreR, -2.2, .3, 1); want[1] = ['head', -.085, .015, .2, -.9, -.7, .2]; to(b.head, -.34); gripR = .85; }
    this.talk = Math.max(0, (this.talk || 0) - dt); if (this.talk > 0) jaw = Math.max(jaw, .05 + Math.abs(Math.sin(t * 9) * Math.sin(t * 3.7)) * .2);
    b.hips.rotation.x += (tilt - b.hips.rotation.x) * k; b.hips.rotation.z += (roll - b.hips.rotation.z) * k; b.hips.rotation.y += (turnH - b.hips.rotation.y) * k; if (!hit) b.spine.rotation.y += (turnS - turnH - b.spine.rotation.y) * k; this.side = (this.side || 0) + (side - (this.side || 0)) * k;
    if ((this.bandT -= dt) > 0) { b.armL.rotation.set(-1.25, 0, -.12); b.foreL.rotation.set(-.35, 0, 0); want[0] = null; this.hold[0] = 0; } // hand out for the wristband
    if ((this.aimT -= dt) > 0) { b.armR.rotation.set(-1.3, 0, -.1); b.foreR.rotation.set(-.2, 0, 0); want[1] = null; this.hold[1] = 0; gripR = 1; } // spraying colour
    let drop = 0;
    if (this.strikeT > 0) { // slap, punch or kick: wind up, then snap through
      const q = 1 - (this.strikeT -= dt) / .42, w = q < .35 ? q / .35 : 0, h = q < .35 ? 0 : 1 - Math.max(0, q - .6) / .4, set = (o, x, y, z) => { o.rotation.set(x, y, z); };
      const e = Math.min(1, w + h) * (this.strike === 'kick' ? 0 : 1); if (e) { const mixTo = (o, v) => { o.rotation.x += (v - o.rotation.x) * e; }; mixTo(b.legL, -.62 * Math.max(h, w * .4)); mixTo(b.shinL, .5 * h); mixTo(b.legR, .42 * h + .1 * w); mixTo(b.shinR, .28); mixTo(b.armL, -.75); mixTo(b.foreL, -1.7); drop = 0; } // step into it, other hand up
      if (this.strike === 'kick') { set(b.legR, .7 * w - 1.55 * h, 0, 0); set(b.shinR, 1.3 * w + .1 * h, 0, 0); b.spine.rotation.x = -.35 * h; b.legL.rotation.x = .12 * h; b.shinL.rotation.x = .22 * h; set(b.armL, -.6 * h, 0, .8 * h); set(b.armR, .5 * h, 0, -.6 * h); }
      else if (this.strike === 'slap') { set(b.armR, -1.35, 0, -1.3 * w + .75 * h); set(b.foreR, -.35 * w - .1, 0, 0); b.spine.rotation.y = -.5 * w + .6 * h; }
      else { set(b.armR, .6 * w - 1.6 * h, 0, 0); set(b.foreR, -2 * w - .05 * h, 0, 0); b.spine.rotation.y = -.35 * w + .45 * h; b.spine.rotation.x = .2 * h; }
      gripR = this.strike === 'slap' ? 0 : 1; gripL = 1; brow = -1.2; jaw = h * .15; smile = 0;
      if (this.strikeT <= 0) b.spine.rotation.y = 0;
    }
    if (this.reel > 0) { this.reel -= dt; const h = Math.min(1, this.reel * 4); b.head.rotation.z = .55 * h * (this.reelSide || 1); b.spine.rotation.x = -.3 * h; b.armL.rotation.x = -1.7 * h; b.foreL.rotation.x = -2 * h; jaw = .3 * h; shut = h; if (this.reel <= 0) b.head.rotation.z = 0; }
    if (this.spitT > 0) { to(b.head, .35); to(b.spine, .22); }
    // ---- from these eleven joints to the real skeleton
    const X = b.spine.rotation, hd = b.head.rotation, copy = (n, r) => B[n].rotation.set(r.x, r.y, r.z);
    B.hips.rotation.set(b.hips.rotation.x, b.hips.rotation.y, b.hips.rotation.z); for (const [n, q] of [['spine', .3], ['chest', .35], ['ribs', .35]]) B[n].rotation.set(X.x * q, X.y * q, (X.z - b.hips.rotation.z) * q);
    B.neck.rotation.set(hd.x * .4, hd.y * .4, hd.z * .4); B.head.rotation.set(hd.x * .7, hd.y * .6, hd.z * .6); for (const n of ['armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR']) copy(n, b[n].rotation);
    for (const [n, a, q] of [['clavL', b.armL, 1], ['clavR', b.armR, -1]]) { const up = clamp01((-a.rotation.x - 1.1) / 1.6); B[n].rotation.set(0, 0, q * (up * .38 + Math.sin(t * 1.6) * .008)); }
    // feet: flat on the ground under the leg that carries, toes down on the one in the air; the hips stand as high as that leg is long
    const hx = b.hips.rotation.x, A = J[NAMES.indexOf('footL')].y, l1 = J[7].y - J[8].y, l2 = J[8].y - A, foot = ['L', 'R'].map((q, i) => { const leg = b['leg' + q].rotation, a = hx + leg.x, c = a + b['shin' + q].rotation.x, f = Math.max(-.75, Math.min(.6, -c)), p = c + f; return { c, f, p, long: (l1 * Math.cos(a) + l2 * Math.cos(c)) * Math.cos(leg.z) + A * Math.cos(p) + Math.max(0, Math.sin(p)) * .13 - (i ? -1 : 1) * J[7].x * Math.sin(b.hips.rotation.z) }; }), reachDown = Math.max(foot[0].long, foot[1].long);
    ['L', 'R'].forEach((q, i) => { const o = foot[i], loose = air !== null ? this.pose === 'sit' || this.pose === 'scream' || this.pose === 'wade' ? 0 : 1 : clamp01((reachDown - o.long - .02 + Math.max(0, floor - reachDown)) / .16), want = o.f * (1 - loose) + (lean ? .7 : .3) * loose, z = this['ft' + q] = (this['ft' + q] || 0) + (want - (this['ft' + q] || 0)) * ease(22); B['foot' + q].rotation.set(z, 0, -b['leg' + q].rotation.z - b.hips.rotation.z); B['toe' + q].rotation.x = -Math.max(0, Math.min(.7, o.p)) * (1 - loose); });
    const y = air ?? Math.max(reachDown, floor) + hop; this.hy = this.hy === undefined || air === null && this.grounded ? y : this.hy + (y - this.hy) * ease(14); this.grounded = air === null && Math.abs(this.hy - y) < .02; b.hips.position.y = this.hy; B.hips.position.set(this.side, this.hy, 0);
    // hands that must be somewhere exact
    for (let i = 0; i < 2; i++) { if (hit) { this.hold[i] = 0; continue; } if (want[i]) (this.aim ??= [])[i] = want[i]; this.hold[i] += ((want[i] ? 1 : 0) - this.hold[i]) * ease(9); if (this.hold[i] > .01 && this.aim?.[i]) this.reach(i ? 'R' : 'L', this.aim[i], this.hold[i]); }
    // fingers and face
    const e = ease(14), F = this.face ??= { l: 0, r: 0, jaw: 0, smile: 0, brow: 0, shut: 0, wink: Math.random() * 4 }; F.l += (gripL - F.l) * e; F.r += (gripR - F.r) * e; F.jaw += (jaw - F.jaw) * ease(28); F.smile += (smile - F.smile) * ease(8); F.brow += (brow - F.brow) * ease(10); F.shut += (shut - F.shut) * ease(12); if ((F.wink -= dt) < -.13) F.wink = 1.5 + Math.random() * 4;
    B.fingL.rotation.z = -F.l * 1.25; B.tipL.rotation.z = -F.l * 1.45; B.fingR.rotation.z = F.r * 1.25; B.tipR.rotation.z = F.r * 1.45; B.thumbL.rotation.set(F.l * .9, -F.l * .5, .2 + F.l * .2); B.thumbR.rotation.set(F.r * .9, F.r * .5, -.2 - F.r * .2);
    const wink = Math.max(F.shut, F.wink < 0 ? 1 : 0); B.jaw.rotation.x = F.jaw; for (const q of ['L', 'R']) { const s = q === 'L' ? 1 : -1; B['lid' + q].position.y = B['lid' + q].home.y - wink * LID; B['lip' + q].position.set(B['lip' + q].home.x + s * F.smile * .004, B['lip' + q].home.y + F.smile * .006, B['lip' + q].home.z - F.smile * .002); } B.brow.position.y = B.brow.home.y + F.brow * .005;
    if (this.phoneOut !== !!this.phone?.visible) { if (!this.phone && this.phoneOut) { this.phone = new THREE.Mesh(...PHONE); this.phone.position.set(.035, -.1, .02); this.phone.rotation.set(0, 1.57, 0); } if (this.phone) { this.phone.visible = !!this.phoneOut; B.handR.add(this.phone); } }
    this.mesh.rotation.x += (lean - this.mesh.rotation.x) * ease(7);
    this.mesh.position.y = this.mesh.rotation.x < -.1 ? .1 * -this.mesh.rotation.x : 0;
  }
  // Two-bone reach: puts the wrist at a spot measured from a bone (or from the ground), elbow towards (px, py, pz).
  reach(q, [on, x, y, z, px, py, pz], w) {
    const B = this.b, J = this.model.joints, walk = (names, p, r) => { p.set(0, 0, 0); r.identity(); for (const n of names) { p.add(T1.copy(B[n].position).applyQuaternion(r)); r.multiply(B[n].quaternion); } };
    if (on === 'shin') on += q; if (on) { walk(PATHS[on], S, Q); T.set(x, y, z).applyQuaternion(Q).add(S); } else T.set(x, y + this.hy - J[0].y, z);
    walk(PATHS['clav' + q], S, Q); S.add(T1.copy(B['arm' + q].position).applyQuaternion(Q)); const up = B['fore' + q].home, lo = B['hand' + q].home, l1 = up.length(), l2 = lo.length(), D = T1.subVectors(T, S), d = Math.min(D.length(), (l1 + l2) * .995); D.normalize();
    const pole = T2.set(px, py, pz).addScaledVector(D, -(px * D.x + py * D.y + pz * D.z)).normalize(), c = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), d1 = E1.copy(D).multiplyScalar(c).addScaledVector(pole, Math.sqrt(1 - c * c)), d2 = E2.copy(D).multiplyScalar(d).addScaledVector(d1, -l1).normalize(), n = N.crossVectors(d2, d1).normalize();
    const frame = (dir, ax, out) => { M3.crossVectors(ax, dir).normalize(); return out.setFromRotationMatrix(MX.makeBasis(M4.crossVectors(dir, M3).normalize(), dir, M3)); }; // x = bending axis, y = along the bone
    const rest = (v, out) => frame(M1.copy(v).normalize(), XAX, out), a = frame(d1, n, QA).multiply(rest(up, QR).invert()), f = frame(d2, n, QB).multiply(rest(lo, QR).invert());
    B['fore' + q].quaternion.slerp(QR.copy(a).invert().multiply(f), w); B['arm' + q].quaternion.slerp(Q.invert().multiply(a), w);
  }
}
const [S, T, T1, T2, E1, E2, N, M1, M3, M4] = Array.from({ length: 10 }, () => new THREE.Vector3()), [Q, QA, QB, QR] = Array.from({ length: 4 }, () => new THREE.Quaternion()), MX = new THREE.Matrix4(), XAX = new THREE.Vector3(1, 0, 0), LID = .011, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PATHS = Object.fromEntries(['head', 'ribs', 'chest', 'clavL', 'clavR', 'shinL', 'shinR'].map(n => { const p = []; for (let q = n; q; q = TREE[q]) p.unshift(q); return [n, p]; }));
const PHONE = [new THREE.BoxGeometry(.074, .152, .009), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#9fc4ff', emissiveIntensity: .25, roughness: .2 })];

export const LOOKS = {
  player: { model: 'player' }, golu: { pal: 1, short: 1, model: 'golu', wide: 1.16, size: .97 }, pintu: { pal: 1, model: 'pintu', size: 1.02 }, lala: { pal: 1, model: 'lala' }, bablu: { pal: 1, model: 'bablu', size: 1.03 },
  guard: { model: 'guard', size: 1.04 }, clerk: { model: 'clerk' }, nimbu: { model: 'kurta', skin: 1 },
};
// Who you can play as.
const man = (label, model, skin = 0) => ({ label, model, skin, pal: 1 }), woman = (label, model, skin = 0) => ({ label, model, skin, woman: true });
export const HEROES = [man('Red shirt', 'player'), man('Young man 1', 'ladka1', 1), man('Young man 2', 'ladka1'), man('Hoodie 1', 'ladka2'), man('Hoodie 2', 'ladka2', 1), man('Office shirt', 'clerk'), man('Uncle 1', 'uncle'), man('Uncle 2', 'uncle', 1),
  woman('Young woman 1', 'didi1'), woman('Young woman 2', 'didi1', 1), woman('Young woman 3', 'didi2')];
const c = (kind, model, skins, extra) => Array.from({ length: skins }, (_, skin) => ({ kind, model, skin, ...extra }));
export const CROWD = [...c('ladka', 'ladka1', 2), ...c('aunty', 'suit', 3), ...c('uncle', 'uncle', 2, { wide: 1.08 }), ...c('ladka', 'ladka2', 2), ...c('uncle', 'kurta', 3), ...c('aunty', 'didi1', 2, { voice: 'ladki' }), ...c('aunty', 'didi2', 1, { voice: 'ladki' }), ...c('ladka', 'clerk', 1)];
