// The workshop: every thing you can touch, and the order of the work. Input (mouse, finger, controller, hand) and the film both drive it
// through the same few calls: aim(ray) says what a ray points at, act(hit) does it, holdStart/holdEnd pour, auto() does the next thing.
import * as T from 'three';
import { makeFigure, KIND, ORDER, geoOf, placeAt, coreGeo } from './figure.js'; import { makeMould } from './mould.js';
import { wax, bronze, rough, wood, glowMap, U, NOISE, quality } from './mats.js';
import { TURN, TRAY, CORES, SLIP, HEAP, GRATE, SAND, BELLOWS, CRUCIBLE, BENCH } from './plan.js'; import { LABEL } from './words.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k);
// recipes the keyboard helper and the film follow: [piece, ray from, ray to], in the figure's own space
export const RECIPE = {
  figure: [['head', [.002, .4, .003], [.002, .1, .003]], ['arm', [.3, .145, .02], [0, .145, 0]], ['arm', [-.3, .145, .02], [0, .145, 0]], ['leg', [.018, -.3, .004], [.018, .2, .004]], ['leg', [-.018, -.3, .004], [-.018, .2, .004]], ['coil', [0, .125, .3], [0, .125, 0]], ['coil', [0, .09, .3], [0, .09, 0]],
    ...[-.7, -.35, 0, .35, .7].map(a => ['bead', [Math.sin(a) * .3, .158, Math.cos(a) * .3], [0, .158, 0]]), ['ear', [.3, .004, 0], 'head'], ['ear', [-.3, .004, 0], 'head']],
  animal: [['head', [.4, .14, 0], [0, .135, 0]], ['arm', [.3, -.012, 0], 'head'], ['ear', [-.004, .006, .3], 'head'], ['ear', [-.004, .006, -.3], 'head'],
    ['leg', [.045, -.3, .022], [.045, .3, .022]], ['leg', [.045, -.3, -.022], [.045, .3, -.022]], ['leg', [-.045, -.3, .022], [-.045, .3, .022]], ['leg', [-.045, -.3, -.022], [-.045, .3, -.022]], ['arm', [-.4, .13, 0], [0, .13, 0]],
    ['coil', [-.01, .115, .3], [-.01, .115, 0]], ['coil', [-.01, .115, -.3], [-.01, .115, 0]], ...[-.05, -.025, 0, .025].map(x => ['bead', [x, .4, 0], [x, 0, 0]])],
};
function tag(text, w, h, { bg = 'rgba(40,22,10,.88)', fg = '#ffdca0', px = 64, arrow = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, c.width - 8, c.height - 8, 22); g.fill(); g.strokeStyle = 'rgba(255,200,120,.75)'; g.lineWidth = 6; g.stroke(); g.fillStyle = fg;
  if (arrow) { g.beginPath(); const cx = c.width / 2, cy = c.height / 2, s = c.height * .3; g.moveTo(cx + arrow * s, cy); g.lineTo(cx - arrow * s * .6, cy - s); g.lineTo(cx - arrow * s * .6, cy + s); g.fill(); }
  else { g.font = `${px}px Alegreya, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 4); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, fog: false })); return m;
}
function hot() { return new T.ShaderMaterial({ uniforms: { ...U, uK: { value: 1 } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;uniform float uT,uK;${NOISE}void main(){float n=fb(w*60.+vec3(uT*.6,uT*.25,0.)),m=n3(w*200.-vec3(0.,uT*.8,0.));float k=uK*(.75+.4*n+.15*m);vec3 c=mix(vec3(.5,.05,0.),vec3(1.,.36,.05),smoothstep(.3,.8,k));c=mix(c,vec3(1.,.6,.2),smoothstep(.9,1.25,k));c=mix(vec3(.08,.05,.04),c,smoothstep(.05,.35,uK));gl_FragColor=vec4(c*mix(1.,1.25,uK),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }); }
export function makeWork(st, emit = () => {}) {
  const scene = st.scene, lite = quality.lite; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = st.shadows; (parent || scene).add(k); return k; };
  const F = makeFigure(), waxM = F.mat, woodM = wood(0x4e3a2a), clayM = rough(0x6e5a4a, { scale: 40, k: .25, name: 'core' });
  // turntable with a peg for the core
  const TT = new T.Group(); TT.position.copy(TURN); scene.add(TT);
  mesh(new T.CylinderGeometry(.045, .055, .015, 20).translate(0, .0075, 0), woodM, TT); mesh(new T.CylinderGeometry(.09, .09, .014, 36).translate(0, .022, 0), woodM, TT);
  const spinner = new T.Group(); spinner.position.y = .029; TT.add(spinner);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const k = mesh(new T.BoxGeometry(.012, .003, .004), new T.MeshStandardMaterial({ color: 0x2a1a10 }), spinner, Math.cos(a) * .082, .0, Math.sin(a) * .082); k.rotation.y = -a; }
  const peg = mesh(new T.CylinderGeometry(.005, .006, 1, 8).translate(0, .5, 0), woodM, spinner); peg.scale.y = .001; spinner.add(F.G);
  // the tray of wax pieces, with their names
  const tray = new T.Group(); tray.position.copy(TRAY); scene.add(tray); const trayW = .31, trayD = .2;
  mesh(new T.BoxGeometry(trayW, .012, trayD).translate(0, .006, 0), woodM, tray); for (const [x, z, w, d] of [[0, -trayD / 2, trayW, .012], [0, trayD / 2, trayW, .012], [-trayW / 2, 0, .012, trayD], [trayW / 2, 0, .012, trayD]]) mesh(new T.BoxGeometry(w, .025, d).translate(0, .0125, 0), woodM, tray, x, 0, z);
  const SLOTS = ['sheet', ...ORDER], slotAt = i => V(-.105 + (i < 4 ? i : i - 4) * .07 + (i < 4 ? 0 : .035), .03, i < 4 ? -.045 : .05), items = {};
  { const c = document.createElement('canvas'); c.width = 620; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, 620, 400); g.fillStyle = '#ffe2b0'; g.font = '30px Alegreya, sans-serif'; g.textAlign = 'center';
    SLOTS.forEach((k, i) => { const p = slotAt(i); g.fillText(LABEL[k], (p.x / trayW + .5) * 620, (p.z / trayD + .5) * 400 + 66); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const k = mesh(new T.PlaneGeometry(trayW - .025, trayD - .025).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: t, roughness: .9 }), tray, 0, .0125, 0); k.castShadow = false; }
  SLOTS.forEach((k, i) => { const p = slotAt(i), g = k === 'sheet' ? new T.BoxGeometry(.055, .004, .04) : geoOf(k), m = mesh(g, waxM, tray, p.x, k === 'sheet' ? .016 : p.y - .006, p.z); if (KIND[k]?.mode === 'roll') m.rotation.z = Math.PI / 2; if (k === 'ear' || k === 'coil') m.position.y = .016; m.scale.setScalar(k === 'sheet' ? 1 : 1.25); items[k] = m; });
  // the two cores to choose from
  const board = new T.Group(); board.position.copy(CORES); scene.add(board); mesh(new T.BoxGeometry(.22, .012, .13).translate(0, .006, 0), woodM, board);
  const cores = {}; for (const [k, x] of [['figure', -.05], ['animal', .055]]) { const m = mesh(coreGeo(k), clayM, board, x, .012, 0); m.scale.setScalar(.85); cores[k] = m; const t = tag(LABEL[k], .07, .022, { px: 70 }); t.position.set(x, .016, .052); t.rotation.x = -Math.PI / 2; board.add(t); }
  // a pot of slip, and a heap of coarse clay
  const potM = rough(0x7c4024, { scale: 22, k: .3, name: 'pot' }); const pot = mesh(new T.LatheGeometry([[0, 0], [.08, 0], [.105, .05], [.11, .12], [.095, .19], [.1, .2], [.092, .2], [.085, .19], [0, .19]].map(a => new T.Vector2(...a)), 28), potM, null, SLIP.x, SLIP.y, SLIP.z); pot.scale.set(.82, .9, .82);
  const slipTop = mesh(new T.CircleGeometry(.087 * .82, 28).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x8c7a68, roughness: .25 }), null, SLIP.x, SLIP.y + .16, SLIP.z);
  const heap = mesh(new T.IcosahedronGeometry(.07, 3), rough(0x8a5c3c, { scale: 60, k: .4, flecks: .4, name: 'heap' }), null, HEAP.x, HEAP.y + .02, HEAP.z); heap.scale.set(1, .5, .9);
  // tags you can touch: done, turn left, turn right, make another
  const done = tag('Done', .1, .042, { px: 120 }); done.position.copy(TURN).add(V(.19, .24, -.04)); done.rotation.y = -.25; done.visible = false; scene.add(done);
  const spinL = tag('', .05, .04, { arrow: -1 }), spinR = tag('', .05, .04, { arrow: 1 }); spinL.position.copy(TURN).add(V(-.15, .06, .1)); spinR.position.copy(TURN).add(V(.15, .06, .1)); spinL.rotation.x = spinR.rotation.x = -.6; spinL.visible = spinR.visible = false; scene.add(spinL, spinR);
  const again = tag('Make another', .2, .05, { px: 80 }); again.position.copy(TURN).add(V(.27, .26, -.06)); again.rotation.y = -.3; again.visible = false; scene.add(again);
  // the crucible of bronze in the coals, and the tongs that lift it
  const cru = new T.Group(); cru.position.copy(CRUCIBLE); scene.add(cru);
  const cruM = rough(0x4a3c34, { scale: 30, k: .35, emissive: 0x401002, name: 'cru' }); mesh(new T.LatheGeometry([[0, 0], [.045, 0], [.06, .03], [.066, .08], [.064, .11], [.056, .112], [.056, .085], [.045, .02], [0, .02]].map(a => new T.Vector2(...a)), 24), cruM, cru);
  const metal = mesh(new T.CircleGeometry(.056, 24).rotateX(-Math.PI / 2), hot(), cru, 0, .088, 0); metal.castShadow = false;
  const tongs = new T.Group(); { const im = rough(0x2a2522, { scale: 30, k: .2, rough: .5, metal: .6, name: 'tong' }); for (const s of [-1, 1]) { const b = mesh(new T.CylinderGeometry(.004, .004, .34, 6).rotateX(Math.PI / 2).translate(0, 0, .17), im, tongs); b.position.set(.068 * s, .07, 0); b.rotation.y = s * -.18; } } tongs.visible = false; cru.add(tongs);
  // the hammer
  const hammer = new T.Group(); { const hm = rough(0x2a2522, { scale: 30, k: .2, rough: .5, metal: .6, name: 'tong' }); mesh(new T.CylinderGeometry(.007, .009, .2, 8).translate(0, -.1, 0), wood(0x8a6040), hammer); mesh(new T.BoxGeometry(.055, .024, .024), hm, hammer, 0, 0, 0); } hammer.visible = false; scene.add(hammer);
  const hammerRest = { p: V(.3, .80, -.36), q: new T.Quaternion().setFromEuler(new T.Euler(0, .4, Math.PI / 2)) };
  // the piece you are about to press on, shown where it would go
  const ghost = new T.Mesh(geoOf('head'), new T.MeshBasicMaterial({ color: 0xffb860, transparent: true, opacity: .45, depthWrite: false })); ghost.matrixAutoUpdate = false; ghost.visible = false; scene.add(ghost);
  // drops of wax, sparks, clay dust, the stream of metal, the metal rising in the cup
  const DN = 40, drops = new T.InstancedMesh(new T.SphereGeometry(.0065, 8, 6).scale(1, 2.4, 1), new T.MeshBasicMaterial({ color: 0x6a300c, transparent: true, fog: false }), DN), dropS = Array.from({ length: DN }, () => ({ on: false, p: V(), v: V() })); drops.frustumCulled = false; drops.renderOrder = 6; scene.add(drops);
  const pool = (n, color, size, add) => { const p = new Float32Array(n * 3).fill(-99), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(g, new T.PointsMaterial({ size, map: glowMap(), color, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, opacity: add ? 1 : .7 })); m.frustumCulled = false; scene.add(m); return { m, p, s: Array.from({ length: n }, () => ({ t: -1, v: V() })), i: 0 }; };
  const sparks = pool(lite ? 120 : 240, 0xffa040, .014, true), dust = pool(120, 0x7a5a40, .02, false);
  const burst = (P, at, n, sp, up, life) => { for (let k = 0; k < n; k++) { const i = P.i = (P.i + 1) % P.s.length, s = P.s[i]; s.t = life * (.5 + rnd() * .5); s.v.set((rnd() - .5) * sp, up * (.4 + rnd()), (rnd() - .5) * sp); P.p.set([at.x, at.y, at.z], i * 3); } };
  const stepPool = (P, dt, g) => { for (let i = 0; i < P.s.length; i++) { const s = P.s[i]; if (s.t < 0) continue; s.t -= dt; if (s.t < 0) { P.p[i * 3 + 1] = -99; continue; } s.v.y -= g * dt; P.p[i * 3] += s.v.x * dt; P.p[i * 3 + 1] += s.v.y * dt; P.p[i * 3 + 2] += s.v.z * dt; } P.m.geometry.attributes.position.needsUpdate = true; };
  const streamU = { ...U, p0: { value: V() }, p1: { value: V() }, p2: { value: V() }, uW: { value: 1 } };
  const stream = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 8, 28, true), new T.ShaderMaterial({ uniforms: streamU,
    vertexShader: 'uniform vec3 p0,p1,p2;uniform float uT,uW;varying float vt;varying vec3 vw;void main(){float t=position.y+.5;vt=t;vec3 c=mix(mix(p0,p1,t),mix(p1,p2,t),t);vec3 tg=normalize(mix(p1-p0,p2-p1,t)+1e-5);vec3 rf=abs(tg.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.);vec3 s1=normalize(cross(tg,rf)),s2=cross(tg,s1);float r=mix(.0068,.0045,t)*(1.+.18*sin(t*50.-uT*38.))*uW;vec3 p=c+(s1*position.x+s2*position.z)*r;vw=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform float uT;varying float vt;varying vec3 vw;${NOISE}void main(){float n=fb(vw*80.+vec3(0.,uT*3.,0.));vec3 c=mix(vec3(1.,.2,.02),vec3(1.,.45,.08),n*n);gl_FragColor=vec4(c*.95,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); stream.frustumCulled = false; stream.visible = false; scene.add(stream);
  const cupMetal = new T.Mesh(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2), hot()); cupMetal.visible = false;
  // what is happening
  const S = { step: 'choose', held: null, kind: null, spinT: 0, melt: 0, boost: 0, drip: 0, fill: 0, pourR: 0, pouring: false, auto: false, cru: 'rest', by: null, carry: false, cool: 0, polish: 0, recipe: 0, swing: null, loose: [], hold: false, started: 0 };
  let M = null, bronzeG = null, bronzeM = null; const anims = [], timers = []; const later = (fn, ms) => timers.push({ t: ms / 1000, fn }); const hands = {};
  const anim = (dur, f, end) => { anims.push({ t: 0, dur, f, end }); };
  const busy = () => anims.length > 0;
  const go = (step, say) => { S.step = step; emit('step', step); if (say) emit('say', say); };
  const handOf = src => hands[src ?? 'screen'] || hands.screen;
  const cupWorld = (o = V()) => o.set(0, F.cupTop - .004, 0).applyMatrix4(F.G.matrixWorld);
  const figHit = (h, o) => { const lp = F.G.worldToLocal(h.point.clone()), n = h.face.normal.clone().transformDirection(h.object.matrix); return { lp, n }; };
  // move the figure out of the turntable into the yard (or back) without a jump
  const free = () => { if (F.G.parent !== scene) scene.attach(F.G); }, home = () => { if (F.G.parent !== spinner) spinner.attach(F.G); };
  const toPose = (obj, p, q, dur, end, arc = .15) => { const p0 = obj.position.clone(), q0 = obj.quaternion.clone(); anim(dur, k => { const e = ease(k); obj.position.lerpVectors(p0, p, e); obj.position.y += Math.sin(Math.PI * e) * arc; obj.quaternion.slerpQuaternions(q0, q, e); }, end); };
  // --- what each step lets you point at
  const sph = (id, p, r) => ({ id, p, r }), msh = (id, list) => ({ id, list });
  function targets() {
    const s = S.step, t = [], wp = o => o.getWorldPosition(V());
    if (busy()) return t;
    if (s === 'choose') for (const k in cores) t.push(sph('core:' + k, wp(cores[k]).add(V(0, .05, 0)), .055));
    if (s === 'sheet') { t.push(sph('tray:sheet', wp(items.sheet), .04)); t.push(msh('fig', [F.core])); }
    if (s === 'shape') { for (const k of ORDER) t.push(sph('tray:' + k, wp(items[k]), .036)); if (S.held) t.push(msh('fig', F.meshes())); if (done.visible) t.push(sph('done', wp(done), .06)); }
    if (s === 'shape' || s === 'pat') { t.push(sph('spinL', wp(spinL), .035), sph('spinR', wp(spinR), .035)); }
    if (s === 'dip') { t.push(sph('slip', wp(pot).add(V(0, .14, 0)), .12), msh('slip', [pot, slipTop])); t.push(msh('dip', F.meshes())); }
    if (s === 'pat') { t.push(msh('pat', M.meshes())); t.push(sph('heap', wp(heap), .08)); }
    if (s === 'carry') t.push(msh('carry', M.meshes()), sph('carry', F.G.localToWorld(M.centre.clone()), .12));
    if (s === 'place') t.push(sph('grate', GRATE.clone().add(V(0, .12, 0)), .42));
    if (s === 'heat') t.push(sph('bellows', BELLOWS.clone(), .2), sph('bellows', GRATE.clone().add(V(0, -.1, 0)), .35));
    if (s === 'lift') t.push(sph('crucible', cru.position.clone().add(V(0, .06, 0)), .13));
    if (s === 'pour') t.push(msh('pour', M.meshes()), sph('pour', cupWorld(), .12));
    if (s === 'break') t.push(msh('tap', [...M.meshes(), ...(bronzeG ? bronzeG.children : [])]));
    if (s === 'hold' && again.visible) t.push(sph('again', wp(again), .1));
    return t;
  }
  const rc = new T.Raycaster(), tmp = V();
  function aim(o, d, reach = 5) {
    rc.set(o, d.clone().normalize()); rc.far = reach; let best = null;
    for (const g of targets()) {
      if (g.list) { const h = rc.intersectObjects(g.list.filter(Boolean), false)[0]; if (h && (!best || h.distance < best.distance)) best = { id: g.id, point: h.point, distance: h.distance, object: h.object, face: h.face }; }
      else { const q = tmp.copy(g.p).sub(rc.ray.origin), along = q.dot(rc.ray.direction); if (along < 0 || along > reach) continue; const off = Math.sqrt(Math.max(0, q.lengthSq() - along * along)); if (off < g.r) { const dist = along - Math.sqrt(g.r * g.r - off * off) * .5; if (!best || dist < best.distance - .02) best = { id: g.id, point: rc.ray.at(Math.max(0, along - .01), V()), distance: dist, centre: g.p }; } }
    }
    return best;
  }
  // the same, for a hand that is touching something rather than pointing
  function touch(p) { let best = null; for (const g of targets()) { if (g.list) { for (const m of g.list.filter(Boolean)) { m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld), r = m.geometry.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis(); const d = c.distanceTo(p) - r; if (d < .015 && (!best || d < best.d)) { const dir = c.clone().sub(p).normalize(), h = new T.Raycaster(p.clone().addScaledVector(dir, -.05), dir, 0, .3).intersectObject(m, false)[0]; if (h) best = { id: g.id, point: h.point, object: h.object, face: h.face, d }; } } }
      else { const d = g.p.distanceTo(p) - g.r * .7; if (d < 0 && (!best || d < best.d)) best = { id: g.id, point: p.clone(), d, centre: g.p }; } } return best; }
  // shows the piece where it would go, and says what the ray is on
  function hover(h) { ghost.visible = false; if (!h) return ''; if (h.id === 'fig' && S.held && S.step === 'shape') { const { lp, n } = figHit(h); ghost.geometry = geoOf(S.held); ghost.matrix.multiplyMatrices(F.G.matrixWorld, placeAt(S.held, lp, n)); ghost.visible = true; return LABEL[S.held]; } if (h.id.startsWith('tray:')) return LABEL[h.id.slice(5)]; if (h.id.startsWith('core:')) return LABEL[h.id.slice(5)]; return ''; }
  // --- doing things
  function act(h, src) {
    if (!h || busy()) return false; const id = h.id; S.by = src ?? 'screen';
    if (id.startsWith('core:')) { const k = id.slice(5); S.kind = k; const from = cores[k].getWorldPosition(V()); cores[k].visible = false; F.setCore(k); peg.scale.y = coreGeoBase(k) + .004; const to = V(); F.G.getWorldPosition(to); F.G.position.copy(spinner.worldToLocal(from.clone())); F.G.position.y += .0; anim(.7, k2 => { const e = ease(k2); F.G.position.lerpVectors(spinner.worldToLocal(from.clone()), V(), e); F.G.position.y += Math.sin(Math.PI * e) * .1; }, () => { F.G.position.set(0, 0, 0); emit('snd', 'thud'); go('sheet', 'sheet'); }); emit('snd', 'pick'); return true; }
    if (id === 'tray:sheet' || (id === 'fig' && S.step === 'sheet')) { F.addSheet(); emit('snd', 'press', 1); go('shape', 'shape'); later(() => S.step === 'shape' && F.pieces.length < 2 && emit('say', 'dhokra'), 9000); spinL.visible = spinR.visible = true; return true; }
    if (id.startsWith('tray:')) { S.held = id.slice(5); emit('snd', 'pick'); emit('held', S.held); return true; }
    if (id === 'fig' && S.held) { if (F.pieces.length >= 40) return false; const { lp, n } = figHit(h); F.add(S.held, lp, n); emit('snd', 'press', S.held === 'head' ? 1 : .6); if (F.pieces.length === 3) { done.visible = true; emit('say', 'enough'); } ghost.visible = false; return true; }
    if (id === 'spinL' || id === 'spinR') { S.spinT += id === 'spinL' ? -Math.PI / 4 : Math.PI / 4; emit('snd', 'tick'); return true; }
    if (id === 'done') { finishShape(); return true; }
    if (id === 'slip' || id === 'dip') { dip(); return true; }
    if (id === 'pat' || id === 'heap') { const lp = id === 'pat' ? F.G.worldToLocal(h.point.clone()) : M.nextPat(); if (!lp) return false; const before = M.coverage; M.pat(lp); M.G.visible = true; emit('snd', 'pat'); const w = F.G.localToWorld(lp.clone()); burst(dust, w, 6, .4, .3, .5); if (before < .7 && M.coverage >= .7 && M.coverage < 1) emit('say', 'nearly'); if (M.coverage >= 1) { spinL.visible = spinR.visible = false; S.step = 'wrapped'; later(() => go('carry', 'carry'), 600); } return true; }
    if (id === 'carry') { free(); S.carry = true; emit('snd', 'lift'); emit('station', 'fire'); go('place', 'place'); return true; }
    if (id === 'grate') { S.carry = false; const q = new T.Quaternion().setFromEuler(new T.Euler(Math.PI, 0, 0)); toPose(F.G, GRATE.clone().add(V(0, F.cupTop - .05, 0)), q, 1.1, () => { emit('snd', 'thud'); go('heat', 'heat'); S.started = 1; }, .1); return true; }
    if (id === 'bellows') { pump(); return true; }
    if (id === 'crucible') { S.cru = 'hand'; tongs.visible = true; emit('snd', 'lift'); go('pour', S.by === 'screen' ? 'pour' : 'pourVR'); return true; }
    if (id === 'pour') { holdStart(h, src); return true; }
    if (id === 'tap') { tap(h.point, src); return true; }
    if (id === 'again') { emit('again'); return true; }
    return false;
  }
  // a recipe line as a ray in the yard: from a point toward a point, or toward the head
  function recipeRay([k, a, b]) { F.G.updateMatrixWorld(true); let to; if (b === 'head') { const hd = F.pieces.find(m => m.userData?.k === 'head'); to = hd ? V().setFromMatrixPosition(hd.userData.M) : V(0, .17, 0); } else to = V(...b); const from = b === 'head' ? to.clone().add(V(...a)) : V(...a); const o = F.G.localToWorld(from), e = F.G.localToWorld(to); return [o, e.sub(o).normalize()]; }
  const coreGeoBase = k => ({ figure: .052, animal: .068 })[k];
  function finishShape() { done.visible = false; S.held = null; ghost.visible = false; emit('held', null); F.addChannel(); emit('snd', 'press', .8); go('dip', 'channel'); M = makeMould(F, rnd); later(() => S.step === 'dip' && emit('say', 'dip'), 6500); }
  function dip() {
    free(); const p0 = F.G.position.clone(), top = SLIP.clone().add(V(0, .48, 0)), into = SLIP.clone().add(V(0, .17 - F.cupTop + .01, 0)); emit('snd', 'lift');
    anim(3.2, k => { const P = F.G.position; if (k < .3) P.lerpVectors(p0, top, ease(k / .3)); else if (k < .5) P.lerpVectors(top, into, ease((k - .3) / .2)); else if (k < .62) P.copy(into); else if (k < .82) P.lerpVectors(into, top, ease((k - .62) / .2)); else P.lerpVectors(top, p0, ease((k - .82) / .18));
      if (k > .5 && !M.coat.visible) { M.coat.visible = true; emit('snd', 'dip'); } slipTop.position.y = SLIP.y + .16 + (k > .45 && k < .7 ? .004 * Math.sin(k * 90) : 0); }, () => { home(); F.G.position.set(0, 0, 0); go('pat', 'pat'); spinL.visible = spinR.visible = true; });
  }
  function pump() { S.boost = Math.min(1.6, S.boost + .5); st.fire.flare(.55); emit('snd', 'bellows'); const bag = scene.userData.bellows?.userData.bag; if (bag) anim(.45, k => { bag.scale.y = 1 - .5 * Math.sin(Math.PI * k); }, () => { bag.scale.y = 1; }); if (S.melt < .02) S.melt = .02; }
  function holdStart(h, src) { if (S.step !== 'pour' || S.cru === 'back') return; S.auto = true; S.by = src ?? S.by; }
  function holdEnd() { S.auto = false; }
  function tap(p, src) {
    if (S.step !== 'break' || S.swing) return; const lp = F.G.worldToLocal(p.clone()); const hit = () => { const out = M.tap(lp, scene); emit('snd', 'crack', out.length ? 1 : .6); burst(dust, p, out.length ? 18 : 8, .6, .5, .8); if (M.left === 0) reveal(); };
    if ((src ?? 'screen') === 'screen') { S.swing = { t: 0, p: p.clone(), hit }; } else hit();
  }
  function reveal() { S.step = 'reveal'; later(() => { for (const m of [...bronzeG.children]) if (m.userData.k === 'rod' || m.userData.k === 'cup') { const w = m.getWorldPosition(V()); S.loose.push({ m, v: V((rnd() - .5) * .3, .4, .3), w: V(rnd() * 6, rnd() * 6, 0) }); } cupMetal.visible = false; emit('snd', 'crack', .5); }, 700);
    later(() => { emit('say', 'reveal'); emit('snd', 'chime'); anim(2.8, k => { bronzeM.userData.u.uRaw.value = 1 - .72 * ease(k); }, () => { S.hold = true; go('hold'); emit('hold'); later(() => emit('say', 'chola'), 9000); later(() => { again.visible = true; emit('say', 'end'); }, 20000); }); }, 1500); }
  // --- every frame
  const _m = new T.Matrix4(), _q = new T.Quaternion(), hp = V(), lastHead = V(), lip = V(), cupP = V(), up = V();
  function update(dt, t) {
    for (let i = timers.length; i--;) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
    for (let i = anims.length; i--;) { const a = anims[i]; a.t += dt; const k = cl(a.t / a.dur); a.f(k); if (k >= 1) { anims.splice(i, 1); a.end?.(); } }
    F.update(dt); const s = S.step;
    if (s === 'pat') S.spinT += dt * .35;
    spinner.rotation.y += (S.spinT - spinner.rotation.y) * (1 - Math.exp(-8 * dt));
    if (S.carry) { const H = handOf(S.by); H.updateMatrixWorld(); _m.compose(V(0, -.05, -.12), _q.identity(), V(1, 1, 1)); const W = H.matrixWorld.clone().multiply(_m); const p = V(), q = new T.Quaternion(); W.decompose(p, q, V()); p.y -= F.cupTop * .5; F.G.position.lerp(p, 1 - Math.exp(-14 * dt)); F.G.quaternion.slerp(q, 1 - Math.exp(-14 * dt)); }
    // heat: the wax melts out, faster when the fire is pumped
    S.boost *= Math.exp(-.5 * dt);
    if (s === 'heat' && S.started) { const rate = .036 + .085 * S.boost; S.melt = Math.min(1, S.melt + rate * dt); M.shellM.userData.u.uHeat.value = Math.min(.85, M.shellM.userData.u.uHeat.value + dt * .25); M.shellM.userData.u.uWarm.value = Math.min(1.6, .3 + S.melt * 1.3);
      if (S.melt > .03 && S.melt < .98) { S.drip += dt * (2.5 + 30 * rate); while (S.drip > 1) { S.drip--; const d = dropS.find(x => !x.on); if (d) { d.on = true; cupWorld(d.p); d.p.x += (rnd() - .5) * .01; d.p.z += (rnd() - .5) * .01; d.v.set(0, -.2, 0); } } }
      if (S.melt >= 1) { S.step = 'melted'; for (const m of F.meshes()) m.visible = false; M.coat.visible = false; emit('say', 'lost'); emit('snd', 'chime');
        later(() => { emit('snd', 'lift'); toPose(F.G, SAND.clone().add(V(0, -.035, 0)), new T.Quaternion(), 1.8, () => { emit('snd', 'thud'); emit('station', 'pour'); go('lift', 'lift'); }, .35); }, 2600); } }
    for (let i = 0; i < DN; i++) { const d = dropS[i]; if (d.on) { d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < .3) { d.on = false; st.fire.flare(.1); burst(sparks, d.p, 3, .5, .8, .5); if (rnd() < .5) emit('snd', 'sizzle'); } } _m.makeTranslation(d.on ? d.p.x : 0, d.on ? d.p.y : -99, d.on ? d.p.z : 0); drops.setMatrixAt(i, _m); } drops.instanceMatrix.needsUpdate = true;
    // the crucible: in the coals, in your hand, tipped over the cup, or going back
    if (S.cru === 'hand' || S.cru === 'auto') {
      cupWorld(cupP); let tp, tq; const H = handOf(S.by); H.updateMatrixWorld();
      if (S.auto) { const off = V(-.07, .16, .07); tp = cupP.clone().add(off); const dir = cupP.clone().sub(tp); const yaw = Math.atan2(-dir.z, dir.x); tq = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, -1.25, 'YZX')); }
      else { _m.compose(V(0, -.07, -.33), _q.identity(), V(1, 1, 1)); const W = H.matrixWorld.clone().multiply(_m); tp = V(); tq = new T.Quaternion(); W.decompose(tp, tq, V()); }
      const k = S.auto || S.by === 'screen' ? 1 - Math.exp(-7 * dt) : 1; cru.position.lerp(tp, k); cru.quaternion.slerp(tq, k);
      // pour when it is tipped and its lip is over the cup
      up.set(0, 1, 0).applyQuaternion(cru.quaternion); const lean = V(up.x, 0, up.z); let r = 0; if (lean.length() > .05) { lean.normalize(); lip.set(0, .11, 0).applyMatrix4(cru.matrixWorld).addScaledVector(lean, .062); const dx = Math.hypot(lip.x - cupP.x, lip.z - cupP.z), dy = lip.y - cupP.y; if (up.y < .55 && dx < .11 && dy > -.01 && dy < .5 && S.step === 'pour') r = cl((.55 - up.y) / .4); }
      S.pourR += (r - S.pourR) * (1 - Math.exp(-10 * dt));
      if (S.pourR > .04 && S.step === 'pour') { S.fill = Math.min(1, S.fill + dt * .2 * S.pourR); stream.visible = true; streamU.p0.value.copy(lip); streamU.p2.value.copy(cupP); streamU.p1.value.set(lip.x * .55 + cupP.x * .45, lip.y + .01, lip.z * .55 + cupP.z * .45); streamU.uW.value = .4 + .6 * S.pourR;
        if (!bronzeG) { bronzeM = bronze(); bronzeG = F.copy(bronzeM); bronzeG.visible = false; F.G.add(bronzeG); cupMetal.material.uniforms.uK.value = 1; F.G.add(cupMetal); }
        cupMetal.visible = true; const y = F.cupBase + S.fill * (F.cupTop - .006 - F.cupBase); cupMetal.position.set(0, y, 0); cupMetal.scale.setScalar(.009 + .022 * (y - F.cupBase) / (F.cupTop - F.cupBase)); metal.material.uniforms.uK.value = 1; metal.position.y = .088 - .05 * S.fill;
        if (rnd() < dt * 40 * S.pourR) burst(sparks, cupP, 2, .9, 1.2, .6); if (rnd() < dt * 12) burst(sparks, lip, 1, .3, .3, .4); M.shellM.userData.u.uHeat.value = .25 + .3 * S.fill; }
      else stream.visible = false;
      if (S.fill >= 1 && S.step === 'pour') { S.step = 'poured'; S.auto = false; stream.visible = false; S.pourR = 0; metal.visible = false; S.cru = 'back'; tongs.visible = false; emit('say', 'girl'); emit('snd', 'chime');
        toPose(cru, CRUCIBLE.clone(), new T.Quaternion(), 1.2, () => { S.cru = 'rest'; }, .2);
        later(() => { go('cool', 'cool'); const h0 = M.shellM.userData.u.uHeat.value; anim(4.5, k => { M.shellM.userData.u.uHeat.value = h0 * (1 - k); M.shellM.userData.u.uWarm.value = Math.max(M.shellM.userData.u.uWarm.value, k); cupMetal.material.uniforms.uK.value = 1 - k; }, () => {
          emit('station', 'bench'); home(); F.G.position.set(0, .016, 0); F.G.quaternion.identity(); S.spinT = spinner.rotation.y; peg.visible = false; M.coat.visible = false; bronzeG.visible = true; hammer.visible = true; go('break', 'break'); later(() => S.step === 'break' && emit('say', 'once'), 8000); }); }, 3500); }
    } else stream.visible = false;
    stepPool(sparks, dt, 6); stepPool(dust, dt, 4);
    // the hammer: in your hand in a headset, a quick swing on a screen
    if (hammer.visible) { if (S.by !== 'screen' && hands[S.by] && S.step === 'break') { const H = hands[S.by]; H.updateMatrixWorld(); _m.compose(V(0, .02, -.16), new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)), V(1, 1, 1)); H.matrixWorld.clone().multiply(_m).decompose(hammer.position, hammer.quaternion, V());
        hp.set(0, 0, 0).applyMatrix4(hammer.matrixWorld); const sp = hp.distanceTo(lastHead) / Math.max(dt, 1e-3); lastHead.copy(hp); S.cd = Math.max(0, (S.cd || 0) - dt); if (sp > .5 && !S.cd) { const tt = touch(hp); if (tt && tt.id === 'tap') { S.cd = .5; tap(tt.point, S.by); } } }
      else if (S.swing) { const w = S.swing; w.t += dt; const k = w.t / .32, a = k < .5 ? ease(k * 2) : ease(2 - k * 2); const from = hands.screen ? hands.screen.getWorldPosition(V()) : hammerRest.p; hammer.position.lerpVectors(from, w.p.clone().add(V(0, .03, .02)), a); hammer.quaternion.setFromEuler(new T.Euler(-.3 - a * .9, .3, Math.PI / 2)); if (k >= .5 && !w.did) { w.did = true; w.hit(); } if (k >= 1) S.swing = null; }
      else if (S.step === 'break') { hammer.position.copy(hammerRest.p); hammer.quaternion.copy(hammerRest.q); } else if (S.step === 'hold') hammer.visible = false; }
    if (M) M.update(dt, p => Math.abs(p.x - BENCH.c.x) < BENCH.w / 2 - .02 && Math.abs(p.z - BENCH.c.z) < BENCH.d / 2 - .02 ? BENCH.c.y + .015 : .02);
    for (const l of S.loose) { if (l.done) continue; if (l.m.parent !== scene) { scene.attach(l.m); l.m.matrixAutoUpdate = true; } l.v.y -= 9.8 * dt; l.m.position.addScaledVector(l.v, dt); l.m.rotation.x += l.w.x * dt; if (l.m.position.y < BENCH.c.y + .01) { l.m.position.y = BENCH.c.y + .01; l.done = true; } }
    // holding the bronze
    if (S.hold && bronzeG) { const H = hands.hold || handOf(S.by); H.updateMatrixWorld(); if (bronzeG.parent !== scene) { scene.attach(bronzeG); bronzeG.matrixAutoUpdate = true; } const p = V(), q = new T.Quaternion(); H.matrixWorld.decompose(p, q, V()); const k = 1 - Math.exp(-6 * dt); bronzeG.position.lerp(p, k); bronzeG.quaternion.slerp(q, k); }
  }
  return { S, F, get M() { return M; }, get bronze() { return bronzeG; }, TT, spinner, cru, hammer, items, cores, done, again, pot, heap, ghost, stream,
    aim, touch, act, hover, recipeRay, holdStart, holdEnd, update, busy, targets, setHand(k, o) { hands[k] = o; }, spin(d) { S.spinT += d; }, undo() { if (S.step === 'shape' && F.undo()) { emit('snd', 'tick'); if (F.pieces.length < 3) done.visible = false; return true; } return false; },
    get pourLevel() { return S.pourR; }, get heatLevel() { return S.step === 'heat' ? 1 : 0; },
    // the next sensible thing, without aiming. The keyboard helper and the film both use it
    auto(kind = 'figure') {
      const s = S.step; if (busy()) return false; const wp = o => o.getWorldPosition(V());
      if (s === 'choose') return act({ id: 'core:' + kind });
      if (s === 'sheet') return act({ id: 'tray:sheet' });
      if (s === 'shape') { const R = RECIPE[S.kind]; if (S.recipe >= R.length) return act({ id: 'done' }); const [k] = R[S.recipe], [o, dir] = recipeRay(R[S.recipe++]); if (S.held !== k) act({ id: 'tray:' + k }); const h = new T.Raycaster(o, dir).intersectObjects(F.meshes(), false)[0]; if (h) act({ id: 'fig', point: h.point, object: h.object, face: h.face }); return true; }
      if (s === 'dip') return act({ id: 'slip' });
      if (s === 'pat') return act({ id: 'heap' });
      if (s === 'carry') return act({ id: 'carry' });
      if (s === 'place') return act({ id: 'grate' });
      if (s === 'heat') return act({ id: 'bellows' });
      if (s === 'lift') return act({ id: 'crucible' });
      if (s === 'pour') { S.auto = true; return true; }
      if (s === 'break') { const left = M.parts.filter(q => !q.fallen); if (!left.length) return false; const q = left[Math.floor(rnd() * left.length)], p = q.pivot.localToWorld(q.mesh.position.clone().add(q.mid)); tap(p.lerp(F.G.localToWorld(M.centre.clone()), .0), S.by); return true; }
      return false; },
  };
}
