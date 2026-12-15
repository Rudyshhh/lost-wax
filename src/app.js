// LOST WAX: the page. Mouse, finger, keyboard, controllers and hands all end up in the same few workshop calls.
import * as T from 'three'; import { makeStage } from './stage.js'; import { makeWork, RECIPE } from './work.js'; import { makeSound } from './sound.js'; import { TEXT, STEPS } from './words.js'; import { STATION, HEARTH, VIEW } from './plan.js';
const $ = s => document.querySelector(s), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
await Promise.all([document.fonts.load('40px Fell'), document.fonts.load('40px Alegreya')]);
const lite = /OculusBrowser|Quest|Pico|Wolvic|Android|iPhone|iPad/i.test(navigator.userAgent) || location.search.includes('lite');
const st = makeStage({ lite }), rd = st.rd, scene = st.scene, cam = new T.PerspectiveCamera(50, innerWidth / innerHeight, .02, 120), rig = new T.Group(), snd = makeSound(); rig.add(cam); scene.add(rig);
$('#view').append(rd.domElement); rd.xr.enabled = true; rd.xr.setFramebufferScaleFactor(lite ? .8 : 1); rd.xr.setFoveation(1);
const touchUI = matchMedia('(pointer:coarse)').matches;
const W = makeWork(st, (type, a, b) => on(type, a, b));
// a hand in front of the screen camera, for carrying things; and a place to hold the bronze up
const screenHand = new T.Object3D(); screenHand.position.set(.2, -.08, -.42); cam.add(screenHand); W.setHand('screen', screenHand);
const holdSpot = new T.Object3D(), holdIn = new T.Object3D(); holdSpot.position.set(0, -.015, -.34); holdIn.position.set(0, -.12, 0); holdSpot.add(holdIn); cam.add(holdSpot); const holdTurn = { y: 0, x: .15, v: .4 };
const size = () => { if (rd.xr.isPresenting) return; rd.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 1.5)); rd.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); st.fire.px(innerHeight * rd.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360))); }; addEventListener('resize', size); size();

// --- words: on screen in the corner, in a headset on a board in the yard
const panC = document.createElement('canvas'); panC.width = 1024; panC.height = 420; const panT = new T.CanvasTexture(panC); panT.colorSpace = T.SRGBColorSpace;
const pan = new T.Mesh(new T.PlaneGeometry(.9, .37), new T.MeshBasicMaterial({ map: panT, transparent: true, fog: false, toneMapped: false })); pan.visible = false; scene.add(pan);
const wrap = (g, t, w) => { const L = []; let l = ''; for (const x of t.split(' ')) { if (l && g.measureText(l + ' ' + x).width > w) { L.push(l); l = x; } else l = l ? l + ' ' + x : x; } L.push(l); return L; };
let lastKey = '', vrOn = false;
function say(k) {
  const tx = TEXT[k]; if (!tx) return; lastKey = k; const [n, title, text] = tx; const g = panC.getContext('2d'); g.clearRect(0, 0, 1024, 420); g.font = '40px Alegreya'; const lines = wrap(g, text, 930), H = (title ? 104 : 40) + lines.length * 52 + 30;
  g.fillStyle = 'rgba(22,12,6,.86)'; g.beginPath(); g.roundRect(4, 416 - H, 1016, H, 18); g.fill(); g.fillStyle = '#ffb45c'; g.font = '72px Fell'; if (title) g.fillText(title, 44, 416 - H + 80); g.fillStyle = '#fbe9d0'; g.font = '40px Alegreya'; lines.forEach((l, i) => g.fillText(l, 46, 416 - H + (title ? 136 : 66) + i * 52)); panT.needsUpdate = true;
  $('#cap b').textContent = title; $('#cap span').textContent = text; $('#cap').classList.remove('on'); void $('#cap').offsetWidth; $('#cap').classList.add('on');
  if (title && STEPS.includes(title)) document.querySelectorAll('#steps li').forEach((li, i) => { li.classList.toggle('now', i === n); li.classList.toggle('past', i < n); });
}
const HINT = { choose: ['Click a clay core.', 'Tap a clay core.'], sheet: ['Click the wax sheet in the tray, or the core.', 'Tap the wax sheet in the tray.'], shape: ['Click a piece in the tray, then click the figure to press it on. Drag to turn it. Z takes the last piece off.', 'Tap a piece, then tap the figure. Drag to turn it.'],
  dip: ['Click the pot of slip.', 'Tap the pot of slip.'], pat: ['Click the mould to pat on clay, all round.', 'Tap the mould to pat on clay.'], carry: ['Click the mould to pick it up.', 'Tap the mould.'], place: ['Click the fire.', 'Tap the fire.'], heat: ['Click the bellows to pump them.', 'Tap the bellows.'],
  lift: ['Click the crucible in the fire.', 'Tap the crucible.'], pour: ['Press and hold on the mould to pour.', 'Press and hold on the mould.'], break: ['Click the mould to tap it with the hammer.', 'Tap the mould.'], hold: ['Drag to turn your bronze.', 'Drag to turn it.'] };
