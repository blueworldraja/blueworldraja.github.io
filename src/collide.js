// 2D collision. Boxes are {x0,z0,x1,z1,h}, circles {x,z,r,h}, with rz for an oval such as a lake. h = height, used by the camera.
export const boxes = [], circles = [];
export const box = (x0, z0, x1, z1, h = 3) => { const b = { x0, z0, x1, z1, h }; boxes.push(b); return b; };
export const circle = (x, z, r, h = 3, rz = r) => circles.push({ x, z, r, h, rz });

export function pushOut(p, r) {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
      const l = p.x - b.x0 + r, R = b.x1 + r - p.x, n = p.z - b.z0 + r, f = b.z1 + r - p.z;
      if (l <= 0 || R <= 0 || n <= 0 || f <= 0) continue;
      const m = Math.min(l, R, n, f);
      if (m === l) p.x = b.x0 - r; else if (m === R) p.x = b.x1 + r; else if (m === n) p.z = b.z0 - r; else p.z = b.z1 + r;
    }
    for (const c of circles) {
      const dx = p.x - c.x || .001, dz = p.z - c.z, d = Math.hypot(dx / (c.r + r), dz / (c.rz + r));
      if (d < 1) { p.x = c.x + dx / d; p.z = c.z + dz / d; }
    }
  }
}
export function blocked(x, z, r = .4, y = 0, thin = 0) {
  for (const b of boxes) if (y < b.h && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
  for (const c of circles) if (y < c.h && c.r >= thin && Math.hypot((x - c.x) / (c.r + r), (z - c.z) / (c.rz + r)) < 1) return true;
  return false;
}
// Keep p out of everything solid. If it is squeezed into a corner, go back to its last good spot, or else to the nearest free one.
export function settle(p, r = .33) {
  const at = p.pos; pushOut(at, r);
  if (blocked(at.x, at.z, r - .05)) {
    if (p.ok && Math.hypot(p.ok.x - at.x, p.ok.z - at.z) < 1.5) { at.x = p.ok.x; at.z = p.ok.z; return; }
    search: for (let d = .4; d < 8; d += .4) for (let a = 0; a < 6.28; a += .4) { const x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d; if (!blocked(x, z, r)) { at.x = x; at.z = z; break search; } }
  }
  (p.ok ??= {}).x = at.x; p.ok.z = at.z;
}
export function clearPath(a, b, r = .45) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .3);
  for (let i = 1; i <= n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, r)) return false;
  return true;
}
// How far (0..1) the camera can go from the head at a to c without entering anything solid.
export function camReach(a, c) {
  for (let i = 1; i <= 24; i++) {
    const k = i / 24, y = a.y + (c.y - a.y) * k;
    if (blocked(a.x + (c.x - a.x) * k, a.z + (c.z - a.z) * k, .25, y, .6)) // lamp posts and tree trunks do not stop it
      return (i - 1) / 24;
  }
  return 1;
}
