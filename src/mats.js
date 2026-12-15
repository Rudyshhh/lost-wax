// Materials: warm wax, wet clay slip, the coarse clay mould, bronze, and the yard (earth, wood, brick, thatch).
// All texture comes from one small 3D noise texture made here, so nothing is loaded.
import * as T from 'three';
export const quality = { lite: false };
export const U = { uT: { value: 0 }, uFire: { value: 1 }, uFireP: { value: new T.Vector3(1.9, .75, -2.0) } };
let tex3 = null;
function noiseTex() {
  if (tex3) return tex3; const RES = 64, R = (n, s) => { const a = new Float32Array(n * n * n); for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return a; };
  const L = [[8, R(8, 11), .5], [16, R(16, 23), .3], [32, R(32, 47), .2]], sm = f => f * f * (3 - 2 * f), d = new Uint8Array(RES ** 3 * 2);
  const axis = L.map(([n]) => Array.from({ length: RES }, (_, i) => { const x = i / RES * n, k = Math.floor(x); return [k % n, (k + 1) % n, sm(x - k)]; }));
  for (let z = 0, o = 0; z < RES; z++) for (let y = 0; y < RES; y++) for (let x = 0; x < RES; x++, o += 2) {
    let v = 0, v0 = 0; for (let l = 0; l < 3; l++) { const [n, a, w] = L[l], [x0, x1, fx] = axis[l][x], [y0, y1, fy] = axis[l][y], [z0, z1, fz] = axis[l][z], g = (i, j, k) => a[(k * n + j) * n + i], m = (p, q, f) => p + (q - p) * f;
      const q = m(m(m(g(x0, y0, z0), g(x1, y0, z0), fx), m(g(x0, y1, z0), g(x1, y1, z0), fx), fy), m(m(g(x0, y0, z1), g(x1, y0, z1), fx), m(g(x0, y1, z1), g(x1, y1, z1), fx), fy), fz); v += q * w; if (!l) v0 = q; }
    d[o] = v0 * 255; d[o + 1] = v * 255; }
  const t = new T.Data3DTexture(d, RES, RES, RES); t.format = T.RGFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return tex3 = t;
}
U.uN = { value: noiseTex() };
export const NOISE = 'uniform highp sampler3D uN;float n3(vec3 p){return texture(uN,p/8.).r;}float fb(vec3 p){return texture(uN,p/8.).g;}';
// adds world and object position varyings to a built-in material, and lets a caller rewrite parts of its fragment shader
function hook(m, uniforms, frag, { vert = '', head = '' } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vOp;' + head).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvOp=transformed;vec4 wq_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq_=instanceMatrix*wq_;\n#endif\nvWp=(modelMatrix*wq_).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vOp;uniform float uT,uFire;uniform vec3 uFireP;' + NOISE + head);
    for (const [k, v] of Object.entries(frag)) s.fragmentShader = s.fragmentShader.replace(k, k + '\n' + v);
  };
  m.customProgramCacheKey = () => m.name + (quality.lite ? 'L' : 'F'); return m;
}
// warm wax: soft, a little see-through. The fire light seems to sink into it and glow back out
export function wax(color = 0xc29048) {
  const m = new T.MeshStandardMaterial({ color, roughness: .5, metalness: 0 }); m.name = 'wax';
  return hook(m, {}, {
    '#include <color_fragment>': 'float wn=fb(vOp*90.);diffuseColor.rgb*=.86+.26*wn;',
    '#include <roughnessmap_fragment>': 'roughnessFactor=.32+.3*n3(vOp*260.);',
    '#include <lights_fragment_end>': `{vec3 V_=normalize(vViewPosition);float fr=1.-max(dot(normal,V_),0.);vec3 L_=normalize((viewMatrix*vec4(uFireP-vWp,0.)).xyz);float back=pow(max(dot(-L_,V_),0.),2.);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.62,.32)*(.12+.45*fr*fr+.4*back)*min(uFire,1.5);reflectedLight.directDiffuse*=.8;}`,
  });
}
// the first coat: fine clay slip, wet and smooth. It sits a hair outside the wax
export function slip() {
  const m = new T.MeshStandardMaterial({ color: 0x8a7866, roughness: .38 }); m.name = 'slip'; m.userData.u = { uInf: { value: .0028 }, uDry: { value: 0 } };
  return hook(m, m.userData.u, {
    '#include <color_fragment>': 'diffuseColor.rgb*=mix(.82+.3*fb(vOp*70.),1.15,uDry*.5);',
    '#include <roughnessmap_fragment>': 'roughnessFactor=mix(.35,.95,uDry);',
  }, { vert: 'transformed+=objectNormal*uInf;', head: 'uniform float uInf,uDry;' });
}
// the outer mould: coarse clay with husk in it. Patches show only where clay has been patted on.
// It glows when it is in the fire, and cracks along the lines where it will break.
export const PATS = 40, SEEDS = 16;
export function shell() {
  const u = { uPat: { value: Array.from({ length: PATS }, () => new T.Vector4(0, 0, 0, 0)) }, uFull: { value: 0 }, uHeat: { value: 0 }, uCrack: { value: 0 }, uSeed: { value: Array.from({ length: SEEDS }, () => new T.Vector3(0, 1, 0)) }, uC: { value: new T.Vector3() }, uCut: { value: 9 }, uWarm: { value: 0 } };
  const m = new T.MeshStandardMaterial({ color: 0x9c6a46, roughness: .95, side: T.DoubleSide, shadowSide: T.BackSide }); m.name = 'shell'; m.userData.u = u;
  return hook(m, u, {
    '#include <clipping_planes_fragment>': `if(vOp.y>uCut)discard;float cov=uFull;if(cov<.5){float ed=.75+.5*fb(vOp*30.);for(int i=0;i<${PATS};i++){vec4 p=uPat[i];if(p.w>0.&&distance(vOp,p.xyz)<p.w*ed){cov=1.;break;}}}if(cov<.5)discard;
      vec3 dd=normalize(vOp-uC);float a1=-2.,a2=-2.;for(int i=0;i<${SEEDS};i++){float d=dot(dd,uSeed[i]);if(d>a1){a2=a1;a1=d;}else if(d>a2)a2=d;}float crk=1.-smoothstep(.0,.012+.02*fb(vOp*40.),a1-a2);`,
    '#include <color_fragment>': `float cn=fb(vOp*55.);vec3 cc=mix(vec3(.30,.18,.11),vec3(.47,.31,.20),cn);cc=mix(cc,vec3(.62,.52,.38),step(.86,n3(vOp*900.))*.5);cc*=1.-.3*min(uWarm,1.)-.25*max(uWarm-1.,0.);if(!gl_FrontFacing)cc=vec3(.07,.055,.05);
      cc*=1.-.9*crk*uCrack;diffuseColor.rgb=cc;`,
    '#include <lights_fragment_end>': 'reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.10,.09,.10);',
    '#include <emissivemap_fragment>': 'totalEmissiveRadiance+=vec3(1.,.24,.04)*uHeat*uHeat*(.25+.9*fb(vOp*24.+vec3(0.,uT*.15,0.)))*1.1+vec3(1.,.4,.1)*crk*uCrack*uHeat*3.;',
  }, { head: 'uniform vec4 uPat[' + PATS + '];uniform float uFull,uHeat,uCrack,uCut,uWarm;uniform vec3 uSeed[' + SEEDS + '];uniform vec3 uC;' });
}
// bronze: polished where it stands out, the rough grey-brown of casting in the hollows
export function bronze() {
  const m = new T.MeshStandardMaterial({ color: 0xc8904c, metalness: 1, roughness: .3, envMapIntensity: 1.2 }); m.name = 'bronze'; m.userData.u = { uRaw: { value: 1 }, uHot: { value: 0 } };
  return hook(m, m.userData.u, {
    '#include <color_fragment>': 'float bn=fb(vOp*60.),bf=n3(vOp*300.);diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.3*bn),vec3(.30,.24,.18),uRaw*smoothstep(.45,.75,bn+.2*bf));',
    '#include <roughnessmap_fragment>': 'roughnessFactor=mix(.24+.22*bf,.85,uRaw*.8);',
    '#include <emissivemap_fragment>': 'totalEmissiveRadiance+=vec3(1.,.38,.1)*uHot*2.;',
  }, { head: 'uniform float uRaw,uHot;' });
}
// a plain surface with a bit of grain, for wood, brick, plaster, earth
export function rough(color, { scale = 8, k = .35, rough: r = .9, metal = 0, emissive = 0, flecks = 0, name = 'rough' } = {}) {
  const m = quality.lite ? new T.MeshLambertMaterial({ color, emissive }) : new T.MeshStandardMaterial({ color, roughness: r, metalness: metal, emissive }); m.name = name + scale + k + flecks;
  return hook(m, {}, { '#include <color_fragment>': `diffuseColor.rgb*=${(1 - k).toFixed(3)}+${(2 * k).toFixed(3)}*fb(vWp*${scale.toFixed(2)})${flecks ? `*(1.-${flecks.toFixed(2)}*step(.8,n3(vWp*${(scale * 9).toFixed(1)})))` : ''};` });
}
// wood with grain running along its local y
export function wood(color = 0x6a4428) {
  const m = quality.lite ? new T.MeshLambertMaterial({ color }) : new T.MeshStandardMaterial({ color, roughness: .8 }); m.name = 'wood';
  return hook(m, {}, { '#include <color_fragment>': 'float g=fb(vec3(vOp.x*40.,vOp.y*2.,vOp.z*40.));diffuseColor.rgb*=.7+.6*g*(.8+.2*sin(g*60.));' });
}
// packed earth: darker and ashy near the hearth
export function earth() {
  const m = quality.lite ? new T.MeshLambertMaterial({ color: 0x5a4030 }) : new T.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 }); m.name = 'earth';
  return hook(m, {}, { '#include <color_fragment>': 'float e=fb(vWp*1.3),f=n3(vWp*14.);vec3 c=mix(vec3(.62,.46,.34),vec3(.9,.72,.55),e)*(.8+.35*f);float ash=smoothstep(1.7,.5,distance(vWp.xz,uFireP.xz));c=mix(c,vec3(.32,.31,.30)*(.7+.5*f),ash*.8);diffuseColor.rgb*=c;' });
}
// a soft round glow, for sprites
let glowT = null;
export function glowMap() { if (glowT) return glowT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.25, 'rgba(255,255,255,.45)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); glowT = new T.CanvasTexture(c); return glowT; }
