/* 숲: 나무(가까이 / 중간 / 먼 그림판), 바위, 들꽃, 흩날리는 꽃잎 */
import * as THREE from '../lib/three.module.js';
import { U, std, NOISE } from './mat.js'; import { V2, V2G } from './gfx.js'; import * as L from './load.js'; import { bin } from './model.js'; import { loadProps, prop, OF } from './props.js';
const FARD = { coral: 60, stump: 90, log: 110, icespike: 120, crystal: 120, driftwood: 100, snowman: 110, snowlump: 80 };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P0 = new THREE.Vector3(), S0 = new THREE.Vector3();
const SWAY = `vec3 sway(vec3 wp,vec3 o,float h,float k,float ph){vec2 w=uWind.xy;float g=vf0(o.xz*.02-w*uTime*.5);float t=uTime;float a=(sin(t*.9+o.x*.3)*.35+.65)*g*uWind.z;wp.xz+=w*a*h*h*.0032;
wp+=k*uWind.z*vec3(sin(t*2.1+ph*6.28+wp.y),.6*sin(t*2.7+ph*9.4),cos(t*1.9+ph*12.5+wp.x))*(.010+.038*g);return wp;}`;
const VF0 = `float h120(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vf0(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h120(i),h120(i+vec2(1,0)),f.x),mix(h120(i+vec2(0,1)),h120(i+vec2(1,1)),f.x),f.y);}`;
const FADE = `varying float vFd;float ign2(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
/* 가까운 나무 재질 */
function barkMat(t, o, lod) {
  return std({ map: t.bc, normalMap: t.bn, roughness: .95, normalScale: new THREE.Vector2(1.5, 1.5) }, { still: 1, see: 1, key: 'bark' + lod, uni: { uMoss: { value: new THREE.Color(...(o.moss || [.07, .09, .025])) }, uMk: { value: o.mossK ?? .9 }, uBt: { value: new THREE.Color(...(o.bark || [.55, .5, .48])) } }, far: 'mix(landTex().r,1.,clamp((vHg-1.)*.18,0.,1.))',
    vPars: `attribute vec4 aC;attribute float aFd;centroid varying vec4 vA;varying float vHg;varying vec3 vGn;${VF0}${SWAY}${FADE}`, vNor: '', vPos: `vA=aC;`, vEnd: 'vHg=position.y*instanceMatrix[1][1];',
    fPars: `centroid varying vec4 vA;varying float vHg;uniform vec3 uMoss,uBt;uniform float uMk;${FADE}`,
    fMap: `#include <map_fragment>
{float d=ign2(gl_FragCoord.xy);if(vFd>0.?d>vFd:d<1.+vFd)discard;diffuseColor.rgb*=uBt*(.75+.5*vn(vW.xz*3.+vW.y*2.))*vA.r;vec3 gn=inverseTransformDirection(normalize(vNormal),viewMatrix);float ms=smoothstep(.15,.95,gn.y*.55+vn(vW.xz*2.3+vW.yy*1.7)*.75+smoothstep(1.4,0.,vHg)*.5-.25)*uMk*(1.-vA.g*.7);diffuseColor.rgb=mix(diffuseColor.rgb,uMoss*(.6+.9*vn(vW.xz*31.+vW.yy*27.)),ms);}`,
    fLit: 'irradiance*=vA.r;', after: s => patchSway(s, 0) });
}
function patchSway(s, leaf) {
  s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;vec3 oW=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
#else
vec3 oW=modelMatrix[3].xyz;
#endif
vec3 wP=(modelMatrix*mvPosition).xyz;wP=sway(wP,oW,max(0.,wP.y-oW.y),${leaf ? 'aC.g' : 'aC.g*.35'},aC.b);vFd=aFd;
mvPosition=viewMatrix*vec4(wP,1.);gl_Position=projectionMatrix*mvPosition;`).replace('#include <worldpos_vertex>', '#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)||NUM_SPOT_LIGHT_COORDS>0\nvec4 worldPosition=vec4(wP,1.);\n#endif\nvec4 wP4=vec4(wP,1.);').replace('vW=worldPosition.xyz;', 'vW=wP;');
}
function leafMat(t, o, lod) {
  const c = o.leaf || {}; return std({ map: t.lc, normalMap: t.ln, normalScale: new THREE.Vector2(.75, .75), roughness: .72, side: THREE.DoubleSide, alphaTest: .42, alphaToCoverage: true }, { see: 1, key: 'leaf' + lod, uni: { uLt: { value: new THREE.Color(...(c.tint || [1, 1, 1])) }, uLi: { value: new THREE.Color(...(c.inner || [.75, .55, .62])) } }, trans: new THREE.Vector4(...(c.trans || [1, .8, .86, 3])), far: 'mix(landTex().r,1.,clamp((vHg-1.5)*.22,0.,1.))',
    vPars: `attribute vec4 aC;attribute float aFd;centroid varying vec4 vA;varying float vHg;${VF0}${SWAY}${FADE}`, vPos: 'vA=aC;', vEnd: 'vHg=position.y*instanceMatrix[1][1];',
    fPars: `centroid varying vec4 vA;varying float vHg;uniform vec3 uLt,uLi;${FADE}`,
    fMap: `{float d=ign2(gl_FragCoord.xy);if(vFd>0.?d>vFd:d<1.+vFd)discard;vec4 k=texture2D(map,vMapUv);vec2 px=vMapUv*1024.;vec2 dx=dFdx(px),dy=dFdy(px);float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));k.a*=1.+mip*.28;diffuseColor*=k;diffuseColor.rgb*=uLt*(.9+.2*vA.b);diffuseColor.rgb*=mix(uLi,vec3(1.),vA.r);}`,
    fLit: 'irradiance*=mix(.42,1.,vA.r);radiance*=.35;reflectedLight.directDiffuse*=mix(.55,1.,vA.r);', trK: 'trK=mix(.3,1.,vA.r);',
    after: s => { patchSway(s, 1); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;\nmat3 tbn=getTangentFrame(-vViewPosition,normal,vNormalMapUv);'); } });
}
function depthMat(t) {
  const m = new THREE.MeshDepthMaterial({ map: t || null, alphaTest: t ? .6 : 0, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.uTime, uWind: U.uWind }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aC;uniform float uTime;uniform vec4 uWind;${VF0}${SWAY}`).replace('#include <project_vertex>', `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);vec3 oW=instanceMatrix[3].xyz;vec3 wP=sway(mvPosition.xyz,oW,max(0.,mvPosition.y-oW.y),aC.g*${t ? '1.' : '.35'},aC.b);mvPosition=viewMatrix*vec4(wP,1.);gl_Position=projectionMatrix*mvPosition;`).replace('#include <worldpos_vertex>', ''); }; m.customProgramCacheKey = () => 'dl' + (t ? 1 : 0); return m;
}
/* 먼 나무 그림판을 그 자리에서 찍어 만든다 */
const NV = 8;
function bake(g, parts, meta, t, o) {
  const T = 256, r = g.r, hi = meta.hi, lo = meta.lo, R = Math.max(hi[0], hi[2], -lo[0], -lo[2]) * 1.04, H = hi[1] * 1.03, cy = H / 2 - .2, half = Math.max(R, H / 2 + .1), rt = () => new THREE.WebGLRenderTarget(T * NV, T, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }), a = L.mine(rt()), b = L.mine(rt());
  const vs = `attribute vec4 aC;varying vec2 vT;varying vec3 vN;centroid varying vec4 vA;varying float vY;void main(){vT=uv;vN=normal;vA=aC;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, c = o.leaf || {}, u = { m: { value: t.lc }, bk: { value: t.bc }, bt: { value: new THREE.Color(...(o.bark || [.55, .5, .48])) }, lt: { value: new THREE.Color(...(c.tint || [1, 1, 1])) }, li: { value: new THREE.Color(...(c.inner || [.75, .55, .62])) } };
  const fs = (leaf, nor) => `uniform sampler2D m,bk;uniform vec3 bt,lt,li;varying vec2 vT;varying vec3 vN;centroid varying vec4 vA;varying float vY;void main(){${leaf ? 'vec4 k=texture2D(m,vT);if(k.a<.4)discard;k.rgb*=lt*mix(li,vec3(1.),vA.r);' : 'vec4 k=texture2D(bk,vT);k.rgb*=bt*vA.r;'}${nor ? `gl_FragColor=vec4(normalize(vN)*.5+.5,${leaf ? 'vA.r' : '.0'});` : 'gl_FragColor=vec4(sqrt(k.rgb),1.);'}}`;
  const sc = new THREE.Scene(), ms = [0, 1].map(n => [0, 1].map(l => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs(l, n), uniforms: u, side: l ? THREE.DoubleSide : THREE.FrontSide }))), mb = new THREE.Mesh(parts.bark0), ml = new THREE.Mesh(parts.leaf0); sc.add(mb, ml); mb.frustumCulled = ml.frustumCulled = false;
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, .1, 200), old = r.getRenderTarget(), cc = new THREE.Color(), ca = r.getClearAlpha(); r.getClearColor(cc); const ac = r.autoClear; r.autoClear = false;
  /* 빈 곳은 투명한 검정. 그릴 때 덮인 만큼으로 나누면 가장자리가 검게 물들지 않는다 */
  [a, b].forEach((q, n) => { r.setRenderTarget(q); r.setClearColor(0, 0); q.viewport.set(0, 0, T * NV, T); q.scissorTest = false; r.setRenderTarget(q); r.clear(); mb.material = ms[n][0]; ml.material = ms[n][1]; for (let i = 0; i < NV; i++) { const an = i / NV * Math.PI * 2; cam.position.set(Math.cos(an) * 60, cy + 7, Math.sin(an) * 60); cam.lookAt(0, cy, 0); cam.updateMatrixWorld(); q.viewport.set(i * T, 0, T, T); q.scissor.set(i * T, 0, T, T); q.scissorTest = true; r.setRenderTarget(q); r.render(sc, cam); } });
  r.setRenderTarget(old); r.setClearColor(cc, ca); r.autoClear = ac; ms.flat().forEach(m => m.dispose()); return { a: a.texture, b: b.texture, half, cy };
}
function impMat(im, o) {
  const c = o.leaf || {}; return std({ roughness: .9, alphaTest: .4, alphaToCoverage: true }, { key: 'imp', uni: { tA: { value: im.a }, tB: { value: im.b }, uIm: { value: new THREE.Vector2(im.half, im.cy) } }, trans: new THREE.Vector4(...(c.trans || [1, .8, .86, 3])), far: 'mix(landTex().r,1.,clamp((vHg-1.5)*.22,0.,1.))',
    vPars: `attribute vec4 aT;attribute float aS,aFd;uniform vec2 uIm;varying vec2 vT;varying vec3 vRt;varying float vHg;vec3 gP,gN;${FADE}`,
    vNor: `{vec3 o=aT.xyz;vec3 d=cameraPosition-o;vFd=aFd;vec2 e=normalize(d.xz);vec3 rt=vec3(e.y,0.,-e.x);float an=atan(e.y,e.x)+aT.w;float k=floor(mod(an/6.2831853*${NV}.+.5,${NV}.));vec2 q=position.xy;vec3 up=normalize(vec3(-e.x*.10,1.,-e.y*.10));gP=o+(rt*q.x*uIm.x+up*(q.y*uIm.x+uIm.y))*aS*step(.001,abs(vFd));vT=vec2((k+.004+(q.x*.5+.5)*.992)/${NV}.,q.y*.5+.5);vHg=(q.y*uIm.x+uIm.y)*aS;gN=vec3(e.x,.3,e.y);vRt=vec3(cos(aT.w),sin(aT.w),0.);}objectNormal=gN;`,
    vPos: 'transformed=gP;', fPars: `uniform sampler2D tA,tB;varying vec2 vT;varying vec3 vRt;varying float vHg;vec4 im;${FADE}`,
    fMap: `{float d=ign2(gl_FragCoord.xy);if(vFd>0.?d>vFd:d<1.+vFd)discard;vec4 k=texture2D(tA,vT);im=texture2D(tB,vT);{float cv=max(k.a,.05);im=clamp(im/cv,0.,1.);k.rgb=clamp(k.rgb/cv,0.,1.);}vec2 px=vT*vec2(2048.,256.);vec2 dx=dFdx(px),dy=dFdy(px);k.a*=1.+max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))))*.22;diffuseColor.rgb=k.rgb*k.rgb;diffuseColor.a=k.a;}`,
    fNor: `{vec3 n=normalize(im.rgb*2.-1.);n=vec3(n.x*vRt.x+n.z*vRt.y,n.y,-n.x*vRt.y+n.z*vRt.x);normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`, fLit: 'irradiance*=mix(.45,1.,im.a);radiance*=.3;reflectedLight.directDiffuse*=mix(.55,1.,im.a);', trK: 'trK=im.a;' });
}
export class Flora {
  constructor(g, land) { this.g = g; this.land = land; this.grp = new THREE.Group(); g.scene.add(this.grp); this.sp = {}; }
  async trees(list, spec) {
    const g = this.g, k = g.q.tree, D0 = 22 * k, D1 = 58 * k; this.D0 = D0; this.D1 = D1; const by = {}; for (const t of list) (by[t[0]] ||= []).push(t); this.all = [];
    await Promise.all(Object.entries(by).map(async ([n, ts]) => {
      const o = spec[n];
      const [m, lc, ln, bc, bn] = await Promise.all([bin(`tree/${o.geo || n}.bin`), L.tex(`tree/${o.lt}_c.webp`, { srgb: 1, aniso: 4 }), L.tex(`tree/${o.lt}_n.jpg`, { aniso: 2 }), L.tex(`tree/${o.bt || 'bark'}_c.webp`, { srgb: 1, rep: 1 }), L.tex(`tree/${o.bt || 'bark'}_n.jpg`, { rep: 1 })]), t = { lc, ln, bc, bn }, p = m.parts, cap = [Math.min(ts.length, o.cap || 90), Math.min(ts.length, o.cap ? 420 : 420)];
      const im = (ge, ma, c, sh) => { const x = new THREE.InstancedMesh(ge, ma, c); x.count = 0; x.frustumCulled = false; x.receiveShadow = !sh; x.castShadow = !!sh; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (!sh) { x.geometry = ge.clone(); x.geometry.setAttribute('aFd', new THREE.InstancedBufferAttribute(new Float32Array(c), 1).setUsage(THREE.DynamicDrawUsage)); } this.grp.add(x); return x; };
      const s = this.sp[n] = { o, near: D0 * (o.near || 1), ts: ts.map(t => { M4.compose(P0.set(t[1], t[2], t[3]), Q.setFromAxisAngle(UP, t[5]), S0.setScalar(t[4])); return { x: t[1], y: t[2], z: t[3], s: t[4], r: m.meta.hi[1] * t[4] * .62, h: m.meta.hi[1] * t[4], m: M4.toArray(), q: -1, p: -1, f: 1 }; }), l: [[im(p.bark0, barkMat(t, o, 0), cap[0]), im(p.leaf0, leafMat(t, o, 0), cap[0])], [im(p.bark1, barkMat(t, o, 1), cap[1]), im(p.leaf1, leafMat(t, o, 1), cap[1])]] };
      const sh = [im(p.bark1, barkMat(t, o, 1), 260, 1), im(p.leaf1, new THREE.MeshBasicMaterial(), 260, 1)]; sh[0].customDepthMaterial = depthMat(); sh[1].customDepthMaterial = depthMat(lc); s.sh = sh; for (const x of sh) { x.n = 0; x.onBeforeShadow = () => { x.count = x.n; }; x.onAfterShadow = () => { x.count = 0; }; }
      const I = bake(g, p, m.meta, t, o), q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(12), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(ts.flatMap(t => [t[1], t[2], t[3], t[5]])), 4)); q.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(ts.map(t => t[4])), 1)); q.setAttribute('aFd', new THREE.InstancedBufferAttribute(new Float32Array(ts.length), 1).setUsage(THREE.DynamicDrawUsage)); q.instanceCount = ts.length;
      const me = new THREE.Mesh(q, impMat(I, o)); me.frustumCulled = false; this.grp.add(me); s.im = me; s.I = I;
    }));
  }
  async rocks(list, o) {
    const m = await bin('tree/rocks.bin'), tc = await L.texArray(o.tex.map(t => `land/${t}_c.webp`), 512, true).then(L.mine), tn = await L.texArray(o.tex.map(t => `land/${t}_n.jpg`), 512, false).then(L.mine);
    const mat = std({ roughness: .9 }, { still: 1, see: 3, key: 'rock', uni: { tC: { value: tc }, tN: { value: tn }, uMs: { value: new THREE.Vector4(...(o.top || [.35, 1, 1, 1])) } }, vPars: 'attribute vec4 aC;centroid varying vec4 vA;varying vec3 vWn;', vPos: 'vA=aC;', vEnd: '\n#ifdef USE_INSTANCING\nvWn=normalize(mat3(instanceMatrix)*objectNormal);\n#else\nvWn=objectNormal;\n#endif\n',
      fPars: `uniform mediump sampler2DArray tC,tN;uniform vec4 uMs;centroid varying vec4 vA;varying vec3 vWn;vec3 lN;float lH;void tri(int l,float s,vec3 g,out vec3 c,out vec3 n,out float h){vec3 a=pow(abs(g),vec3(5.));a/=a.x+a.y+a.z;vec3 q=vW*s;vec3 x=texture(tN,vec3(q.zy,l)).rgb,y=texture(tN,vec3(q.xz,l)).rgb,z=texture(tN,vec3(q.xy,l)).rgb;c=texture(tC,vec3(q.zy,l)).rgb*a.x+texture(tC,vec3(q.xz,l)).rgb*a.y+texture(tC,vec3(q.xy,l)).rgb*a.z;n=vec3(0.,x.y-.5,x.x-.5)*a.x+vec3(y.x-.5,0.,y.y-.5)*a.y+vec3(z.x-.5,z.y-.5,0.)*a.z;h=x.z*a.x+y.z*a.y+z.z*a.z;}`,
      fMap: `{vec3 g=normalize(vWn),c,n,c2,n2;float h,h2;tri(0,.42,g,c,n,h);tri(1,.5,g,c2,n2,h2);float w=smoothstep(uMs.x,uMs.x+.45,g.y*.8+(vn(vW.xz*1.7+vW.y)-.5)*.7+(vA.g-.5)*.5+(h2-h)*.25);c=mix(c,c2,w);n=mix(n,n2,w);lH=mix(h,h2,w);c*=mix(.45,1.08,vA.r)*(.8+.4*vA.g);float wt=landTex().b;c*=mix(1.,.6,wt);diffuseColor.rgb*=c;lN=normalize(g+n*2.4);}`, fNor: 'normal=normalize((viewMatrix*vec4(lN,0.)).xyz);', fRough: 'roughnessFactor=mix(.92,.35,landTex().b*.7);', fLit: 'irradiance*=vA.r;radiance*=vA.r;' });
    this.rm = mat; const n = 6, by = Array.from({ length: n }, () => []); list.forEach(r => by[r[0] % n].push(r)); this.rk = by.map((rs, i) => {
      const g = m.parts['s' + i], x = new THREE.InstancedMesh(g, mat, Math.max(1, rs.length)); g.computeBoundingSphere(); const R = g.boundingSphere.radius + g.boundingSphere.center.length(); x.count = 0; x.castShadow = x.receiveShadow = true; x.frustumCulled = false; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.onBeforeShadow = () => { x.count = x.ns; }; x.onAfterShadow = () => { x.count = x.nv; }; x.nv = x.ns = 0; this.grp.add(x);
      return { x, ts: rs.map((r, j) => ({ x: r[1], y: r[2], z: r[3], r: R * r[4] * 1.15, m: M4.compose(P0.set(r[1], r[2], r[3]), Q.setFromEuler(new THREE.Euler((j * .37 % .3) - .15, r[5], (j * .71 % .3) - .15)), S0.set(r[4], r[4] * (.8 + (j * .39 % .35)), r[4])).toArray() })) };
    });
  }
  /* 수박, 조개, 그루터기, 얼음 기둥처럼 사냥터마다 놓이는 것 */
  async scatter(list) {
    const by = {}; for (const t of list) (by[t[0]] ||= []).push(t); await loadProps(...new Set(Object.keys(by).map(k => OF[k]))); this.dc = [];
    for (const [n, ts] of Object.entries(by)) { const o = prop(n), L_ = ts.map(t => { M4.compose(P0.set(t[1], t[2], t[3]), Q.setFromAxisAngle(UP, t[5]), S0.setScalar(t[4])); return { x: t[1], y: t[2], z: t[3], r: 1.4 * t[4], m: M4.toArray() }; }); const ms = o.children.map(c => { const x = new THREE.InstancedMesh(c.geometry, c.material, ts.length); x.count = 0; x.frustumCulled = false; x.castShadow = x.receiveShadow = true; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.userData.keep = 1; this.grp.add(x); return x; }); this.dc.push({ ts: L_, ms, far: FARD[n] || 55 }); }
  }
  /* 들꽃: 진짜 꽃잎이 달린 작은 모형을 풀 사이에 심는다 */
  flowers(kinds) {
    const land = this.land, geo = (np, seed) => { const p = [], c = [], id = []; let n = 0; const add = (P, C, I) => { P.forEach(q => p.push(...q)); C.forEach(q => c.push(...q)); I.forEach(i => id.push(i + n)); n += P.length; }; add([[-.02, 0, 0], [.02, 0, 0], [-.014, .5, 0], [.014, .5, 0], [-.01, 1, 0], [.01, 1, 0]], [[0, 0], [0, 0], [0, .5], [0, .5], [0, 1], [0, 1]], [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5]); for (let i = 0; i < np; i++) { const a = i / np * 6.283, ca = Math.cos(a), sa = Math.sin(a), w = Math.min(.42, 1.5 / np), q = (r, s, y) => [ca * r - sa * s, 1 + y, sa * r + ca * s]; add([q(.05, 0, 0), q(.55, w, .16), q(.55, -w, .16), q(1, w * .55, .1), q(1, -w * .55, .1), q(.6, 0, .08)], [[1, 0], [1, .55], [1, .55], [1, 1], [1, 1], [1, .5]], [0, 5, 1, 0, 2, 5, 1, 5, 3, 5, 4, 3, 5, 2, 4]); } const k = 6; const C = [[0, 1.10, 0]], CC = [[2, 1]]; for (let i = 0; i < k; i++) { const a = i / k * 6.283; C.push([Math.cos(a) * .17, 1.02, Math.sin(a) * .17]); CC.push([2, 0]); } const ix = []; for (let i = 0; i < k; i++) ix.push(0, 1 + (i + 1) % k, 1 + i); add(C, CC, ix); return { p, c, id }; };
    this.fl = kinds.map((K, ki) => {
      const g = new THREE.InstancedBufferGeometry(), q = geo(K.petals || 5), N = Math.round((K.n || 520) * Math.min(1, this.g.q.grass + .2)), S = 44; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q.p.length), 3)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(q.c), 2)); g.setIndex(q.id); const I = new Float32Array(N * 3); let s = 77 + ki * 991; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < N * 3; i++) I[i] = R(); g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 3)); g.instanceCount = N;
      const m = std({ roughness: .6, side: THREE.DoubleSide }, { still: 1, key: 'flower', uni: { tM: land.mask, uHgt: U.uHgt, uK: { value: new THREE.Vector4(K.h || .3, K.r || .035, S, K.th ?? .55) }, uKs: { value: ki * 13.7 + 3 }, uA: { value: new THREE.Color(...K.a) }, uB: { value: new THREE.Color(...K.b) }, uC: { value: new THREE.Color(...(K.c || [.7, .45, .03])) }, uCc: { value: new THREE.Vector3() } }, trans: new THREE.Vector4(1, 1, 1, 3),
        vPars: `attribute vec2 aF;attribute vec3 aI;uniform sampler2D tM,uHgt;uniform vec4 uK;uniform float uKs;varying vec3 vF;vec3 gP,gN;${NOISE}`, vNor: `{vec2 cc=floor(cameraPosition.xz/uK.z+.5);vec2 c=(aI.xy-.5)*uK.z;c+=uK.z*floor((cameraPosition.xz-c)/uK.z+.5);vec2 uv=(c-uRect.xy)*uRect.z;float gh=textureLod(uHgt,uv,0.).r;vec3 mk=textureLod(tM,uv,0.).rgb;float cl=vf(c*.21+uKs);float D=distance(cameraPosition.xz,c);
float k=step(uK.w,cl+aI.z*.22-.1)*step(.38,mk.b)*smoothstep(uK.z*.5,uK.z*.40,D);float r1=h12(c*5.3),a=r1*6.28;float H=uK.x*(.6+.7*aI.z)*k,R=uK.y*(.75+.5*r1)*k*(1.+D*.022);vec2 w=uWind.xy*(vf(c*.055-uWind.xy*uTime*.62)*1.3-.3)*uWind.z*.20*H*position.y;
vec3 q=position;vec3 hp=vec3(q.x,0.,q.z);float cs=cos(a),sn=sin(a);hp.xz=mat2(cs,sn,-sn,cs)*hp.xz;vec3 tl=normalize(vec3((r1-.5)*.9,1.,(h12(c+9.)-.5)*.9));vec3 X=normalize(cross(tl,vec3(0.,0.,1.))),Z=cross(X,tl);vec3 o;if(aF.x<.5){o=vec3(q.x*uK.y*1.6*k,q.y*H,0.);o.xz=mat2(cs,sn,-sn,cs)*o.xz;gN=vec3(-sn,.6,cs);}else{o=vec3(0.,H,0.)+(X*hp.x+Z*hp.z+tl*(q.y-1.))*R;gN=normalize(tl+(X*hp.x+Z*hp.z)*.5);}o.xz+=w;gP=vec3(c.x,gh,c.y)+o;if(dot(gN,cameraPosition-gP)<0.)gN=-gN;vF=vec3(aF,r1);}objectNormal=(vec4(gN,0.)*modelMatrix).xyz;`, vPos: 'transformed=gP;',
        fPars: 'uniform vec3 uA,uB,uC;varying vec3 vF;', fMap: '{vec3 c=vF.x<.5?mix(vec3(.03,.07,.015),vec3(.10,.17,.04),vF.y):vF.x<1.5?mix(uA,uB,smoothstep(.1,.9,vF.y))*(.85+.3*vF.z):uC*(.6+.5*vF.y);diffuseColor.rgb=c;}', trK: 'trK=vF.x;', fLit: 'irradiance*=vF.x<.5?vF.y:1.;' });
      const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; this.grp.add(me); return me;
    });
  }
  /* 흩날리는 꽃잎 / 단풍잎 / 눈 */
  drift(o) {
    const N = Math.round((o.n || 900) * this.g.q.fx), g = new THREE.InstancedBufferGeometry(), sn = o.snow; const v = sn ? [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]] : [[0, -1, 0], [.62, -.1, .16], [.45, .8, .1], [0, .62, -.05], [-.45, .8, .1], [-.62, -.1, .16]]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v.flat()), 3)); g.setIndex(sn ? [0, 1, 2, 0, 2, 3] : [0, 1, 3, 1, 2, 3, 0, 3, 5, 5, 3, 4]); const I = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) I[i] = Math.random(); g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); g.instanceCount = N;
    const m = this.dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { ...U, ...V2, uCol: { value: new THREE.Color(...(o.a || [.95, .72, .80])) }, uCo2: { value: new THREE.Color(...(o.b || [1, .9, .93])) }, uB: { value: new THREE.Vector4(o.box || 26, o.top || 13, o.size || .016, o.fall || .8) }, uEn: { value: new THREE.Color(...(o.env || [.5, .55, .65])) } },
      vertexShader: `uniform float uTime;uniform vec4 uWind,uB,uRect;uniform sampler2D uHgt;attribute vec4 aI;varying vec3 vW;varying vec3 vN;varying vec4 vI;varying vec2 vQ;void main(){float t=uTime;vec3 B=vec3(uB.x,uB.y,uB.x);vec3 p=aI.xyz*B;p.y-=t*uB.w*(.7+.6*aI.w);p.xz+=uWind.xy*uWind.z*t*(.9+.5*aI.x)+vec2(sin(t*.9+aI.w*40.),cos(t*.7+aI.y*37.))*.7;vec3 c=cameraPosition;vec3 o=vec3(c.x,c.y+uB.y*.12,c.z);p=o+mod(p-o+B*.5,B)-B*.5;float gh=textureLod(uHgt,(p.xz-uRect.xy)*uRect.z,0.).r;
vec3 q=position*uB.z*(.75+.5*aI.y);${sn ? 'vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vN=vec3(0.,1.,0.);vec3 w=p+R*q.x+Y*q.y;' : 'float a=t*(2.+3.*aI.x)+aI.z*50.,b=t*(1.6+2.*aI.y)+aI.x*50.;mat3 A=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),-sin(b),0.,sin(b),cos(b));vec3 w=p+A*q;vN=A*vec3(0.,0.,1.);'}
if(p.y<gh)w=c-vec3(0.,900.,0.);vW=w;vI=aI;vQ=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `${V2G}uniform vec3 uSunDir,uSunCol,uCol,uCo2,uEn;uniform sampler2D uLand;uniform vec4 uRect,uB;varying vec3 vW,vN;varying vec4 vI;varying vec2 vQ;void main(){float z=linZ(texture2D(tDepth,gl_FragCoord.xy/uRes).x),d=1./gl_FragCoord.w;if(d>z)discard;float s=mix(texture2D(uLand,(vW.xz-uRect.xy)*uRect.z).r,1.,.35);vec3 c=mix(uCol,uCo2,vI.y);float n=abs(dot(normalize(vN),uSunDir));vec3 V=normalize(vW-cameraPosition);float b=pow(max(dot(V,uSunDir),0.),4.);
${sn ? 'float a=smoothstep(1.,.2,length(vQ));vec3 r=c*(uEn+uSunCol*s*(.10+b*.5));' : 'float a=1.;vec3 r=c*(uEn+uSunCol*s*(n*.22+.06+b*.35));'}a*=smoothstep(uB.x*.5,uB.x*.30,d)*smoothstep(.5,1.4,d)*min(1.,9./d);gl_FragColor=vec4(r,a);}` });
    const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.layers.set(1); me.renderOrder = 50; this.grp.add(me); return me;
  }
  update(cam) {
    const c = cam.position, pm = this._pm ||= new THREE.Matrix4(), fr = this._fr ||= new THREE.Frustum(), sp = this._sp ||= new THREE.Sphere(), sf = this.g.q.far + 12, sd = U.uSunDir.value; fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.st = [0, 0, 0];
    if (this.dc) for (const s of this.dc) { let k = 0; const F = s.far * (.5 + .5 * Math.min(1, this.g.q.tree)); for (const t of s.ts) { const d = Math.hypot(t.x - c.x, t.y - c.y, t.z - c.z); if (d > F) continue; sp.center.set(t.x, t.y + .4, t.z); sp.radius = t.r + (d < 26 ? 2.5 : 0); if (!fr.intersectsSphere(sp)) continue; for (const x of s.ms) x.instanceMatrix.array.set(t.m, k * 16); k++; } for (const x of s.ms) { x.count = k; x.instanceMatrix.needsUpdate = true; } }
    /* 바위: 보이는 것을 앞에, 그림자만 필요한 것을 뒤에 담는다 */
    if (this.rk) for (const { x, ts } of this.rk) { let n = 0; const A = x.instanceMatrix.array, late = []; for (const t of ts) { const d = Math.hypot(t.x - c.x, t.y - c.y, t.z - c.z) - t.r; if (d > 60 && t.r / d < .008) continue; sp.center.set(t.x, t.y, t.z); sp.radius = t.r; if (fr.intersectsSphere(sp)) A.set(t.m, n++ * 16); else if (d < sf) late.push(t); } x.nv = x.count = n; for (const t of late) A.set(t.m, n++ * 16); x.ns = n; x.instanceMatrix.needsUpdate = true; }
    const now = performance.now(), dt = Math.min(.1, (now - (this.t0 || now)) / 1000) / .38; this.t0 = now; const lc = this.lc ||= c.clone(), jump = lc.distanceToSquared(c) > 144; lc.copy(c);
    for (const s of Object.values(this.sp)) {
      let a = 0, b = 0, k = 0, ch = 0; const A = s.l[0], B = s.l[1], S = s.sh, d0 = s.near, D1 = this.D1 * (s.o.near < 1 ? .62 : 1), ca = A[0].instanceMatrix.count, cb = B[0].instanceMatrix.count, fa = A[0].geometry.attributes.aFd.array, fb = B[0].geometry.attributes.aFd.array, fi = s.im.geometry.attributes.aFd.array, L = s.ts;
      for (let i = 0; i < L.length; i++) {
        const t = L[i], dx = t.x - c.x, dz = t.z - c.z, dy = t.y - c.y, d = Math.sqrt(dx * dx + dy * dy + dz * dz), h = t.q < 0 || jump ? 0 : 1.2, w = d < d0 + (t.q === 0 ? h : -h) ? 0 : d < D1 + (t.q === 1 ? h * 2 : t.q === 0 ? 0 : -h * 2) ? 1 : 2;
        if (t.q < 0 || jump) { t.q = w; t.f = 1; } else if (t.f < 1) t.f = Math.min(1, t.f + dt); else if (w !== t.q) { t.p = t.q; t.q = w; t.f = 0; }
        const f = t.f, on = f < 1, v = t.q === 2 ? Math.max(.002, f) : on && t.p === 2 ? f - 1 : 0; if (fi[i] !== v) { fi[i] = v; ch = 1; }
        if (d < sf && k < 260 && d < D1 + 30) { S[0].instanceMatrix.array.set(t.m, k * 16); k++; }
        if (t.q === 2 && !(on && t.p < 2)) continue; sp.center.set(t.x, t.y + t.h * .5, t.z); sp.radius = t.r; if (!fr.intersectsSphere(sp)) continue;
        if ((t.q === 0 || (on && t.p === 0)) && a < ca) { A[0].instanceMatrix.array.set(t.m, a * 16); fa[a++] = t.q === 0 ? Math.max(.002, f) : f - 1; } else if (t.q === 0) { if (b < cb) { B[0].instanceMatrix.array.set(t.m, b * 16); fb[b++] = 1; } continue; }
        if ((t.q === 1 || (on && t.p === 1)) && b < cb) { B[0].instanceMatrix.array.set(t.m, b * 16); fb[b++] = t.q === 1 ? Math.max(.002, f) : f - 1; }
      }
      for (const [q, n] of [[A, a], [B, b]]) { q[1].instanceMatrix.array.set(q[0].instanceMatrix.array.subarray(0, n * 16)); q[1].geometry.attributes.aFd.array.set(q[0].geometry.attributes.aFd.array.subarray(0, n)); for (const x of q) { x.count = n; x.instanceMatrix.needsUpdate = true; x.geometry.attributes.aFd.needsUpdate = true; } } if (ch) s.im.geometry.attributes.aFd.needsUpdate = true;
      S[1].instanceMatrix.array.set(S[0].instanceMatrix.array.subarray(0, k * 16)); for (const x of S) { x.n = k; x.count = 0; x.instanceMatrix.needsUpdate = true; } this.st[0] += a; this.st[1] += b; this.st[2] += k;
    }
  }
}
