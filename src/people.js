import * as THREE from 'three';
import { shrink } from './state.js';

// People are Rocketbox avatars prepared by tools/people.py: one skinned mesh each, 11 bones, two levels of detail.
// Face +z, feet at y = 0.
const NAMES = ['hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR'];
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
const models = {};

export async function loadPeople(progress) {
  const get = async (f, kind) => { const r = await fetch('./assets/people/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r[kind](); };
  const list = Object.entries(await get('people.json', 'json')), tex = new THREE.TextureLoader(); let n = 0;
  await Promise.all(list.map(async ([name, d]) => {
    const [bin, ...maps] = await Promise.all([get(name + '.bin', 'arrayBuffer'), ...Array.from({ length: d.skins }, (_, i) => tex.loadAsync(`./assets/people/${name}${i || ''}.webp`))]);
    const lods = d.lods.map(({ at, v, i }) => {
      const g = new THREE.BufferGeometry(), take = (T, count, bytes) => { const a = new T(bin, at, count); at += bytes; return a; };
      g.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, v * 3, v * 12), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(take(Float32Array, v * 2, v * 8), 2));
      g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, v * 4, v * 4), 4, true));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, v * 4, v * 4), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, v * 4, v * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(take(Uint16Array, i, i * 2), 1));
      return g;
    });
    const mats = maps.map(map => { shrink(map); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#fff', emissiveIntensity: .22, roughness: .78, alphaTest: .45, side: THREE.DoubleSide }); });
    models[name] = { lods, mats, joints: d.joints.map(j => new THREE.Vector3(...j)), inverses: d.joints.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z)) };
    progress?.(++n / list.length);
  }));
}

