// The fire in the hearth: glowing coals, charred logs, tongues of flame, rising embers, and the light it throws.
import * as T from 'three'; import { U, NOISE, quality } from './mats.js';
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function makeFire(at) {
  const G = new T.Group(); G.position.copy(at); const r = rnd(7), lite = quality.lite;
  // coal bed
  const coal = new T.Mesh(new T.CircleGeometry(.40, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float uT,uFire;${NOISE}void main(){float n=fb(w*9.+vec3(0.,uT*.12,0.)),m=n3(w*30.+vec3(uT*.2));float h=smoothstep(.35,.8,n*.8+m*.35)*(.55+.45*uFire);vec3 c=mix(vec3(.03,.02,.02),vec3(.9,.18,.02),h);c=mix(c,vec3(1.,.62,.2),smoothstep(.55,1.,h));gl_FragColor=vec4(c*1.6,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }));
  coal.position.y = .24; G.add(coal);
  // lumps of charcoal and three logs, black with glowing cracks
  const charM = new T.MeshStandardMaterial({ color: 0x141010, roughness: 1 }); charM.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nvW=(modelMatrix*q_).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uT,uFire;' + NOISE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat g_=smoothstep(.55,.75,fb(vW*14.+vec3(0.,uT*.1,0.)))*smoothstep(.62,.3,vW.y);totalEmissiveRadiance+=vec3(1.,.28,.04)*g_*(1.5+1.5*uFire);'); };
  const lumps = new T.InstancedMesh(new T.DodecahedronGeometry(.035, 0), charM, lite ? 30 : 60), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
  for (let i = 0; i < lumps.count; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * .36; Q.setFromEuler(E.set(r() * 6, r() * 6, r() * 6)); M.compose(new T.Vector3(Math.cos(a) * d, .25 + r() * .03, Math.sin(a) * d), Q, new T.Vector3(1 + r(), .7 + r() * .6, 1 + r() * .8)); lumps.setMatrixAt(i, M); } G.add(lumps);
  for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.CylinderGeometry(.045, .05, .62, 9), charM); l.position.set(0, .30, 0); l.rotation.set(Math.PI / 2 - .25, i * 2.1 + .3, 0); G.add(l); }
  // flames: camera-facing quads, all in one draw. Each has a seed, width and height
  const N = lite ? 9 : 16, pos = [], uv = [], cen = [], sd = [], idx = [];
  for (let i = 0; i < N; i++) { const back = i < N * .75, a = back ? Math.PI * (1 + i / (N * .75 - 1)) + (r() - .5) * .2 : Math.PI * (.15 + .7 * r()), d = back ? .14 + r() * .2 : .3 + r() * .06, c = [Math.cos(a) * d, .22, Math.sin(a) * d], w = back ? .2 + r() * .16 : .12 + r() * .06, h = back ? .45 + r() * .4 : .16 + r() * .1, s = r() * 50, b = pos.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(...c); uv.push(u, v); cen.push(...c); sd.push(s, w, h); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); fg.setAttribute('aS', new T.Float32BufferAttribute(sd, 3)); fg.setIndex(idx);
  const flames = new T.Mesh(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: 'attribute vec3 aS;varying vec2 vU;varying float vS;uniform float uFire;void main(){vU=uv;vS=aS.x;vec4 m=modelViewMatrix*vec4(position,1.);m.xy+=(uv-vec2(.5,0.))*vec2(aS.y,aS.z*(.8+.15*min(uFire,2.)));gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec2 vU;varying float vS;uniform float uT,uFire;${NOISE}void main(){float x=(vU.x-.5)*2.,y=vU.y;float n=fb(vec3(x*1.3,y*1.6-uT*1.7,vS))-.5,m=n3(vec3(x*3.,y*3.-uT*3.1,vS+4.))-.5;
      float wdt=(1.-y*.85)*(1.+n*.9);float s=smoothstep(1.,.15,abs(x+n*.5*y)/max(wdt,.01))*smoothstep(1.,.25,y+n*.7+m*.3)*smoothstep(0.,.12,y);float k=s*(.7+.6*m);
      vec3 c=mix(vec3(.55,.06,0.),vec3(1.,.42,.06),smoothstep(.1,.5,k));c=mix(c,vec3(1.,.85,.5),smoothstep(.55,.95,k));gl_FragColor=vec4(c*k*1.1*(.8+.15*min(uFire,2.)),1.);
      #include <colorspace_fragment>
      }` }));
  flames.frustumCulled = false; flames.renderOrder = 5; G.add(flames);
  // embers that rise, sway and die. All their motion is worked out on the graphics card from a seed
  const EN = lite ? 70 : 160, ep = new Float32Array(EN * 3); for (let i = 0; i < EN; i++) ep.set([r(), r(), r()], i * 3);
  const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.BufferAttribute(ep, 3));
  const embers = new T.Points(eg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, uPx: { value: 800 } },
    vertexShader: 'uniform float uT,uPx,uFire;varying float a;void main(){vec3 s=position;float life=2.2+s.y*2.5,k=fract(uT/life+s.x*7.13);vec3 p=vec3((s.x-.5)*.5,.3+k*(1.4+s.z),(s.z-.5)*.5);p.x+=sin(uT*1.3+s.y*20.)*.12*k;p.z+=cos(uT*1.1+s.x*17.)*.12*k;a=(1.-k)*smoothstep(0.,.08,k)*(.5+.5*uFire);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPx*.012/-m.z;}',
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.5,.12)*smoothstep(.5,0.,d)*a*1.6,1.);\n#include <colorspace_fragment>\n}' }));
  embers.frustumCulled = false; G.add(embers);
  // a glow around the flames, for the eye
  const halo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 vU;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(0.,.5,0.,1.);m.xy+=(uv-.5)*vec2(2.2,2.);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 vU;uniform float uFire;void main(){float d=length((vU-.5)*vec2(1.,1.2));gl_FragColor=vec4(vec3(1.,.38,.08)*pow(max(0.,1.-d*2.),2.)*.12*min(uFire,1.6),1.);\n#include <colorspace_fragment>\n}' }));
  halo.frustumCulled = false; halo.renderOrder = 4; G.add(halo);
  const light = new T.PointLight(0xff8a3a, 5, 14, 1.5); light.position.set(0, 1.55, .45); G.add(light);
  const low = new T.PointLight(0xff5a1a, 2.2, 3, 2); low.position.set(0, .35, .3); G.add(low);
  let boost = 0;
  return { G, light, embers, flames, coal,
    flare(k = .5) { boost = Math.min(1.6, boost + k); },
    update(dt, t, base = 1) { boost *= Math.exp(-1.6 * dt); const f = base + boost; U.uFire.value = f; const fl = 1 + .12 * Math.sin(t * 13.1) + .08 * Math.sin(t * 29.7 + 1) + .06 * Math.sin(t * 5.3); const fc = Math.min(f, 1.5); light.intensity = 3.4 * fc * fl; low.intensity = .45 * fc * fl;  },
    px(v) { embers.material.uniforms.uPx.value = v; } };
}