const hint = s => { const h = HINT[s]; $('#hint').textContent = h ? h[touchUI ? 1 : 0] + '  (Space does it for you.)' : ''; $('#hint').classList.toggle('on', !!h && !vrOn); };
// --- what the workshop tells us
let station = 'bench', fade = 0, fadeTo = 0, moveTo = null;
function on(type, a, b) {
  if (type === 'say') say(a);
  else if (type === 'snd') snd.play(a, b);
  else if (type === 'step') { hint(a); $('#undo').hidden = a !== 'shape'; $('#again').hidden = true; if (a === 'hold') setTimeout(() => { $('#again').hidden = vrOn; }, 20000); }
  else if (type === 'station') { station = a; if (vrOn) { fadeTo = 1; moveTo = a; } }
  else if (type === 'hold') { if (vrOn) { const h = hands.find(h => h.i === W.S.by) || hands.find(h => h.src?.handedness === 'right') || hands[0]; W.setHand('hold', h.holdAt); } else W.setHand('hold', holdIn); }
  else if (type === 'again') { if (rd.xr.getSession()) rd.xr.getSession().end().then(() => location.reload()); else location.reload(); }
}
// --- hands and controllers
const fadeBall = new T.Mesh(new T.SphereGeometry(.3, 16, 8), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, side: T.BackSide, depthTest: false, fog: false })); fadeBall.renderOrder = 99; fadeBall.visible = false; cam.add(fadeBall);
const handMat = new T.MeshStandardMaterial({ color: 0x8a5a3a, roughness: .6, emissive: 0x1a0c04 });
const hands = [0, 1].map(i => {
  const ray = rd.xr.getController(i), grip = rd.xr.getControllerGrip(i), hand = rd.xr.getHand(i); rig.add(ray, grip, hand);
  const pad = new T.Mesh(new T.CapsuleGeometry(.022, .07, 4, 10).rotateX(Math.PI / 2), handMat); pad.visible = false; grip.add(pad);
  const J = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), handMat, 25); J.frustumCulled = false; J.visible = false; hand.add(J);
  const lineG = new T.BufferGeometry().setFromPoints([V(), V(0, 0, -1)]), line = new T.Line(lineG, new T.LineBasicMaterial({ color: 0xffc070, transparent: true, opacity: .7 })); line.visible = false; ray.add(line);
  const dot = new T.Mesh(new T.SphereGeometry(.006, 10, 8), new T.MeshBasicMaterial({ color: 0xffd090, depthTest: false })); dot.renderOrder = 30; dot.visible = false; scene.add(dot);
  const holdAt = new T.Object3D(); holdAt.position.set(0, .03, -.06); grip.add(holdAt);
  const h = { i, ray, grip, hand, pad, J, line, dot, holdAt, src: null, down: false, hit: null, undoWas: false, stick: false };
  ray.addEventListener('connected', e => { h.src = e.data; pad.visible = !e.data.hand; W.setHand(i, e.data.hand ? (hand.joints?.['wrist'] || grip) : grip); }); ray.addEventListener('disconnected', () => { h.src = null; pad.visible = J.visible = line.visible = dot.visible = false; });
  const start = () => { snd.init(); h.down = true; const p = where(h), t = W.touch(p), g = t || W.aim(...rayOf(h), 4); if (!g) return; buzz(h); if (g.id === 'pour') W.holdStart(g, i); else W.act(g, i); };
  ray.addEventListener('selectstart', start); ray.addEventListener('squeezestart', start); const end = () => { h.down = false; W.holdEnd(); }; ray.addEventListener('selectend', end); ray.addEventListener('squeezeend', end); return h;
});
const buzz = (h, v = .5, ms = 35) => h?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms);
const where = h => h.src?.hand ? (h.hand.joints?.['index-finger-tip'] || h.ray).getWorldPosition(V()) : h.grip.getWorldPosition(V()).add(V(0, 0, -.04).applyQuaternion(h.grip.getWorldQuaternion(new T.Quaternion())));
const rayOf = h => [h.ray.getWorldPosition(V()), V(0, 0, -1).applyQuaternion(h.ray.getWorldQuaternion(new T.Quaternion()))];
function placeRig(name) { const s = STATION[name]; rig.position.copy(s.p); rig.rotation.y = -s.yaw; const head = cam.position.clone(); head.y = 0; head.applyAxisAngle(V(0, 1, 0), -s.yaw); rig.position.sub(head);
  const off = V(-.4, 1.5, -1.0).applyAxisAngle(V(0, 1, 0), -s.yaw); pan.position.copy(s.p).add(off); pan.lookAt(s.p.x, 1.55, s.p.z); }
