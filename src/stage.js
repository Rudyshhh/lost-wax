// The casting yard at night: sky, ground, a thatched shed over the work bench, a mud wall, the hearth, the sand bed, and the lights.
import * as T from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, quality, rough, wood, earth, glowMap } from './mats.js'; import { makeFire } from './fire.js'; import { BENCH, HEARTH, SAND, BELLOWS, GRATE } from './plan.js';
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const L = (p, n = 28) => new T.LatheGeometry(p.map(([a, b]) => new T.Vector2(a, b)), n);
export function makeStage({ lite = false, keep = false, shadows = true } = {}) {
  quality.lite = lite;
  const rd = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: keep }); rd.toneMapping = T.ACESFilmicToneMapping; rd.toneMappingExposure = 1.15;
  const sh = shadows && !lite; rd.shadowMap.enabled = sh; rd.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), r = rnd(5); scene.fog = new T.FogExp2(0x0a1020, .045);
  const add = (g, m, x = 0, y = 0, z = 0, o = {}) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); if (o.ry) k.rotation.y = o.ry; if (o.rx) k.rotation.x = o.rx; if (o.rz) k.rotation.z = o.rz; k.castShadow = !!o.cast && sh; k.receiveShadow = sh; scene.add(k); return k; };
  // night sky: deep blue, a band of faint stars, a half moon low over the wall
  const moonDir = new T.Vector3(-.55, .42, -.72).normalize();
  const sky = new T.Mesh(new T.SphereGeometry(90, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uM: { value: moonDir } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 uM;float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){vec3 d=normalize(v);float y=d.y;vec3 c=mix(vec3(.05,.06,.10),vec3(.012,.018,.04),smoothstep(-.05,.6,y));c+=vec3(.10,.05,.03)*smoothstep(.25,-.02,y)*.5;
    vec3 q=floor(d*260.);float s=h(q);float st=step(.9965,s)*smoothstep(.0,.25,y)*(.5+.5*fract(s*91.));vec3 f=fract(d*260.)-.5;c+=vec3(.85,.88,1.)*st*smoothstep(.5,.0,length(f))*1.4;
    float m=dot(d,uM);c+=vec3(.75,.78,.85)*smoothstep(.9994,.9997,m)*(step(.0,dot(cross(d,uM),vec3(0.,1.,0.)))*.8+.2)*2.;c+=vec3(.10,.12,.18)*pow(max(m,0.),60.)*.6;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); scene.add(sky);
  // ground, and low hills and trees as dark shapes all round
  add(new T.CircleGeometry(40, 64).rotateX(-Math.PI / 2), earth());
  { const p = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.283, h = 1.5 + 1.2 * Math.sin(a * 3 + 1) + .8 * Math.sin(a * 7) + r() * .3; p.push([Math.cos(a) * 36, -.5, Math.sin(a) * 36], [Math.cos(a) * 36, h, Math.sin(a) * 36]); } const g = new T.BufferGeometry(), pos = [], ix = []; p.forEach(q => pos.push(...q)); for (let i = 0; i < 64; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x05070c, side: T.DoubleSide }))); }
  { const leaves = [], trunks = []; for (const [x, z, s] of [[-6, -9, 1.3], [-9, -3, 1.1], [7.5, -8, 1.4], [10, 1, 1.0], [-8, 6, 1.2], [4, 9, 1.1], [-2.5, -12, 1.5]]) { trunks.push(new T.CylinderGeometry(.12 * s, .2 * s, 3 * s, 7).translate(x, 1.5 * s, z)); for (let i = 0; i < 9; i++) leaves.push(new T.IcosahedronGeometry((1 + r() * .8) * s, 1).translate(x + (r() - .5) * 2.6 * s, (3 + r() * 1.8) * s, z + (r() - .5) * 2.6 * s)); }
    scene.add(new T.Mesh(mergeGeometries(leaves), new T.MeshLambertMaterial({ color: 0x0c140c })), new T.Mesh(mergeGeometries(trunks), new T.MeshLambertMaterial({ color: 0x120d0a }))); }
  // a mud wall round the yard, lime-washed long ago
  const plaster = rough(0x8a7462, { scale: 3, k: .3 }), mud = rough(0x6e5440, { scale: 5, k: .35 });
  { const segs = []; for (let i = 0; i < 22; i++) { const a = -2.6 + i * .2; if (i > 15) continue; const x = 1 + Math.cos(a) * 5.2, z = -.6 + Math.sin(a) * 5.2; segs.push(new T.BoxGeometry(1.08, 1.5 + (i % 3) * .05, .3).rotateY(-a - Math.PI / 2).translate(x, .75, z)); } add(mergeGeometries(segs), plaster, 0, 0, 0, { cast: true }); }
  // the shed: four posts and a sloping thatch roof over the bench
  const post = wood(0x4a3220), thatch = rough(0x6b5530, { scale: 14, k: .45, name: 'thatch' });
  for (const [x, z] of [[-1.05, -1.05], [1.05, -1.05], [-1.05, .55], [1.05, .55]]) add(new T.CylinderGeometry(.05, .06, z < 0 ? 2.25 : 2.0, 8), post, x, (z < 0 ? 2.25 : 2.0) / 2, z, { cast: true });
  { const g = new T.BoxGeometry(2.6, .1, 2.1, 1, 1, 1); const roof = add(g, thatch, 0, 2.18, -.25, { cast: true }); roof.rotation.x = .14; }
  // the back wall of the shed with a shelf of finished moulds and pots
  add(new T.BoxGeometry(2.3, 1.7, .18), mud, 0, .85, -1.2, { cast: true });
  add(new T.BoxGeometry(1.9, .04, .22), post, 0, 1.3, -1.02, { cast: true });
  { const pot = rough(0x8c4a2a, { scale: 20, k: .3 }); const potG = L([[0, 0], [.05, 0], [.08, .05], [.085, .1], [.06, .15], [.045, .17], [.055, .185], [0, .185]], 18); for (const [x, s] of [[-.75, 1], [-.55, .8], [.6, 1.1], [.82, .9]]) { const k = add(potG, pot, x, 1.32, -1.02, { cast: true }); k.scale.setScalar(s); }
    const lump = rough(0x6a4a34, { scale: 30, k: .4 }); for (const x of [-.25, -.08, .12, .3]) { const k = add(new T.IcosahedronGeometry(.06, 2), lump, x, 1.37, -1.02, { cast: true }); k.scale.set(1, 1.3 + r() * .4, 1); } }
  // the work bench: a thick plank on two legs, a low stool, and a lantern hanging from the roof
  const plank = wood(0x5c4632);
  add(new T.BoxGeometry(BENCH.w, .06, BENCH.d), plank, BENCH.c.x, BENCH.c.y - .03, BENCH.c.z, { cast: true });
  for (const x of [-.5, .5]) add(new T.BoxGeometry(.08, BENCH.c.y - .06, BENCH.d - .06), plank, x, (BENCH.c.y - .06) / 2, BENCH.c.z, { cast: true });
  const lantern = new T.Group(); { const m = rough(0x2a2522, { scale: 30, k: .2, rough: .6, metal: .4 }); lantern.add(new T.Mesh(new T.CylinderGeometry(.06, .07, .02, 12), m), new T.Mesh(new T.CylinderGeometry(.002, .002, .55, 4).translate(0, .28, 0), m)); const glass = new T.Mesh(new T.CylinderGeometry(.045, .055, .12, 12).translate(0, -.07, 0), new T.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: .55 })); lantern.add(glass); const g = new T.Sprite(new T.SpriteMaterial({ map: glowMap(), color: 0xffa040, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .7 })); g.scale.setScalar(.5); g.position.y = -.07; lantern.add(g); }
  lantern.position.set(-.34, 1.68, -.62); scene.add(lantern);
  const lamp = new T.SpotLight(0xffd2a0, 2.8, 4, .9, .7, 1.4); lamp.position.set(-.34, 1.6, -.62); lamp.target.position.set(0, .78, -.5); scene.add(lamp, lamp.target);
  if (sh) { lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .02; lamp.shadow.camera.near = .3; lamp.shadow.camera.far = 3; }
  // the hearth: a ring of fired bricks with an iron grate, the sand bed, and the bellows
  const brick = rough(0x7a3a24, { scale: 9, k: .4, flecks: .3, name: 'brick' }), iron = rough(0x2c2826, { scale: 20, k: .3, rough: .6, metal: .6, name: 'iron' });
  { const g = []; for (let row = 0; row < 5; row++) for (let i = 0; i < 16; i++) { const a = (i + (row % 2) * .5) / 16 * 6.283; g.push(new T.BoxGeometry(.2, .095, .12).rotateY(-a - Math.PI / 2).translate(Math.cos(a) * .5, .05 + row * .1, Math.sin(a) * .5)); } add(mergeGeometries(g), brick, HEARTH.x, 0, HEARTH.z, { cast: true }); }
  { const g = []; for (let i = -3; i <= 3; i++) g.push(new T.CylinderGeometry(.008, .008, .9, 5).rotateZ(Math.PI / 2).translate(0, 0, i * .085)); g.push(new T.TorusGeometry(.42, .01, 5, 32).rotateX(Math.PI / 2)); add(mergeGeometries(g), iron, GRATE.x, GRATE.y - .1, GRATE.z, {}); }
  const sand = rough(0x8c7454, { scale: 22, k: .35, name: 'sand' });
  add(new T.BoxGeometry(.6, SAND.y - .02, .5), brick, SAND.x, (SAND.y - .02) / 2, SAND.z, { cast: true }); add(new T.BoxGeometry(.54, .04, .44), sand, SAND.x, SAND.y - .01, SAND.z, {});
  { const B = new T.Group(), leather = rough(0x5a3a22, { scale: 25, k: .3, rough: .7, name: 'leather' }); const bag = new T.Mesh(new T.SphereGeometry(.13, 16, 10).scale(1, .45, .8), leather); const nozzle = new T.Mesh(new T.CylinderGeometry(.012, .02, .36, 8).rotateZ(Math.PI / 2).translate(.3, 0, 0), iron); const stand = new T.Mesh(new T.BoxGeometry(.3, BELLOWS.y - .05, .3).translate(0, -(BELLOWS.y - .05) / 2 - .05, 0), brick); const bw = wood(0x6a4a2c); const top = new T.Mesh(new T.BoxGeometry(.3, .012, .2).translate(0, .05, 0), bw), bot = new T.Mesh(new T.BoxGeometry(.3, .012, .2).translate(0, -.05, 0), bw), hd = new T.Mesh(new T.CylinderGeometry(.01, .01, .14, 6).rotateZ(Math.PI / 2).translate(-.2, .056, 0), bw); bag.add(top); B.add(bag, nozzle, stand, bot, hd); B.position.copy(BELLOWS); B.rotation.y = -.75; scene.add(B); B.userData.bag = bag; scene.userData.bellows = B; }
  // firewood, a water pot, broken old moulds on the ground
  { const logs = []; for (let i = 0; i < 14; i++) logs.push(new T.CylinderGeometry(.04 + r() * .02, .05, .7 + r() * .3, 7).rotateZ(Math.PI / 2).rotateY(.3 + (r() - .5) * .2).translate(3.0 + (r() - .5) * .1, .05 + Math.floor(i / 5) * .09, -2.6 + (i % 5) * .1)); add(mergeGeometries(logs), wood(0x5a3c26), 0, 0, 0, { cast: true });
    const pot = rough(0x7c3e22, { scale: 14, k: .3 }); add(L([[0, 0], [.1, 0], [.17, .12], [.18, .22], [.13, .33], [.1, .36], [.12, .38], [0, .38]], 20), pot, 1.0, 0, -.95, { cast: true });
    const frag = rough(0x5a3a2a, { scale: 30, k: .5 }); for (let i = 0; i < 12; i++) { const k = add(new T.IcosahedronGeometry(.03 + r() * .03, 0), frag, 1.4 + r() * 1.2, .01, -.9 - r() * .5, {}); k.scale.y = .4; k.rotation.set(r(), r(), r()); } }
  // moonlight and the night sky's fill
  const moon = new T.DirectionalLight(0x8fa6d8, .8); moon.position.copy(moonDir).multiplyScalar(20); scene.add(moon);
  const hemi = new T.HemisphereLight(0x3a4a70, 0x2a1a10, .7); scene.add(hemi);
  const fire = makeFire(HEARTH); scene.add(fire.G);
  // what metal sees: a dark yard, the orange fire to one side, the lantern above
  const pm = new T.PMREMGenerator(rd), es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(10, 16, 8), new T.MeshBasicMaterial({ color: 0x0a0f1a, side: T.BackSide })));
  const blob = (c, x, y, z, s) => { const m = new T.Mesh(new T.SphereGeometry(s, 16, 8), new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); es.add(m); };
  blob(0xff6a1a, 6, .5, -5, 2.4); blob(0xffc070, -2, 7, -3, 1.2); blob(0x3a2a20, 0, -8, 0, 6); blob(0x26324a, -6, 3, 5, 3);
  const env = pm.fromScene(es, .03).texture; scene.environment = env; scene.environmentIntensity = .25;
  return { rd, scene, fire, lamp, lantern, moon, hemi, sky, env, shadows: sh,
    update(dt, t, heat = 1) { U.uT.value = t; fire.update(dt, t, heat); const f = 1 + .04 * Math.sin(t * 9.3) + .03 * Math.sin(t * 23.1); lamp.intensity = 2.8 * f; } };
}
