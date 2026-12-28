// 2D collision. Boxes are {x0,z0,x1,z1,h}, circles {x,z,r,h}, with rz for an oval such as a lake. h = height, used by the camera.
export const boxes = [], circles = [];
export const box = (x0, z0, x1, z1, h = 3) => { const b = { x0, z0, x1, z1, h }; boxes.push(b); return b; };
export const circle = (x, z, r, h = 3, rz = r) => circles.push({ x, z, r, h, rz });

// A rim is a round fence you can walk about in: rim = half its thickness, gap = half the width of the way in, on the +z side.
// `low` things can be jumped over or crawled under: pass = true lets p through.
export const rim = (x, z, r, gap, half = .1, rz = r, h = 1.1) => { const c = { x, z, r, rz, h, rim: half, gap, low: h < 1.3 }; circles.push(c); return c; };
export const rail = (x0, z0, x1, z1) => { const b = box(x0, z0, x1, z1, 1.2); b.low = true; return b; };
const inRim = (c, x, z, r) => { const dx = x - c.x, dz = z - c.z; if (dz > 0 && Math.abs(dx) < c.gap - r) return 0; const d = Math.hypot(dx / c.r, dz / c.rz) || .001, w = (c.rim + r) / Math.min(c.r, c.rz); return Math.abs(d - 1) < w ? (d < 1 ? 1 - w : 1 + w) / d : 0; };
// pass: true when crawling, or how high the feet are in a jump. Only narrow things can be jumped, so nobody lands in the middle of a big one.
const over = (o, pass) => pass && (o.low || pass !== true && o.h <= pass && (o.r ? !o.rim && Math.max(o.r, o.rz) <= 1.1 : Math.min(o.x1 - o.x0, o.z1 - o.z0) <= 2));
const inDoor = (c, x, z) => c.door && x > c.door[0] && x < c.door[2] && z > c.door[1] && z < c.door[3];

// Only look at what stands in the same 8 m square. Things that move carry move: true and are always looked at.
const CELL = 8, REACH = 2.1, NONE = { b: [], c: [] }; let grid = new Map(), counted = -1, all = NONE;
function around(x, z, r) {
  if (counted !== boxes.length * 1e4 + circles.length) {
    counted = boxes.length * 1e4 + circles.length; grid = new Map(); const moving = circles.filter(c => c.move); all = { b: boxes, c: circles };
    const put = (k, o, x0, z0, x1, z1) => { for (let i = Math.floor((x0 - REACH) / CELL); i <= Math.floor((x1 + REACH) / CELL); i++) for (let j = Math.floor((z0 - REACH) / CELL); j <= Math.floor((z1 + REACH) / CELL); j++) { const id = i * 1000 + j; if (!grid.has(id)) grid.set(id, { b: [], c: [...moving] }); grid.get(id)[k].push(o); } };
    for (const b of boxes) put('b', b, b.x0, b.z0, b.x1, b.z1); for (const c of circles) if (!c.move) { const m = c.rim ? c.rim + .3 : 0; put('c', c, c.x - c.r - m, c.z - c.rz - m, c.x + c.r + m, c.z + c.rz + m); } NONE.c = moving;
  }
  return r > 2 ? all : grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || NONE;
}
export function pushOut(p, r, pass) {
  for (let turn = 0; turn < 2; turn++) {
    const here = around(p.x, p.z, r); for (const b of here.b) {
      if (over(b, pass)) continue;
      const l = p.x - b.x0 + r, R = b.x1 + r - p.x, n = p.z - b.z0 + r, f = b.z1 + r - p.z;
      if (l <= 0 || R <= 0 || n <= 0 || f <= 0) continue;
      const m = Math.min(l, R, n, f);
      if (m === l) p.x = b.x0 - r; else if (m === R) p.x = b.x1 + r; else if (m === n) p.z = b.z0 - r; else p.z = b.z1 + r;
    }
    for (const c of here.c) {
      if (over(c, pass) || inDoor(c, p.x, p.z)) continue;
      if (c.rim) { const k = inRim(c, p.x, p.z, r); if (k) { p.x = c.x + (p.x - c.x) * k; p.z = c.z + (p.z - c.z) * k; } continue; }
      const dx = p.x - c.x || .001, dz = p.z - c.z, d = Math.hypot(dx / (c.r + r), dz / (c.rz + r));
      if (d < 1) { p.x = c.x + dx / d; p.z = c.z + dz / d; }
    }
  }
}
export function blocked(x, z, r = .4, y = 0, thin = 0, pass) {
  const here = around(x, z, r); for (const b of here.b) if (y < b.h && !over(b, pass) && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
  for (const c of here.c) if (y < c.h && c.r >= thin && !over(c, pass) && !inDoor(c, x, z) && (c.rim ? inRim(c, x, z, r) : Math.hypot((x - c.x) / (c.r + r), (z - c.z) / (c.rz + r)) < 1)) return true;
  return false;
}
// Keep p out of everything solid. If it is squeezed into a corner, go back to its last good spot, or else to the nearest free one.
export function settle(p, r = .33) {
  const at = p.pos; pushOut(at, r, p.pass);
  if (blocked(at.x, at.z, r - .05, 0, 0, p.pass)) {
    if (p.ok && Math.hypot(p.ok.x - at.x, p.ok.z - at.z) < 1.5) { at.x = p.ok.x; at.z = p.ok.z; return; }
    search: for (let d = .4; d < 8; d += .4) for (let a = 0; a < 6.28; a += .4) { const x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d; if (!blocked(x, z, r)) { at.x = x; at.z = z; break search; } }
  }
  if (typeof p.pass !== 'number') { (p.ok ??= {}).x = at.x; p.ok.z = at.z; } // above something is not a place to go back to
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
