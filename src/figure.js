// The wax figure. A clay core (a standing figure or an animal), a sheet of wax pressed over it, and pieces pressed on wherever you like.
// Every piece is a simple shape, so the whole figure is also known as a distance field: that is what the clay mould wraps around.
import * as T from 'three'; import { wax } from './mats.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const L = (p, n = 32) => new T.LatheGeometry(p.map(([a, b]) => new T.Vector2(a, b)), n);
// the core: an egg, upright for a figure, lying along x for an animal
const egg = (R, H) => { const p = []; for (let i = 0; i <= 16; i++) { const y = i / 16, r = Math.pow(Math.sin(Math.PI * y), .75) * (1 - .22 * y) * R; p.push([Math.max(r, i === 0 || i === 16 ? 0 : .001), y * H]); } return L(p, 36); };
export const CORE = {
  figure: { R: .040, H: .115, base: .052, along: false, label: 'a figure' },
  animal: { R: .042, H: .150, base: .068, along: true, label: 'an animal' },
};
export function coreGeo(kind, grow = 1) { const c = CORE[kind], g = egg(c.R * grow, c.H * (1 + (grow - 1) * .5)); g.translate(0, -c.H * (1 + (grow - 1) * .5) / 2, 0); if (c.along) g.rotateZ(-Math.PI / 2); g.translate(0, c.base + (c.along ? c.R : c.H / 2), 0); return g; }
// the pieces in the tray
const spiral = () => { const pts = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.283 * 2.6, r = .0025 + .0052 * a / 6.283; pts.push(V(Math.cos(a) * r, .0018, Math.sin(a) * r)); } return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 140, .0019, 6); };
export const KIND = {
  head: { label: 'Head', r: .025, geo: () => new T.SphereGeometry(.025, 28, 20), mode: 'ball', sink: .55 },
  arm: { label: 'Arm', r: .0085, len: .07, geo: () => new T.CapsuleGeometry(.0085, .07 - .017, 6, 14), mode: 'roll', down: .55 },
  leg: { label: 'Leg', r: .0115, len: .058, geo: () => new T.CapsuleGeometry(.0115, .058 - .023, 6, 14), mode: 'roll', down: 1.6 },
  ear: { label: 'Ear', geo: () => new T.SphereGeometry(1, 20, 12).scale(.022, .0055, .016), mode: 'flat', lift: .003, ell: [.022, .0055, .016] },
  coil: { label: 'Coil', geo: spiral, mode: 'flat', lift: .0004, ell: [.0165, .0035, .0165] },
  bead: { label: 'Bead', r: .0075, geo: () => new T.SphereGeometry(.0075, 16, 12), mode: 'ball', sink: .35 },
};
export const ORDER = ['head', 'arm', 'leg', 'ear', 'coil', 'bead'];
const geos = {}; export const geoOf = k => geos[k] || (geos[k] = KIND[k].geo());
// where a piece goes when pressed at point p with surface normal n (both in the figure's own space)
const Q = new T.Quaternion();
export function placeAt(kind, p, n) {
  const K = KIND[kind], m = new T.Matrix4(); n = n.clone().normalize();
  if (K.mode === 'ball') return m.makeTranslation(p.x + n.x * K.r * K.sink, p.y + n.y * K.r * K.sink, p.z + n.z * K.r * K.sink);
  if (K.mode === 'roll') { const a = n.clone().addScaledVector(DOWN, K.down).normalize(); if (a.lengthSq() < .1) a.copy(DOWN); Q.setFromUnitVectors(UP, a); const c = p.clone().addScaledVector(a, K.len / 2 - K.r * .9); return m.compose(c, Q, V(1, 1, 1)); }
  Q.setFromUnitVectors(UP, n); return m.compose(p.clone().addScaledVector(n, K.lift), Q, V(1, 1, 1));
}
// signed distance to each kind of piece, in the piece's own space
const sdf = {
  sphere: (q, r) => q.length() - r,
  capsule: (q, r, h) => { const y = Math.max(-h, Math.min(h, q.y)); return Math.hypot(q.x, q.y - y, q.z) - r; },
  ell: (q, a, b, c) => { const k0 = Math.hypot(q.x / a, q.y / b, q.z / c), k1 = Math.hypot(q.x / (a * a), q.y / (b * b), q.z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; },
  cyl: (q, r, y0, y1) => { const dx = Math.hypot(q.x, q.z) - r, dy = Math.max(y0 - q.y, q.y - y1); return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)); },
};
export function makeFigure() {
  const G = new T.Group(), mat = wax(), coreMat = new T.MeshStandardMaterial({ color: 0x6e5a4a, roughness: .9 }), pieces = [], prims = [];
  const F = { G, mat, pieces, core: null, kind: null, sheet: null, extra: [],
    // put the chosen clay core on the stand
    setCore(kind) { F.kind = kind; F.core = new T.Mesh(coreGeo(kind), coreMat); F.core.castShadow = F.core.receiveShadow = true; G.add(F.core); },
    // the sheet of wax over the core
    addSheet() { F.sheet = new T.Mesh(coreGeo(F.kind, 1.07), mat); F.sheet.castShadow = F.sheet.receiveShadow = true; F.sheet.userData.k = 'sheet'; F.sheet.userData.born = 0; G.add(F.sheet); },
    add(kind, p, n) { const m = new T.Mesh(geoOf(kind), mat); m.matrixAutoUpdate = false; const M = placeAt(kind, p, n); m.userData = { k: kind, M, born: 0 }; m.matrix.copy(M); m.castShadow = m.receiveShadow = true; G.add(m); pieces.push(m); return m; },
    undo() { const m = pieces.pop(); if (m) G.remove(m); return m; },
    meshes() { return [F.sheet || F.core, ...pieces, ...F.extra].filter(Boolean); },
    // pieces squash a little as they are pressed on, then settle
    update(dt) { for (const m of [F.sheet, ...pieces, ...F.extra]) { if (!m || m.userData.born >= 1) continue; const u = m.userData; u.born = Math.min(1, u.born + dt / .32); const k = u.born, y = 1 + .38 * Math.cos(k * Math.PI * 1.5) * (1 - k), xz = 1 / Math.sqrt(y);
        if (u.k === 'sheet') { m.scale.setScalar(.93 + .07 * (1 - (1 - k) ** 3)); continue; } if (!u.M) continue; const p = V(), q = new T.Quaternion(), s = V(); u.M.decompose(p, q, s); m.matrix.compose(p, q, V(xz, y, xz)); } },
    // the distance from a point (figure space) to the wax
    prims() { prims.length = 0; const c = CORE[F.kind];
      prims.push(c.along ? { t: 'ell', inv: new T.Matrix4().makeTranslation(0, -(c.base + c.R), 0), a: [c.H * .53, c.R * 1.07, c.R * 1.07] } : { t: 'ell', inv: new T.Matrix4().makeTranslation(0, -(c.base + c.H / 2), 0), a: [c.R * 1.07, c.H * .53, c.R * 1.07] });
      for (const m of [...pieces, ...F.extra]) { const K = KIND[m.userData.k], inv = m.userData.M.clone().invert(); if (m.userData.k === 'rod') prims.push({ t: 'capsule', inv, a: [m.userData.r, m.userData.h] }); else if (m.userData.k === 'cup') prims.push({ t: 'cyl', inv, a: [.031, 0, .036] }); else if (K.mode === 'ball') prims.push({ t: 'sphere', inv, a: [K.r] }); else if (K.mode === 'roll') prims.push({ t: 'capsule', inv, a: [K.r, K.len / 2 - K.r] }); else prims.push({ t: 'ell', inv, a: K.ell }); }
      return prims; },
    dist(p) { let d = 1e9; const q = V(), k = .012; for (const P of prims) { q.copy(p).applyMatrix4(P.inv); const e = sdf[P.t](q, ...P.a), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k / 4; } return d; },
    box() { const b = new T.Box3(); for (const m of F.meshes()) { m.updateMatrixWorld(); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix)); } return b; },
    // a wax rod and a cup on top: the channel the wax runs out of and the metal runs in by
    addChannel() { const rc = new T.Raycaster(V(0, 1, 0), DOWN), hit = rc.intersectObjects(F.meshes(), false)[0]; G.updateMatrixWorld(); const top = hit ? G.worldToLocal(hit.point.clone()).y : F.box().max.y;
      const h = .042, rod = new T.Mesh(new T.CylinderGeometry(.006, .0075, h, 14), mat), cupG = L([[.008, 0], [.012, .004], [.022, .016], [.031, .034], [.033, .036], [.028, .036], [.019, .016], [.006, .006], [0, .006]], 28);
      rod.matrixAutoUpdate = false; rod.matrix.makeTranslation(0, top - .006 + h / 2, 0); rod.userData = { k: 'rod', M: new T.Matrix4().makeTranslation(0, top - .006 + h / 2, 0), r: .0068, h: h / 2, born: 1 };
      const cup = new T.Mesh(cupG, mat); cup.matrixAutoUpdate = false; cup.matrix.makeTranslation(0, top - .006 + h - .004, 0); cup.userData = { k: 'cup', M: cup.matrix.clone(), born: 0 };
      for (const m of [rod, cup]) { m.castShadow = m.receiveShadow = true; G.add(m); F.extra.push(m); } F.cupTop = top - .006 + h - .004 + .036; F.cupBase = top - .006 + h - .004 + .006; return F.cupTop; },
    // the same shapes again, in another material: the clay coat, and at the end the bronze
    copy(material) { const C = new T.Group(); for (const m of F.meshes()) { const k = new T.Mesh(m.geometry, material); k.matrixAutoUpdate = false; k.matrix.copy(m.userData.M || m.matrix); if (m === F.sheet) { k.matrix.identity(); } k.castShadow = true; k.receiveShadow = true; k.userData.k = m.userData.k; C.add(k); } return C; },
  };
  return F;
}
