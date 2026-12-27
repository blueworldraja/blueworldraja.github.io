// Kanpur's sky: paper kites on strings, and pigeons on the ground that burst up when you run at them.
import * as THREE from 'three';

export function buildBirds(scene, spots, few, sfx) {
  const COL = ['#e2374f', '#ffd23f', '#2f8fe0', '#39b36a', '#f07ab8', '#ff8a2a', '#8a4fd0', '#fff'], kites = [];
  for (let i = 0; i < (few ? 6 : 12); i++) {
    const s = new THREE.Shape([[0, 1.05], [.85, 0], [0, -.95], [-.85, 0]].map(p => new THREE.Vector2(...p))), k = new THREE.Group(), m = (g, c, z) => { const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); o.position.z = z; k.add(o); };
    m(new THREE.ShapeGeometry(s), COL[i % 8], 0); m(new THREE.CircleGeometry(.34, 18), COL[(i + 3) % 8], .02); m(new THREE.CircleGeometry(.34, 18), COL[(i + 3) % 8], -.02); m(new THREE.ShapeGeometry(new THREE.Shape([[0, -.8], [.3, -1.45], [-.3, -1.45]].map(p => new THREE.Vector2(...p)))), COL[(i + 3) % 8], 0);
    k.scale.setScalar(1.7); const a = i * 2.4, line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)), new THREE.LineBasicMaterial({ color: '#f4f4f4', transparent: true, opacity: .45 })); line.frustumCulled = false; scene.add(k, line);
    kites.push({ k, line, x: Math.cos(a) * (60 + i * 11), z: -70 + Math.sin(a) * (60 + i * 11), y: 30 + i * 5 % 22, i, gx: Math.cos(a) * 190, gz: -80 + Math.sin(a) * 190 }); // flown from outside the park
  }
  const N = few ? 16 : 36, grey = new THREE.MeshStandardMaterial({ color: '#7c8794', roughness: .8, side: THREE.DoubleSide }), body = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 8, 6).scale(.8, .85, 1.7), grey, N), head = new THREE.InstancedMesh(new THREE.SphereGeometry(.042, 7, 6), new THREE.MeshStandardMaterial({ color: '#3d5a55', roughness: .5 }), N), wing = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .08, 0, 0, -.1, s * .3, 0, -.05, 0, 0, .08, s * .3, 0, -.05, s * .16, 0, .08], 3)); g.computeVertexNormals(); return new THREE.InstancedMesh(g, grey, N); }, L = wing(1), R = wing(-1);
  for (const m of [body, head, L, R]) { m.frustumCulled = false; scene.add(m); }
  const flocks = [0, 1].map(j => { const s = spots[(spots.length * (.2 + j * .35)) | 0]; return { x: s.x, z: s.z, up: 0, t: 0 }; }), birds = Array.from({ length: N }, (_, i) => ({ f: flocks[i % 2], a: Math.random() * 6.28, r: .5 + Math.random() * 2.6, p: Math.random() * 6.28, yaw: Math.random() * 6.28 })), M = new THREE.Matrix4(), W = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), H = new THREE.Vector3();
  return (dt, time, me, wild, dark) => {
    for (const o of kites) { const x = o.x + Math.sin(time * .23 + o.i) * 9 + Math.sin(time * .9 + o.i * 2) * 2.4, y = o.y + Math.sin(time * .5 + o.i * 3) * 3.5, z = o.z + Math.cos(time * .19 + o.i) * 8; o.k.position.set(x, y, z); o.k.rotation.set(-.35, Math.atan2(o.gx - x, o.gz - z), Math.sin(time * 1.3 + o.i) * .45); o.k.visible = o.line.visible = !dark; const a = o.line.geometry.attributes.position; for (let i = 0; i < 12; i++) { const k = i / 11; a.setXYZ(i, x + (o.gx - x) * k, y + (2 - y) * k - Math.sin(k * 3.14) * 5, z + (o.gz - z) * k); } a.needsUpdate = true; }
    for (const f of flocks) {
      const d = Math.hypot(me.x - f.x, me.z - f.z); if (f.up > 0) { f.up -= dt; f.t += dt; } else if (d < (wild ? 6.5 : 2.6)) { f.up = 9; f.t = 0; f.fx = f.x; f.fz = f.z; if (d < 12) sfx('wings'); const l = spots.filter(n => { const q = Math.hypot(n.x - me.x, n.z - me.z); return q > 16 && q < 34; }), n = l[Math.random() * l.length | 0]; if (n) { f.x = n.x; f.z = n.z; } }
      else if (d > 60) { const l = spots.filter(n => { const q = Math.hypot(n.x - me.x, n.z - me.z); return q > 28 && q < 45; }), n = l[Math.random() * l.length | 0]; if (n) { f.x = n.x; f.z = n.z; } }
    }
    birds.forEach((b, i) => {
      const f = b.f, ux = f.x + Math.cos(b.a) * b.r, uz = f.z + Math.sin(b.a) * b.r; let x = ux, y = .09, z = uz, yaw = b.yaw, flap = 0, peck = Math.max(0, Math.sin(time * 1.6 + b.p * 3)) ** 6;
      if (f.up > 0) { const k = Math.min(1, f.t / 9), e = k * k * (3 - 2 * k), w = Math.sin(k * 3.1416), ang = b.a + f.t * 1.1, R0 = 7 * w; x = f.fx + (f.x - f.fx) * e + Math.cos(b.a) * b.r * (1 + w) + Math.cos(ang) * R0; z = f.fz + (f.z - f.fz) * e + Math.sin(b.a) * b.r * (1 + w) + Math.sin(ang) * R0; y = .09 + w * (8 + (i % 7) * .6); yaw = Math.atan2((f.x - f.fx) / 9 - Math.sin(ang) * R0 * 1.1, (f.z - f.fz) / 9 + Math.cos(ang) * R0 * 1.1); flap = Math.sin(time * 26 + b.p) * 1.05; peck = 0; b.yaw = yaw; }
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(peck * .5, yaw, 0)), S); body.setMatrixAt(i, M); W.makeTranslation(0, .075 - peck * .06, .1); head.setMatrixAt(i, W.premultiply(M));
      for (const [m, s] of [[L, 1], [R, -1]]) { W.compose(H.set(s * .04, .03, 0), Q.setFromEuler(E.set(0, f.up > 0 ? 0 : s * 1.25, f.up > 0 ? s * flap : -s * .25)), S); m.setMatrixAt(i, W.premultiply(M)); }
    });
    for (const m of [body, head, L, R]) m.instanceMatrix.needsUpdate = true;
  };
}