// The colour a body is painted at the spot nearest to (x, y, z) in its rest pose.
const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d', { willReadFrequently: true });
function tint(model, map, ...spots) {
  const { position: p, uv } = model.lods[1].attributes; cx.clearRect(0, 0, 128, 128); cx.drawImage(map.image, 0, 0, 128, 128);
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
    PARENT.forEach((p, i) => { bones[i].position.copy(m.joints[i]); if (p >= 0) { bones[i].position.sub(m.joints[p]); bones[p].add(bones[i]); } });
    this.tall = m.joints[0].y / .92;
    const mesh = this.mesh = new THREE.SkinnedMesh(m.lods[1], m.mats[look.skin || 0]);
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
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPant; varying vec3 vAt; varying float vLow, vFore, vHead;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vLow = vFore = vHead = 0.; for (int i = 0; i < 4; i++) { float b = skinIndex[i]; if (b > 1.5 && b < 2.5) vHead += skinWeight[i]; if (b > 3.5 && b < 4.5 || b > 5.5 && b < 6.5) vFore += skinWeight[i]; if (b < .5 || b > 6.5) vLow += skinWeight[i]; }');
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
  detail(near) { this.mesh.geometry = this.model.lods[near ? 0 : 1]; }
  get voice() { return this.look.voice || this.who; }
  get pos() { return this.root.position; }
  update(dt, time) { this.move(dt, time); this.drape(); }
  move(dt, time) {
    if (dt > 0) { const y = this.root.position.y; this.rise = (y - (this.lastY ?? y)) / dt; this.lastY = y; }
    const b = this.b, k = 1 - Math.exp(-dt * (this.pose === 'walk' ? Math.max(12, this.speed * 5) : 12)), t = time + this.phase;
    const busy = this.smoking || this.drinkT > 0; // the right hand holds something
    const to = (bone, x, z = 0, own) => { if (busy && !own && (bone === b.armR || bone === b.foreR)) return; bone.rotation.x += (x - bone.rotation.x) * k; bone.rotation.z += (z - bone.rotation.z) * k; };
    const lift = y => { b.hips.position.y += (y * this.tall - b.hips.position.y) * k; };
    let lean = 0;
    if (this.pose === 'walk') {
      const run = Math.min(1, this.speed / 5);
      const fast = Math.min(1, Math.max(0, this.speed - 5) / 5); this.phase += dt * (3.5 + Math.min(this.speed, 5) * 1.7 + fast * 4.5);
      const s = Math.sin(this.phase), c = Math.cos(this.phase), a = /suit|kurta/.test(this.look.model) ? .3 : .4 + run * .35 + fast * .25, kn = .7 + run * .7 + fast * .4;
      to(b.legL, -s * a); to(b.legR, s * a);
      to(b.shinL, kn * .2 + Math.max(0, c) * kn); to(b.shinR, kn * .2 + Math.max(0, -c) * kn);
      to(b.armL, s * a, .08); to(b.armR, -s * a, -.08);
      to(b.foreL, -.25 - run); to(b.foreR, -.25 - run);
      to(b.spine, .04 + run * .13 + fast * .15); to(b.head, -fast * .12); lift(.9 + Math.abs(c) * (.025 + run * .03));
    } else if (this.pose === 'sit' || this.pose === 'scream') {
      const up = this.pose === 'scream';
      to(b.legL, -1.5, .06); to(b.legR, -1.5, -.06); to(b.shinL, 1.45); to(b.shinR, 1.45);
      const w = up ? Math.sin(t * 13) * .15 : 0;
      to(b.armL, up ? -2.8 + w : -.75, up ? .25 : 0); to(b.armR, up ? -2.8 - w : -.75, up ? -.25 : 0);
      to(b.foreL, up ? -.2 : -.7); to(b.foreR, up ? -.2 : -.7); to(b.spine, 0); to(b.head, up ? -.3 : Math.sin(t * .7) * .1); lift(.92);
    } else if (this.pose === 'dance') {
      const s = Math.sin(t * 8), c = Math.cos(t * 8);
      to(b.armL, -2.5 + c * .4, .3 + s * .3); to(b.armR, -2.5 - c * .4, -.3 + s * .3); to(b.foreL, -.8 + s * .5); to(b.foreR, -.8 - s * .5);
      to(b.legL, -.3 - s * .3, .1); to(b.legR, -.3 + s * .3, -.1); to(b.shinL, .6 + s * .3); to(b.shinR, .6 - s * .3);
      to(b.spine, .1, s * .22); to(b.head, 0, -s * .2); lift(.86 + Math.abs(c) * .05);
    } else if (this.pose === 'vomit') {
      to(b.spine, 1.05 + Math.sin(t * 9) * .08); to(b.head, .35); to(b.armL, -.9); to(b.armR, -.9); to(b.foreL, -.7); to(b.foreR, -.7);
      to(b.legL, -.35, .08); to(b.legR, -.35, -.08); to(b.shinL, .6); to(b.shinR, .6); lift(.86);
    } else if (this.pose === 'wade') { // waist deep: slow heavy steps, arms out on the water
      this.phase += dt * (1.5 + this.speed * 1.5); const s = Math.sin(this.phase), m = Math.min(1, this.speed);
      to(b.legL, -s * .4 * m); to(b.legR, s * .4 * m); to(b.shinL, .15 + Math.max(0, Math.cos(this.phase)) * .5 * m); to(b.shinR, .15 + Math.max(0, -Math.cos(this.phase)) * .5 * m); to(b.armL, -.75 + s * .25, .75 + Math.sin(t * 2) * .12); to(b.armR, -.75 - s * .25, -.75 - Math.sin(t * 2) * .12); to(b.foreL, -.35); to(b.foreR, -.35); to(b.spine, .1 + m * .12, s * .06 * m); to(b.head, -.05); lift(.92);
    } else if (this.pose === 'swim') {
      const s = Math.sin(t * 5); lean = 1.35;
      to(b.legL, s * .35); to(b.legR, -s * .35); to(b.shinL, .3); to(b.shinR, .3); to(b.armL, -2.7 + s * .5, .2 - s * .4); to(b.armR, -2.7 + s * .5, -.2 + s * .4); to(b.foreL, -.2); to(b.foreR, -.2); to(b.spine, 0); to(b.head, -.5); lift(.92);
    } else if (this.pose === 'fly' || this.pose === 'lift') {
      const s = Math.sin(t * 14), up = this.pose === 'lift'; if (!up) lean = -1.4;
      for (const [x, k] of [[b.legL, 1], [b.legR, -1]]) to(x, up ? 0 : s * .7 * k); to(b.shinL, up ? 0 : .5); to(b.shinR, up ? 0 : .5); to(b.armL, up ? -2.7 : -1.5 + s, up ? .15 : .9); to(b.armR, up ? -2.7 : -1.5 - s, up ? -.15 : -.9); to(b.foreL, -.2); to(b.foreR, -.2); to(b.spine, 0); to(b.head, 0); lift(.92);
    } else if (this.pose === 'pull') { // bent down, dragging a waistband to the floor
      const a = this.act || 0; to(b.spine, .75 + a * .45); to(b.head, -.35); to(b.legL, -1.1, .12); to(b.legR, -.75, -.12); to(b.shinL, 1.5); to(b.shinR, 1.45); to(b.armL, -1.35 + a * .5, .05); to(b.armR, -1.35 + a * .5, -.05); to(b.foreL, -.35); to(b.foreR, -.35); lift(.66 - a * .14);
    } else if (this.pose === 'shock') {
      const s = Math.sin(t * 26) * .08; to(b.armL, -2.3 + s, .75); to(b.armR, -2.3 - s, -.75); to(b.foreL, -.5); to(b.foreR, -.5); to(b.legL, -.12, .14); to(b.legR, -.12, -.14); to(b.shinL, .2); to(b.shinR, .2); to(b.spine, -.12); to(b.head, .5); lift(.9);
    } else if (this.pose === 'cover') { // knees together, hands in front, hopping when moving
      const h = this.hop ? Math.abs(Math.sin(t * 8)) : 0; to(b.legL, -.42, -.07); to(b.legR, -.42, .07); to(b.shinL, .75); to(b.shinR, .75); to(b.armL, -.5, -.3); to(b.armR, -.5, .3); to(b.foreL, -.55, -.35); to(b.foreR, -.55, .35); to(b.spine, .38); to(b.head, -.1, Math.sin(t * 4) * .12); lift(.84 + h * .12);
    } else if (this.pose === 'laugh') {
      const s = Math.sin(t * 15), r = Math.sin(t * 1.7) * .5 + .5; to(b.spine, .1 + r * .45 + s * .05); to(b.head, -.35 + r * .3 + s * .06); to(b.armL, -.55, -.25); to(b.foreL, -1.5, -.3); to(b.armR, -1.35 - s * .05, -.05); to(b.foreR, -.12); to(b.legL, -.15, .08); to(b.legR, -.15, -.08); to(b.shinL, .3); to(b.shinR, .3); lift(.89 + s * .008);
    } else if (this.pose === 'guard') { // fists up
      const s = Math.sin(t * 6) * .05; to(b.armL, -1.05 + s, .1); to(b.armR, -.95 - s, -.1); to(b.foreL, -1.75); to(b.foreR, -1.85); to(b.legL, -.3, .1); to(b.legR, .2, -.1); to(b.shinL, .35); to(b.shinR, .3); to(b.spine, .15); to(b.head, .1); lift(.89);
    } else if (this.pose === 'jump') { // one knee drives up, both tuck at the top, legs reach for the ground on the way down
      const v = this.rise, up = clamp01(v / 4), dn = clamp01(-v / 4), mid = 1 - up - dn;
      to(b.legL, -1.45 * up - 1.2 * mid - .5 * dn, .06); to(b.legR, .45 * up - .8 * mid - .15 * dn, -.06); to(b.shinL, 1.3 * up + 1.45 * mid + .35 * dn); to(b.shinR, .9 * up + 1.4 * mid + .3 * dn);
      to(b.armL, .7 * up - .5 * mid - .9 * dn, .25 + .7 * dn); to(b.armR, -2.1 * up - .7 * mid - .9 * dn, -.25 - .7 * dn); to(b.foreL, -1); to(b.foreR, -.7); to(b.spine, .12 + mid * .15); to(b.head, -.1); lift(.95);
    } else if (this.pose === 'duck') { // bent low, still able to creep forward
      const s = Math.sin(t * 7) * Math.min(1, this.speed || 0); to(b.spine, 1.05); to(b.head, -.75); to(b.legL, -1.35 + s * .4, .12); to(b.legR, -1.35 - s * .4, -.12); to(b.shinL, 1.75 - s * .2); to(b.shinR, 1.75 + s * .2); to(b.armL, -.9 - s * .3, .1); to(b.armR, -.9 + s * .3, -.1); to(b.foreL, -.5); to(b.foreR, -.5); lift(.52);
    } else if (this.pose === 'murga') { // the school punishment: bent double, holding the ears, bobbing
      const s = Math.sin(t * 5); to(b.spine, 1.55); to(b.head, .5); to(b.legL, -1 - s * .12, .2); to(b.legR, -1 - s * .12, -.2); to(b.shinL, 1.35 + s * .2); to(b.shinR, 1.35 + s * .2); to(b.armL, -.5, .12); to(b.armR, -.5, -.12); to(b.foreL, -1.5, -.2); to(b.foreR, -1.5, .2); lift(.66 + s * .05);
    } else if (this.pose === 'fall') {
      lean = -1.5;
      to(b.legL, -.5, .2); to(b.legR, -.1, -.25); to(b.shinL, .8); to(b.shinR, .2); to(b.armL, -.3, 1.2); to(b.armR, -.3, -1.2); to(b.foreL, -.3); to(b.foreR, -.3); to(b.spine, 0); to(b.head, 0);
    } else {
      const s = Math.sin(t * 1.6);
      for (const x of [b.legL, b.legR, b.shinL, b.shinR]) to(x, 0);
      to(b.armL, this.talk > 0 ? -.8 + Math.sin(t * 7) * .35 : .04, .1); to(b.armR, .04, -.1); to(b.foreL, this.talk > 0 ? -1 : -.15); to(b.foreR, -.15);
      to(b.spine, s * .02, Math.sin(t * .5) * .03); to(b.head, s * .05); lift(.92);
    }
    if (this.smoking) { const d = clamp01(Math.sin(t * 2.6) * 2); to(b.armR, -.35 - d * .62, -.1 + d * .2, 1); to(b.foreR, -.9 - d * 1.5, d * .3, 1); }
    if (this.drinkT > 0) { to(b.armR, -1.02, .12, 1); to(b.foreR, -2.4, .3, 1); to(b.head, -.42); }
    if ((this.bandT -= dt) > 0) { b.armL.rotation.set(-1.25, 0, -.12); b.foreL.rotation.set(-.35, 0, 0); } // hand out for the wristband
    if ((this.aimT -= dt) > 0) { b.armR.rotation.set(-1.3, 0, -.1); b.foreR.rotation.set(-.2, 0, 0); } // spraying colour
    if (this.strikeT > 0) { // slap, punch or kick: wind up, then snap through
      const q = 1 - (this.strikeT -= dt) / .42, w = q < .35 ? q / .35 : 0, h = q < .35 ? 0 : 1 - Math.max(0, q - .6) / .4, set = (o, x, y, z) => { o.rotation.set(x, y, z); };
      const e = Math.min(1, w + h) * (this.strike === 'kick' ? 0 : 1); if (e) { const mixTo = (o, v) => { o.rotation.x += (v - o.rotation.x) * e; }; mixTo(b.legL, -.62 * Math.max(h, w * .4)); mixTo(b.shinL, .5 * h); mixTo(b.legR, .42 * h + .1 * w); mixTo(b.shinR, .28); mixTo(b.armL, -.75); mixTo(b.foreL, -1.7); b.hips.position.y -= .035 * e; } // step into it, other hand up
      if (this.strike === 'kick') { set(b.legR, .7 * w - 1.55 * h, 0, 0); set(b.shinR, 1.3 * w + .1 * h, 0, 0); b.spine.rotation.x = -.35 * h; b.legL.rotation.x = .12 * h; b.shinL.rotation.x = .22 * h; set(b.armL, -.6 * h, 0, .8 * h); set(b.armR, .5 * h, 0, -.6 * h); }
      else if (this.strike === 'slap') { set(b.armR, -1.35, 0, -1.3 * w + .75 * h); set(b.foreR, -.35 * w - .1, 0, 0); b.spine.rotation.y = -.5 * w + .6 * h; }
      else { set(b.armR, .6 * w - 1.6 * h, 0, 0); set(b.foreR, -2 * w - .05 * h, 0, 0); b.spine.rotation.y = -.35 * w + .45 * h; b.spine.rotation.x = .2 * h; }
      if (this.strikeT <= 0) b.spine.rotation.y = 0;
    }
    if (this.reel > 0) { this.reel -= dt; const h = Math.min(1, this.reel * 4); b.head.rotation.z = .55 * h * (this.reelSide || 1); b.spine.rotation.x = -.3 * h; b.armL.rotation.x = -1.7 * h; b.foreL.rotation.x = -2 * h; if (this.reel <= 0) b.head.rotation.z = 0; }
    if (this.spitT > 0) { to(b.head, .35); to(b.spine, .22); }
    this.talk = Math.max(0, (this.talk || 0) - dt);
    this.mesh.rotation.x += (lean - this.mesh.rotation.x) * (1 - Math.exp(-dt * 7));
    this.mesh.position.y = this.mesh.rotation.x < -.1 ? .16 * -this.mesh.rotation.x : 0;
  }
}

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