// --- mouse, finger, keyboard
const el = rd.domElement, ptr = new Map(), rc = new T.Raycaster(); let moved = 0, look = { yaw: 0, pitch: 0 }, holding = false;
const aimAt = e => { rc.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); return rc.ray; };
el.addEventListener('pointerdown', e => { snd.init(); ptr.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch {} moved = 0; const r = aimAt(e), g = W.aim(r.origin, r.direction, 8); if (g?.id === 'pour') { W.holdStart(g, 'screen'); holding = true; } });
el.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); const s = W.S.step;
  if (p) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6 && !holding) { if (s === 'shape' || s === 'pat' || s === 'sheet') W.spin(dx * .012); else if (s === 'hold') { holdTurn.y += dx * .012; holdTurn.x = cl(holdTurn.x + dy * .008, -1, 1.2); holdTurn.v = 0; } else { look.yaw = cl(look.yaw - dx * .003, -.9, .9); look.pitch = cl(look.pitch - dy * .003, -.5, .5); } } ptr.set(e.pointerId, [e.clientX, e.clientY]); }
  else if (!touchUI) { const r = aimAt(e), g = W.aim(r.origin, r.direction, 8), label = W.hover(g); el.style.cursor = g ? 'pointer' : (s === 'shape' || s === 'pat' || s === 'hold' ? 'grab' : 'default'); $('#tip').textContent = label; $('#tip').style.transform = `translate(${e.clientX + 16}px,${e.clientY + 12}px)`; $('#tip').classList.toggle('on', !!label); } });
el.addEventListener('pointerup', e => { if (!ptr.delete(e.pointerId)) return; if (holding) { W.holdEnd(); holding = false; return; } if (moved > 6) return; const r = aimAt(e), g = W.aim(r.origin, r.direction, 8); if (touchUI && W.S.step === 'shape' && W.S.held && g?.id === 'fig') W.hover(g); W.act(g, 'screen'); });
el.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); if (holding) { W.holdEnd(); holding = false; } });
addEventListener('keydown', e => { if ($('#about').open || !document.body.classList.contains('in')) return; snd.init(); if (e.target.closest?.('button')) return;
  if (/^(Space|Enter)$/.test(e.code) && !e.repeat) { e.preventDefault(); W.S.by = 'screen'; W.auto(); } if (e.code === 'ArrowLeft') W.spin(-.3); if (e.code === 'ArrowRight') W.spin(.3); if (/^(KeyZ|Backspace)$/.test(e.code)) W.undo(); });
$('#go').onclick = () => { snd.init(); document.body.classList.add('in'); say('choose'); hint('choose'); };
$('#undo').onclick = () => W.undo(); $('#again').onclick = () => location.reload();
$('#snd').onclick = () => { snd.init(); const o = snd.toggle(); $('#snd').textContent = o ? 'Sound on' : 'Sound off'; $('#snd').setAttribute('aria-pressed', o); };
$('#info').onclick = () => $('#about').showModal(); $('#about').onclick = e => { if (e.target.id === 'about' || e.target.dataset.x !== undefined) $('#about').close(); };
const vr = $('#vr'); navigator.xr?.isSessionSupported('immersive-vr').then(ok => { if (ok) { vr.hidden = false; $('#novr').hidden = true; } }).catch(() => {});
vr.onclick = async () => { snd.init(); const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] }); rd.xr.setReferenceSpaceType('local-floor'); await rd.xr.setSession(s); vrOn = true; document.body.classList.add('in', 'vr'); cam.position.set(0, 0, 0); cam.quaternion.identity(); placeRig(station); pan.visible = true; say(lastKey || 'choose'); hint('');
  s.addEventListener('end', () => { vrOn = false; document.body.classList.remove('vr'); pan.visible = false; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); if (W.S.hold) W.setHand('hold', holdIn); size(); hint(W.S.step); }); };

