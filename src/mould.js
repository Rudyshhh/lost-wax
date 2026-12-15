// The clay mould. A first coat of slip that follows every detail, then a lump of coarse clay patted on all round.
// The lump is cut ahead of time into the pieces it will break into, so that the cracks you see are the ones that open.
import * as T from 'three'; import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'; import { slip, shell, PATS, SEEDS } from './mats.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function makeMould(F, rnd) {
  F.prims(); const box = F.box(), c = box.getCenter(V()); c.y = Math.min(c.y, (box.min.y + F.cupTop) / 2); const R0 = box.getSize(V()).length() / 2 + .08, TH = .014;
  // coat one: the slip, a copy of the wax a hair larger
  const slipM = slip(), coat = F.copy(slipM); coat.visible = false; F.G.add(coat);
  // the lump: a ball pulled in until it sits a finger's width outside the wax, then smoothed
  let g = new T.IcosahedronGeometry(1, 14); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4);
  const P = g.attributes.position, n = P.count, raw = new Float32Array(n), rad = new Float32Array(n), d = V(), p = V();
  for (let i = 0; i < n; i++) { d.fromBufferAttribute(P, i).normalize(); let t = R0; for (let k = 0; k < 80; k++) { p.copy(c).addScaledVector(d, t); const s = F.dist(p) - TH; if (s < .0006) break; t -= Math.max(s, .0015); if (t < .02) { t = .02; break; } } raw[i] = rad[i] = t; }
  const nb = Array.from({ length: n }, () => new Set()), ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const [a, b, e] = [ix[i], ix[i + 1], ix[i + 2]]; nb[a].add(b).add(e); nb[b].add(a).add(e); nb[e].add(a).add(b); }
  const nbA = nb.map(s => [...s]); for (let it = 0; it < 36; it++) { const nx = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (const j of nbA[i]) s += rad[j]; nx[i] = Math.max(raw[i] + .002, s / nbA[i].length); } rad.set(nx); }
  for (let it = 0; it < 3; it++) { const nx = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (const j of nbA[i]) s += rad[j]; nx[i] = Math.max(raw[i] - .004, .5 * rad[i] + .5 * s / nbA[i].length); } rad.set(nx); }
  for (let i = 0; i < n; i++) { d.fromBufferAttribute(P, i).normalize(); const w = .0022 * (Math.sin(d.x * 17 + d.y * 9) + Math.sin(d.y * 23 - d.z * 13) + .6 * Math.sin(d.z * 31 + d.x * 7)); p.copy(c).addScaledVector(d, rad[i] + w); P.setXYZ(i, p.x, p.y, p.z); }
  g.computeVertexNormals();
  // where it will break: sixteen seeds spread round the ball
  const seeds = []; for (let i = 0; i < SEEDS; i++) { const y = 1 - (i + .5) / SEEDS * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996 + rnd() * .5; seeds.push(V(Math.cos(a) * r, y + (rnd() - .5) * .15, Math.sin(a) * r).normalize()); }
  const own = []; for (let i = 0; i < SEEDS; i++) own.push([]);
  const N = g.attributes.normal, cen = V(), a = V(), b = V(), e = V();
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(P, ix[i]); b.fromBufferAttribute(P, ix[i + 1]); e.fromBufferAttribute(P, ix[i + 2]); cen.copy(a).add(b).add(e).divideScalar(3).sub(c).normalize(); let best = 0, bd = -2; for (let s = 0; s < SEEDS; s++) { const q = cen.dot(seeds[s]); if (q > bd) { bd = q; best = s; } } own[best].push(ix[i], ix[i + 1], ix[i + 2]); }
  const shellM = shell(), su = shellM.userData.u; su.uSeed.value.forEach((v, i) => v.copy(seeds[i])); su.uC.value.copy(c); su.uCut.value = F.cupTop - .004;
  const G = new T.Group(); G.visible = false; F.G.add(G);
  const parts = own.map((list, s) => { const pos = new Float32Array(list.length * 3), nor = new Float32Array(list.length * 3), m = V(); list.forEach((v, k) => { pos.set([P.getX(v), P.getY(v), P.getZ(v)], k * 3); nor.set([N.getX(v), N.getY(v), N.getZ(v)], k * 3); m.x += P.getX(v); m.y += P.getY(v); m.z += P.getZ(v); }); m.divideScalar(Math.max(1, list.length));
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(pos, 3)); q.setAttribute('normal', new T.BufferAttribute(nor, 3)); const mesh = new T.Mesh(q, shellM); mesh.castShadow = mesh.receiveShadow = true; const pivot = new T.Group(); pivot.position.copy(m); mesh.position.copy(m).negate(); pivot.add(mesh); G.add(pivot); return { s, pivot, mesh, mid: m, dir: seeds[s], fallen: false, v: V(), w: V(), rest: false }; });
  // patting: each pat covers the clay near it. Coverage is counted on the lump's own points
  const covered = new Uint8Array(n); let pats = 0, cov = 0; const R = .068;
  const M = {
    G, coat, slipM, shellM, parts, centre: c, size: R0,
    meshes: () => parts.filter(q => !q.fallen).map(q => q.mesh),
    get coverage() { return cov; },
    pat(pl) { su.uPat.value[pats % PATS].set(pl.x, pl.y, pl.z, R * (.9 + rnd() * .2)); pats++; let k = 0; for (let i = 0; i < n; i++) { if (!covered[i]) { p.fromBufferAttribute(P, i); if (p.distanceTo(pl) < R * .82) covered[i] = 1; } k += covered[i]; } cov = k / n; if (cov > .92 || pats >= PATS) this.fill(); return cov; },
    // a pat at the least-covered side, for the film and for the keyboard
    nextPat() { let best = -1, bd = -1; for (let i = 0; i < n; i += 7) { if (covered[i]) continue; p.fromBufferAttribute(P, i); let near = 1e9; for (let j = 0; j < n; j += 11) if (covered[j]) { const q = V().fromBufferAttribute(P, j); near = Math.min(near, q.distanceTo(p)); } if (near > bd) { bd = near; best = i; } } return best < 0 ? null : V().fromBufferAttribute(P, best); },
    fill() { su.uFull.value = 1; cov = 1; },
    // breaking: the first taps crack it, then pieces near each tap fall away
    taps: 0,
    tap(pl, world) { this.taps++; su.uCrack.value = Math.min(1, su.uCrack.value + .42); if (this.taps < 2) return []; const left = parts.filter(q => !q.fallen); const dl = V().copy(pl).sub(c).normalize(); left.sort((x, y) => y.dir.dot(dl) - x.dir.dot(dl)); const k = left.length <= 4 ? left.length : this.taps === 2 ? 2 : 3, out = left.slice(0, k);
      for (const q of out) { q.fallen = true; q.pivot.updateMatrixWorld(); const wp = q.pivot.getWorldPosition(V()), wq = q.pivot.getWorldQuaternion(new T.Quaternion()); world.add(q.pivot); q.pivot.position.copy(wp); q.pivot.quaternion.copy(wq); const out_ = wp.clone().sub(F.G.localToWorld(c.clone())).normalize(); q.v.copy(out_).multiplyScalar(.45 + rnd() * .3); q.v.y = .5 + rnd() * .4; q.w.set((rnd() - .5) * 9, (rnd() - .5) * 9, (rnd() - .5) * 9); } return out; },
    get left() { return parts.filter(q => !q.fallen).length; },
    update(dt, floor) { for (const q of parts) { if (!q.fallen || q.rest) continue; q.v.y -= 9.8 * dt; q.pivot.position.addScaledVector(q.v, dt); q.pivot.rotation.x += q.w.x * dt; q.pivot.rotation.y += q.w.y * dt; q.pivot.rotation.z += q.w.z * dt; const f = floor(q.pivot.position); if (q.pivot.position.y < f) { q.pivot.position.y = f; q.v.y *= -.25; q.v.x *= .5; q.v.z *= .5; q.w.multiplyScalar(.4); if (Math.abs(q.v.y) < .08) q.rest = true; } } },
  };
  return M;
}
