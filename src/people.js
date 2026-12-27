import * as THREE from 'three';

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
    const mats = maps.map(map => { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#fff', emissiveIntensity: .22, roughness: .78, alphaTest: .45, side: THREE.DoubleSide }); });
    models[name] = { lods, mats, joints: d.joints.map(j => new THREE.Vector3(...j)), inverses: d.joints.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z)) };
    progress?.(++n / list.length);
  }));
}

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
    if (look.pal) this.shorts();
    const w = look.wide || 1, h = look.size || 1; mesh.scale.set(w * h, h, w * h);
    this.root.add(mesh);
  }
  // Prank: trousers drop to the ankles and heart-print boxers stay on. Painted in the shader, so no second model.
  shorts() {
    const m = this.mesh.material = this.mesh.material.clone(), u = this.pant = { value: 0 }, j = this.model.joints, hip = j[0].y;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uPant: u });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying float vLow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vLow = 0.; for (int i = 0; i < 4; i++) { float b = skinIndex[i]; if (b < .5 || b > 6.5) vLow += skinWeight[i]; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPant; varying vec3 vAt; varying float vLow;').replace('#include <map_fragment>', `#include <map_fragment>
        if (uPant > .5 && vLow > .5 && vAt.y > .26 && vAt.y < ${(hip + .1).toFixed(3)}) {
          vec2 h = fract(vec2(atan(vAt.x, vAt.z) * 2., vAt.y * 11.)) - .5; h.y += .1; float a = h.x * h.x * 5. + pow(h.y * 2.2 - sqrt(abs(h.x)) * .9, 2.);
          diffuseColor.rgb = vAt.y > ${(hip * .66).toFixed(3)} ? (a < .28 ? vec3(.75, .02, .05) : vec3(.95, .93, .88)) : vec3(.36, .19, .11);
        }`);
    };
  }
  detail(near) { this.mesh.geometry = this.model.lods[near ? 0 : 1]; }
  get pos() { return this.root.position; }
  update(dt, time) {
    const b = this.b, k = 1 - Math.exp(-dt * 12), t = time + this.phase;
    const to = (bone, x, z = 0) => { bone.rotation.x += (x - bone.rotation.x) * k; bone.rotation.z += (z - bone.rotation.z) * k; };
    const lift = y => { b.hips.position.y += (y * this.tall - b.hips.position.y) * k; };
    let lean = 0;
    if (this.pose === 'walk') {
      const run = Math.min(1, this.speed / 5);
      this.phase += dt * (3.5 + this.speed * 1.7);
      const s = Math.sin(this.phase), c = Math.cos(this.phase), a = /suit|kurta/.test(this.look.model) ? .3 : .4 + run * .5, kn = .7 + run;
      to(b.legL, -s * a); to(b.legR, s * a);
      to(b.shinL, kn * .2 + Math.max(0, c) * kn); to(b.shinR, kn * .2 + Math.max(0, -c) * kn);
      to(b.armL, s * a, .08); to(b.armR, -s * a, -.08);
      to(b.foreL, -.25 - run); to(b.foreR, -.25 - run);
      to(b.spine, .04 + run * .15); to(b.head, 0); lift(.9 + Math.abs(c) * .025);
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
    } else if (this.pose === 'swim') {
      const s = Math.sin(t * 5); lean = 1.35;
      to(b.legL, s * .35); to(b.legR, -s * .35); to(b.shinL, .3); to(b.shinR, .3); to(b.armL, -2.7 + s * .5, .2 - s * .4); to(b.armR, -2.7 + s * .5, -.2 + s * .4); to(b.foreL, -.2); to(b.foreR, -.2); to(b.spine, 0); to(b.head, -.5); lift(.92);
    } else if (this.pose === 'fly' || this.pose === 'lift') {
      const s = Math.sin(t * 14), up = this.pose === 'lift'; if (!up) lean = -1.4;
      for (const [x, k] of [[b.legL, 1], [b.legR, -1]]) to(x, up ? 0 : s * .7 * k); to(b.shinL, up ? 0 : .5); to(b.shinR, up ? 0 : .5); to(b.armL, up ? -2.7 : -1.5 + s, up ? .15 : .9); to(b.armR, up ? -2.7 : -1.5 - s, up ? -.15 : -.9); to(b.foreL, -.2); to(b.foreR, -.2); to(b.spine, 0); to(b.head, 0); lift(.92);
    } else if (this.pose === 'fall') {
      lean = -1.5;
      to(b.legL, -.5, .2); to(b.legR, -.1, -.25); to(b.shinL, .8); to(b.shinR, .2); to(b.armL, -.3, 1.2); to(b.armR, -.3, -1.2); to(b.foreL, -.3); to(b.foreR, -.3); to(b.spine, 0); to(b.head, 0);
    } else {
      const s = Math.sin(t * 1.6);
      for (const x of [b.legL, b.legR, b.shinL, b.shinR]) to(x, 0);
      to(b.armL, this.talk > 0 ? -.8 + Math.sin(t * 7) * .35 : .04, .1); to(b.armR, .04, -.1); to(b.foreL, this.talk > 0 ? -1 : -.15); to(b.foreR, -.15);
      to(b.spine, s * .02, Math.sin(t * .5) * .03); to(b.head, s * .05); lift(.92);
    }
    this.talk = Math.max(0, (this.talk || 0) - dt);
    this.mesh.rotation.x += (lean - this.mesh.rotation.x) * (1 - Math.exp(-dt * 7));
    this.mesh.position.y = this.mesh.rotation.x < -.1 ? .16 * -this.mesh.rotation.x : 0;
  }
}

export const LOOKS = {
  player: { model: 'player' }, golu: { pal: 1, model: 'golu', wide: 1.16, size: .97 }, pintu: { pal: 1, model: 'pintu', size: 1.02 }, lala: { pal: 1, model: 'lala' }, bablu: { pal: 1, model: 'bablu', size: 1.03 },
  guard: { model: 'guard', size: 1.04 }, clerk: { model: 'clerk' }, nimbu: { model: 'kurta', skin: 1 },
};
// Who you can play as.
const man = (label, model, skin = 0) => ({ label, model, skin, pal: 1 }), woman = (label, model, skin = 0) => ({ label, model, skin, woman: true });
export const HEROES = [man('Red shirt', 'player'), man('Young man 1', 'ladka1', 1), man('Young man 2', 'ladka1'), man('Hoodie 1', 'ladka2'), man('Hoodie 2', 'ladka2', 1), man('Office shirt', 'clerk'), man('Uncle 1', 'uncle'), man('Uncle 2', 'uncle', 1),
  woman('Young woman 1', 'didi1'), woman('Young woman 2', 'didi1', 1), woman('Young woman 3', 'didi2')];
const c = (kind, model, skins, extra) => Array.from({ length: skins }, (_, skin) => ({ kind, model, skin, ...extra }));
export const CROWD = [...c('ladka', 'ladka1', 2), ...c('aunty', 'suit', 3), ...c('uncle', 'uncle', 2, { wide: 1.08 }), ...c('ladka', 'ladka2', 2), ...c('uncle', 'kurta', 3), ...c('aunty', 'didi1', 2), ...c('aunty', 'didi2', 1), ...c('ladka', 'clerk', 1)];