// --- every frame
const eye = STATION.bench.eye.clone(), lookAt = STATION.bench.look.clone(); let last = 0, now = 0, slow = 0;
function flat(dt) {
  if (window.__cam) { const c = window.__cam; cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.fov = c[6] || 50; cam.updateProjectionMatrix(); return; }
  const s = (station === 'bench' && VIEW[W.S.step]) || STATION[station], k = 1 - Math.exp(-2.2 * dt), tall = innerWidth < innerHeight; const e = s.eye.clone(); if (tall) e.add(V(0, .12, .28)); eye.lerp(e, k); lookAt.lerp(s.look, k);
  rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); cam.position.copy(eye); cam.lookAt(lookAt); cam.rotateY(look.yaw); cam.rotateX(look.pitch); if (!ptr.size) { look.yaw *= Math.exp(-.6 * dt); look.pitch *= Math.exp(-.6 * dt); }
  const f = (W.S.step === 'hold' ? 46 : s.fov) * (tall ? 1.35 : 1); if (Math.abs(cam.fov - f) > .01) { cam.fov += (f - cam.fov) * k; cam.updateProjectionMatrix(); }
  holdTurn.v += (.4 - holdTurn.v) * dt * .3; holdTurn.y += holdTurn.v * dt; holdSpot.rotation.set(holdTurn.x, holdTurn.y, 0, 'XYZ');
}
function xr(dt) {
  if (fadeTo || fade > 0) { fade = cl(fade + (fadeTo ? 1 : -1) * dt * 2.5); fadeBall.visible = fade > 0; fadeBall.material.opacity = fade; if (fade >= 1 && moveTo) { placeRig(moveTo); moveTo = null; fadeTo = 0; } }
  for (const h of hands) { if (!h.src) continue; const gp = h.src.gamepad;
    if (gp && !h.src.hand) { const ax = gp.axes[2] ?? 0; if (Math.abs(ax) > .3 && (W.S.step === 'shape' || W.S.step === 'pat')) W.spin(ax * dt * 2.2); const b = !!gp.buttons[5]?.pressed; if (b && !h.undoWas) W.undo(); h.undoWas = b; }
    if (h.src.hand) { const js = Object.values(h.hand.joints || {}); h.J.visible = js.length > 0; const M = new T.Matrix4(); js.slice(0, 25).forEach((j, i) => h.J.setMatrixAt(i, M.compose(j.position, j.quaternion, V().setScalar(j.jointRadius || .008)))); h.J.instanceMatrix.needsUpdate = true; }
    const g = W.aim(...rayOf(h), 4); h.line.visible = true; h.line.scale.z = g ? g.distance : 1.2; h.dot.visible = !!g; if (g) h.dot.position.copy(g.point); h.hit = g; if (g && h.src.handedness !== 'left') W.hover(g); else if (!g && h.src.handedness !== 'left') W.hover(null);
  }
}
function loop(ms) { const t = ms / 1000, dt = cl(t - last, .001, .05); last = t; now += dt; vrOn = rd.xr.isPresenting; vrOn ? xr(dt) : flat(dt);
  W.update(dt, now); st.update(dt, now);
  const head = cam.getWorldPosition(V()), d = Math.hypot(head.x - HEARTH.x, head.z - HEARTH.z), lvl = cl(1.5 / (d + .3), 0, 1.4) * (W.S.step === 'heat' ? 1.3 : 1); snd.fire(lvl); snd.tick(dt, lvl); snd.pour(W.pourLevel);
  rd.render(scene, cam);
  if (!vrOn) { if (dt > .034) { if (++slow > 90) { slow = 0; rd.setPixelRatio(Math.max(.6, rd.getPixelRatio() * .85)); } } else slow = Math.max(0, slow - .5); } }
rd.setAnimationLoop(loop); document.body.classList.add('ready');
window.__w = { W, st, RECIPE, RC: T.Raycaster, rig, cam, hands, rd, say, get station() { return station; }, set station(v) { on('station', v); }, get now() { return now; }, get fade() { return fade; } };
