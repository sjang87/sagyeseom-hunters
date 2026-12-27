/* 큰 몬스터: 뼈대, 살갗, 털과 이끼, 눈, 떨어져 나가는 부위 */
import * as THREE from '../lib/three.module.js';
import { U, std, phys, RIM } from './mat.js'; import * as L from './load.js'; import { bin, faces, thinOn } from './model.js';
const C3 = a => new THREE.Color(...a), v = value => ({ value });
/* 잔털 무늬: R 털 높이, G 저마다 다른 값. 이어 붙여도 티 나지 않는다 */
let FUR = null;
function furTex() {
  if (FUR) return FUR; const n = 256, k = 44, d = new Uint8Array(n * n * 4), h = (x, y, s) => { let t = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return t - Math.floor(t); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * k, w = y / n * k, i = Math.floor(u), j = Math.floor(w); let b = 0, r = 0;
    for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const I = (i + a + k) % k, J = (j + c + k) % k, px = i + a + .15 + .7 * h(I, J, 1), py = j + c + .15 + .7 * h(I, J, 2), q = Math.hypot(u - px, w - py), t = (1 - q / .62) * (.45 + .55 * h(I, J, 3)); if (t > b) { b = t; r = h(I, J, 4); } }
    const o = (y * n + x) * 4; d[o] = Math.min(255, Math.max(0, b) * 255); d[o + 1] = r * 255; d[o + 3] = 255;
  }
  const t = FUR = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const SKV = `attribute vec4 aC;centroid varying vec4 vA;varying vec2 vT;varying vec3 vB;varying mat3 vK;`, SKE = `vA=aC;vT=uv;vB=position;\n#ifdef USE_SKINNING\nvK=normalMatrix*mat3(skinMatrix);\n#else\nvK=normalMatrix;\n#endif\n`;
const SKF = `centroid varying vec4 vA;varying vec2 vT;varying vec3 vB;varying mat3 vK;uniform sampler2D tC,tN,tM;uniform vec4 uHit;uniform vec3 uTin;vec4 kC;vec3 kM;`;
export const MICRO = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/* o: coat 젖은 막, coatR, trans 비치는 살 [r,g,b,뾰족함], thin 얇은 곳 식, micro 잔결 크기, bump, tint, spec */
export function skinMat(t, o = {}) {
  const uni = { ...(o.uni || {}), tC: v(t.c), tN: v(t.n), tM: v(t.m), uHit: o.hit || v(new THREE.Vector4()), uTin: v(C3(o.tint || [1, 1, 1])) }, mi = o.micro || 70;
  const m = phys({ roughness: 1, metalness: 0, clearcoat: o.coat ?? 0, clearcoatRoughness: o.coatR ?? .2, specularIntensity: o.spec ?? 1, iridescence: o.iri ?? 0, iridescenceIOR: 1.3 }, { see: o.see ?? 2, key: 'skin' + (o.key || ''), uni, trans: new THREE.Vector4(...(o.trans || [1, .45, .3, 2.5])), trK: `trK=${o.thin || 'kM.b*.35'};`,
    vPars: SKV + (o.vPars || ''), vPos: o.vPos, vEnd: SKE + (o.vEnd || ''), fPars: SKF + MICRO + (o.fPars || ''),
    fMap: `kC=texture2D(tC,vT);kM=texture2D(tM,vT).rgb;diffuseColor.rgb=kC.rgb*uTin;${o.fMap || ''}`,
    fRough: `roughnessFactor=clamp(kM.g+(n3(vB*${(mi * .6).toFixed(1)})-.5)*.16,.06,1.);${o.fRough || ''}`,
    fNor: `{vec3 n=texture2D(tN,vT).rgb*2.-1.;float dd=length(vViewPosition),mk=${o.bump ?? .5}*smoothstep(${(o.bfar || 9).toFixed(1)},${((o.bfar || 9) * .28).toFixed(1)},dd);if(mk>.01){vec3 p=vB*${mi.toFixed(1)};float a=n3(p);vec3 g=vec3(n3(p+vec3(.35,0,0)),n3(p+vec3(0,.35,0)),n3(p+vec3(0,0,.35)))-a;n-=g*mk*(1.-kC.a);}normal=normalize(vK*n);if(!gl_FrontFacing)normal=-normal;}`,
    fLit: `irradiance*=kM.r;radiance*=mix(kM.r,1.,.15);
#ifdef USE_CLEARCOAT
clearcoatRadiance*=smoothstep(.05,.8,kM.r);
#endif
reflectedLight.directDiffuse*=mix(.72,1.,kM.r);reflectedLight.directSpecular*=smoothstep(.1,.75,kM.r);${o.fLit || ''}`,
    fEnd: `${o.fEnd || ''}${o.rim ? RIM : ''}gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*(.25+pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.));`,
    after: s => { s.fragmentShader = s.fragmentShader.replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\nvec3 clearcoatNormal=normalize(mix(nonPerturbedNormal,normal,.72));\n#endif').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + (o.coat ? `material.clearcoat=saturate(material.clearcoat*${o.coatK || 'kM.b'});` : '')); if (o.after) o.after(s); } });
  m.uTin = uni.uTin; return m;
}
/* 털·이끼: 얇은 껍질을 여러 겹 겹쳐 그린다 */
export function furMat(t, o = {}) {
  const uni = { ...(o.uni || {}), tC: v(t.c), tN: v(t.n), tM: v(t.m), tF: v(furTex()), uFur: v(new THREE.Vector4(o.len || .07, o.rep || 60, o.droop ?? .35, 0)), uN: v(16), uHit: o.hit || v(new THREE.Vector4()), uTin: v(C3(o.tint || [1, 1, 1])), uTip: v(C3(o.tip || [1.25, 1.2, 1.1])) };
  const m = std({ roughness: .92, metalness: 0, alphaTest: 0 }, { see: 2, key: 'fur' + (o.key || ''), uni, trans: new THREE.Vector4(...(o.trans || [.9, 1, .5, 3])), trK: 'trK=vH*kM.r;',
    vPars: SKV + `uniform vec4 uFur;uniform float uN;varying float vH;` + (o.vPars || ''), vEnd: SKE, vPos: 'vH=(float(gl_InstanceID)+1.)/uN;' + (o.vPos || ''),
    fPars: SKF + `uniform sampler2D tF;uniform vec4 uFur;uniform float uN;uniform vec3 uTip;varying float vH;vec4 kF;`,
    fMap: `{kC=texture2D(tC,vT);kM=texture2D(tM,vT).rgb;kF=texture2D(tF,vT*uFur.y);float ln=kC.a;if(ln<.06)discard;vec2 q=vT*uFur.y*256.;vec2 a=dFdx(q),b=dFdy(q);float mp=max(0.,.5*log2(max(dot(a,a),dot(b,b))));float t=kF.r*(1.+mp*.16)+mp*.03;float hh=vH/max(ln,.1);if(t<hh*.82+.02)discard;diffuseColor.rgb=kC.rgb*uTin*mix(vec3(${(o.root ?? .32).toFixed(2)}),uTip,smoothstep(0.,1.,hh))*(${(1 - (o.vary ?? .28)).toFixed(2)}+${((o.vary ?? .28) * 2).toFixed(2)}*kF.g);}`,
    fNor: `normal=normalize(vK*(texture2D(tN,vT).rgb*2.-1.)+normal*.35);`, fLit: `{float a=mix(${(o.in ?? .35).toFixed(2)},1.,vH);irradiance*=kM.r*a;radiance*=.25*a;reflectedLight.directDiffuse*=mix(${Math.min(1, (o.in ?? .35) + .1).toFixed(2)},1.,vH);reflectedLight.directSpecular*=.3;}`, fEnd: `gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*.35;`,
    after: s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `vec3 fN=normalize(objectNormal);{float l=uFur.x*vH;vec3 dn=vec3(0.,-1.,0.)*mat3(modelMatrix);transformed+=normalize(fN+(dn*uFur.z+vec3(sin(uTime*1.7+position.x*2.),0.,cos(uTime*1.3+position.z*2.))*.05*uWind.z)*vH)*l;}\n#include <project_vertex>`); } });
  m.uFur = uni.uFur; m.uN = uni.uN; m.uTin = uni.uTin; return m;
}
/* 점마다 색이 정해진 부위(꽃, 잎, 가시, 깃털): aC.rgb 색, aC.a 바람에 흔들리는 정도 */
export function partMat(o = {}) {
  const uni = { ...(o.uni || {}), uHit: o.hit || v(new THREE.Vector4()), uGl: v(o.glow || 0) }; if (o.map) uni.tL = v(o.map);
  return (o.coat ? phys : std)({ roughness: o.rough ?? .6, metalness: o.metal || 0, side: o.side ?? THREE.DoubleSide, ...(o.coat ? { clearcoat: o.coat, clearcoatRoughness: o.coatR ?? .2 } : {}), ...(o.map ? { alphaTest: .45, alphaToCoverage: true } : {}) }, { key: 'part' + (o.key || '') + (o.map ? 'm' : ''), uni, trans: new THREE.Vector4(...(o.trans || [1, .9, .8, 3])), trK: `trK=${o.tk ?? '.9'};`,
    vPars: `attribute vec4 aC;centroid varying vec4 vA;varying vec2 vT;varying vec3 vB;uniform vec4 uWind;uniform float uTime;`.replace('uniform vec4 uWind;uniform float uTime;', ''), vEnd: `vA=aC;vT=uv;vB=position;`,
    fPars: `centroid varying vec4 vA;varying vec2 vT;varying vec3 vB;uniform vec4 uHit;uniform float uGl;${o.map ? 'uniform sampler2D tL;' : ''}` + MICRO + (o.fPars || ''),
    fMap: `${o.map ? 'vec4 kL=texture2D(tL,vT);diffuseColor=vec4(kL.rgb*vA.rgb,kL.a);' : 'diffuseColor.rgb=vA.rgb*vA.rgb*(.62+.52*n3(vB*17.)+.24*n3(vB*51.));'}${o.fMap || ''}`, fRough: o.fRough || '', fNor: o.fNor || '', fLit: `irradiance*=${o.ao || '1.'};` + (o.fLit || ''),
    fEnd: `gl_FragColor.rgb+=diffuseColor.rgb*uGl;gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*.3;${o.fEnd || ''}`,
    after: s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `{float w=${o.sway ?? '.02'}*aC.a*uWind.z;transformed+=vec3(sin(uTime*2.3+position.x*3.+position.y*2.),.5*sin(uTime*2.9+position.z*3.),cos(uTime*1.9+position.z*2.5+position.x))*w;}\n#include <project_vertex>`); if (o.after) o.after(s); } });
}
/* 결이 있는 부위(나무껍질, 잎 카드): 엔진의 보통 질감 방식 */
export function texMat(map, nor, o = {}) {
  return std({ map, normalMap: nor, normalScale: new THREE.Vector2(o.ns ?? 1.2, o.ns ?? 1.2), roughness: o.rough ?? .9, side: o.cut ? THREE.DoubleSide : THREE.FrontSide, ...(o.cut ? { alphaTest: .42, alphaToCoverage: true } : {}) }, { see: o.cut ? 1 : 2, key: 'tex' + (o.key || '') + (o.cut ? 'c' : ''), uni: { uHit: o.hit || v(new THREE.Vector4()), uTin: v(C3(o.tint || [1, 1, 1])) }, trans: new THREE.Vector4(...(o.trans || [.4, .4, .3, 3])), trK: `trK=${o.cut ? 'vA.g' : '0.'};`,
    vPars: 'attribute vec4 aC;centroid varying vec4 vA;varying vec3 vB;', vEnd: 'vA=aC;vB=position;', fPars: `centroid varying vec4 vA;varying vec3 vB;uniform vec4 uHit;uniform vec3 uTin;${MICRO}`,
    fMap: `{vec4 k=texture2D(map,vMapUv);${o.cut ? 'vec2 px=vMapUv*1024.;vec2 dx=dFdx(px),dy=dFdy(px);k.a*=1.+max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))))*.28;' : ''}diffuseColor=vec4(k.rgb*uTin*vA.rgb*vA.rgb,k.a);${o.fMap || ''}}`, fLit: `irradiance*=mix(.5,1.,vA.g);radiance*=${o.cut ? '.4' : '.7'};`, fEnd: `gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*.3;`,
    after: s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `{float w=.05*aC.a*uWind.z;transformed+=vec3(sin(uTime*2.1+position.x*3.+position.y*2.),.4*sin(uTime*2.7+position.z*3.),cos(uTime*1.8+position.z*2.5+position.x))*w;}\n#include <project_vertex>`); if (o.cut) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;\nmat3 tbn=getTangentFrame(-vViewPosition,normal,vNormalMapUv);'); } });
}
/* 눈알: 촉촉한 겉과 깊이 있는 홍채 */
export function eyeMat(o = {}) {
  return phys({ roughness: .28, clearcoat: 1, clearcoatRoughness: .03 }, { key: 'eye' + (o.key || ''), uni: { uIr: v(new THREE.Vector4(o.iris ?? .62, o.pupil ?? .30, o.slit ?? 1, o.limb ?? .09)), uI1: v(C3(o.c1 || [.75, .38, .05])), uI2: v(C3(o.c2 || [.95, .72, .18])), uSc: v(C3(o.white || [.55, .47, .38])), uGa: o.gaze || v(new THREE.Vector3(0, 0, 1)), uEg: v(o.glow || 0), uHit: o.hit || v(new THREE.Vector4()) },
    vPars: 'varying vec3 vE;varying vec3 vEV;', vEnd: `vE=normalize(position);vEV=normalize((inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position);`,
    fPars: `varying vec3 vE,vEV;uniform vec4 uIr;uniform vec3 uI1,uI2,uSc,uGa;uniform float uEg;uniform vec4 uHit;float eyP=0.;${MICRO}`,
    fMap: `{vec3 g=normalize(uGa),n=normalize(vE),V=normalize(vEV);vec3 ax=normalize(cross(vec3(0,1,0),g)),ay=cross(g,ax);vec3 rf=refract(-V,n,.75);float cs=dot(n,g);vec3 p=n;if(cs>.5){float t=max(0.,(dot(n,g)-cos(uIr.x)*.92))/max(.2,-dot(rf,g));p=n+rf*t;}vec2 q=vec2(dot(p,ax),dot(p,ay));float r=length(q)/sin(uIr.x),an=atan(q.y,q.x);vec2 pq=q*vec2(uIr.z,1.)/sin(uIr.x);float pr=length(pq);
float ray=n3(vec3(cos(an)*9.,sin(an)*9.,r*2.2))*.6+n3(vec3(cos(an)*26.,sin(an)*26.,r*3.5))*.4;vec3 ir=mix(uI2,uI1,smoothstep(.35,1.,r+ray*.35-.2));ir*=.55+1.0*ray;ir=mix(ir,ir*vec3(1.5,1.3,1.),smoothstep(.12,.0,abs(pr-uIr.y*1.35))*.6);ir*=smoothstep(1.02,1.-uIr.w*2.4,r)*.95+.05;eyP=smoothstep(uIr.y*1.08,uIr.y*.92,pr);ir=mix(ir,vec3(.004),eyP);
float ve=pow(n3(n*vec3(7.,16.,7.)+3.),4.)*.8;vec3 sc=uSc*(.8+.35*n3(n*11.));sc=mix(sc,sc*vec3(.75,.35,.28),ve);sc*=mix(.45,1.,smoothstep(1.,1.35,r));diffuseColor.rgb=mix(ir,sc,step(0.,-(cs-.25))+smoothstep(.98,1.05,r)*step(0.,cs-.25));${o.lidAO ? 'diffuseColor.rgb*=mix(.30,1.,smoothstep(.62,.12,vE.y))*mix(.55,1.,smoothstep(.95,.55,abs(vE.x)));' : ''}}`,
    fEnd: `gl_FragColor.rgb+=diffuseColor.rgb*uEg*(1.-eyP);gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*.2;` });
}
/* 눈꺼풀: 얼굴 살갗에서 이어지는 결 (0 매끈한 주름, 1 비늘, 2 잔털, 3 잔깃털). 테두리는 속눈썹처럼 짙다 */
const LID = ['k=n3(vec3(an*3.,h*26.,1.))*.6+n3(p*22.)*.4;e=smoothstep(.55,.8,sin(h*46.+n3(p*6.)*5.)*.5+.5)*.30;', 'vec2 q=vec2(an*7.,h*10.);q.x+=floor(q.y)*.5;vec2 f=abs(fract(q)-.5);k=h3(vec3(floor(q),3.))*.7+n3(p*30.)*.3;e=smoothstep(.32,.5,max(f.x,f.y))*.7;', 'k=n3(vec3(an*44.,h*7.,2.))*.7+n3(p*9.)*.3;e=.3*(1.-k);', 'vec2 q=vec2(an*19.,h*15.);q.x+=floor(q.y)*.5;vec2 f=fract(q);float u=abs(f.x-.5)*2.;k=.35+h3(vec3(floor(q),5.))*.22+.43*n3(vec3(an*90.,h*14.,1.))+.25*smoothstep(.3,1.2,h);e=smoothstep(.5,1.1,1.-f.y+u*u*.5)*.24;'];
export function lidMat(a, b, kind = 0, rough = .6, hit) {
  return std({ roughness: rough }, { key: 'lid' + kind, uni: { uL1: v(C3(a)), uL2: v(C3(b)), uHit: hit || v(new THREE.Vector4()) }, vPars: 'varying vec3 vL;', vEnd: 'vL=position;', fPars: `varying vec3 vL;uniform vec3 uL1,uL2;uniform vec4 uHit;${MICRO}`,
    fMap: `{vec3 p=normalize(vL);float an=atan(p.x,p.z),h=asin(clamp(p.y,-1.,1.)),k=0.,e=0.;${LID[kind]}diffuseColor.rgb=mix(uL1,uL2,k)*(1.-e)*mix(.22,1.,smoothstep(.0,.15,h));}`, fEnd: 'gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*.3;' });
}
/* 멈춤결정: 안에서 보랏빛이 새어 나오는 수정 */
/* 계절 결정: 빛이 꺾여 들어가 속의 금 간 면에 부딪혀 나오는 보석. s = 속 면의 촘촘함(1m 에 몇 번) */
const GEM = `
vec3 gemF(vec3 p){vec3 a=vec3(.80,.36,.48),b=vec3(-.52,.75,.41),c=vec3(.18,-.55,.81);vec3 k=vec3(dot(p,a),dot(p,b),dot(p,c));k+=.30*sin(k.yzx*1.9+vec3(0.,2.1,4.2))+.16*sin(k.zxy*4.3);vec3 i=floor(k*2.),s=1.-2.*mod(i,2.),h=fract(sin(vec3(dot(i,vec3(12.99,78.23,37.72)),dot(i,vec3(39.35,11.13,83.15)),dot(i,vec3(73.16,52.23,9.15))))*43758.5)-.5;return normalize(a*s.x+b*s.y*.8+c*s.z*.6+h*1.3);}
vec3 gemE(vec3 d){
#ifdef USE_ENVMAP
return getIBLRadiance(d,d,.18);
#else
return mix(vec3(.10,.09,.10),vec3(.75,.85,1.),smoothstep(-.3,.7,(vec4(d,0.)*viewMatrix).y));
#endif
}`;
export function cryMat(o = {}) {
  return std({ roughness: .10, metalness: 0, flatShading: true }, { key: 'cry' + (o.key || ''), uni: { uCr: v(C3(o.c || [.42, .12, .95])), uCg: v(o.glow ?? 1.6), uCs: v(o.s || 6), uHit: o.hit || v(new THREE.Vector4()) }, vPars: 'attribute vec4 aC;centroid varying vec4 vA;varying vec3 vB;', vEnd: 'vA=aC;vB=position;',
    fPars: `centroid varying vec4 vA;varying vec3 vB;uniform vec3 uCr;uniform float uCg,uCs;uniform vec4 uHit;${MICRO}${GEM}`, fMap: 'diffuseColor.rgb=uCr*.05;', fLit: '',
    fEnd: `{vec3 V=normalize(vViewPosition),N=normal;if(dot(N,V)<0.)N=-N;vec3 dX=dFdx(vB),dY=dFdy(vB),eX=-dFdx(vViewPosition),eY=-dFdy(vViewPosition),a=normalize(dX),c=normalize(cross(dX,dY)),b=cross(c,a),A=normalize(eX),C=normalize(cross(eX,eY)),B=cross(C,A);
vec3 R=refract(-V,N,.64),r=a*dot(R,A)+b*dot(R,B)+c*dot(R,C),L=normalize((viewMatrix*vec4(uSunDir,0.)).xyz),t=uCr/max(max(uCr.r,uCr.g),max(uCr.b,.01));t=max(t,vec3(.03));
float nv=saturate(dot(N,V)),F=.05+.95*pow(1.-nv,5.);vec3 p=vB*uCs,q1=p+r*.30,q2=p*1.7+r*1.5;
vec3 n1=gemF(q1),n2=gemF(q2);n1=A*dot(n1,a)+B*dot(n1,b)+C*dot(n1,c);n2=A*dot(n2,a)+B*dot(n2,b)+C*dot(n2,c);vec3 D1=reflect(R,n1),D2=reflect(reflect(R,n1),n2);
float vl=n3(q2*1.3)*.6+n3(q1*4.)*.4,ps=.8+.2*sin(uTime*1.6+dot(vB,vec3(2.,1.3,.7)));
vec3 E=gemE(D1)*pow(t,vec3(.75))*.42+gemE(D2)*pow(t,vec3(1.7))*.62;
E+=uSunCol*gSun*(pow(saturate(dot(D1,L)),26.)*pow(t,vec3(.35))*1.5+pow(saturate(dot(D2,L)),14.)*pow(t,vec3(.8))*.9+pow(saturate(dot(-V,L)),4.)*t*.5);
E=mix(E,(pow(t,vec3(.5))*.5+.12)*(gemE(N)*.6+uSunCol*gSun*.16),smoothstep(.52,.85,vl)*.5);
gl_FragColor.rgb+=E*(1.-F)*(.35+.65*nv)*(.62+.72*vA.r)+uCr*uCg*ps*(.05+.34*smoothstep(.42,.9,vl)+.16*pow(1.-nv,2.2));
gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*.3;}` });
}
/* 배발 바닥: 넘어졌을 때 보이는 분홍 살. 몸의 아래 테두리를 따라 한 장을 깐다 */
function soleGeo(g, [z0, z1, yb]) {
  if (g.userData.sole) return g.userData.sole; const P = g.attributes.position.array, J = g.attributes.skinIndex, W = g.attributes.skinWeight, n = P.length / 3, NZ = 72, NX = 14, low = []; for (let i = 0; i < n; i++) if (P[i * 3 + 1] < yb + .05) low.push(i); let w = []; for (let k = 0; k <= NZ; k++) { const z = z0 + (z1 - z0) * k / NZ; let a = 0; for (const i of low) if (Math.abs(P[i * 3 + 2] - z) < .09) a = Math.max(a, Math.abs(P[i * 3])); w.push(a); } w = w.map((_, k) => { let s = 0, c = 0; for (let j = -2; j < 3; j++) if (w[k + j] !== undefined) { s += w[k + j]; c++; } return s / c; });
  const pos = [], nor = [], uv = [], ji = [], jw = [], ix = []; for (let k = 0; k <= NZ; k++) for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, z = z0 + (z1 - z0) * k / NZ, x = u * (w[k] - .015), y = yb + .035 + .05 * (1 - u * u); pos.push(x, y, z); nor.push(0, -1, 0); uv.push(u, k / NZ); let b = low[0], bd = 9; for (const q of low) { const d = Math.abs(P[q * 3 + 2] - z) + Math.abs(P[q * 3] - x) * .15; if (d < bd) { bd = d; b = q; } } for (let q = 0; q < 4; q++) { ji.push(J.getComponent(b, q)); jw.push(W.getComponent(b, q)); } }
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const a = k * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; ix.push(a, b, c, b, d, c); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ji, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(jw, 4)); o.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 4).fill(1), 4)); o.setIndex(ix); return g.userData.sole = o;
}
const half = (a, b) => new THREE.SphereGeometry(1, a, b, 0, Math.PI * 2, 0, Math.PI / 2), ICO = new THREE.IcosahedronGeometry(1, 5), HALF = [half(40, 20), half(22, 11)];
/* 뼈가 놓인 대로 겉면을 옮긴 점과 방향. X 뼈마다의 행렬, L [부위, 건너뛰기], keep 이 뼈에 붙은 점만 */
export function skinCloud(b, X, L, keep) {
  const p = [], n = [], a = new THREE.Vector3(), o = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(); for (const [k, st] of L) {
    const A = b.m.parts[k]?.attributes; if (!A?.skinIndex) continue; const P = A.position, N = A.normal, J = A.skinIndex, W = A.skinWeight; for (let i = 0; i < P.count; i += st) {
      a.fromBufferAttribute(P, i); o.set(0, 0, 0); let t = 0, w = -1, z = 0, u = 0; for (let e = 0; e < 4; e++) { const g = W.getComponent(i, e); if (g < .02) continue; const j = J.getComponent(i, e); o.addScaledVector(c.copy(a).applyMatrix4(X[j]), g); t += g; if (keep?.has(j)) u += g; if (g > w) { w = g; z = j; } }
      if (!t || keep && u < .06) continue; o.multiplyScalar(1 / t); m.fromBufferAttribute(N, i).transformDirection(X[z]); if (!(m.lengthSq() > .5)) m.set(0, 1, 0); p.push(o.x, o.y, o.z); n.push(m.x, m.y, m.z);
    }
  } return { p: Float32Array.from(p), n: Float32Array.from(n) };
}
export class Beast {
  static async load(g, name, def) {
    const B = 'mon/' + name, [m, c, n, k] = await Promise.all([bin(B + '.bin'), L.tex(B + '_body_c.webp', { srgb: 1, aniso: 8 }), L.tex(B + '_body_n.jpg', { aniso: 8 }), L.tex(B + '_body_m.jpg', { aniso: 4 })]), b = new Beast(); b.g = g; b.name = name; b.def = def; b.m = m; b.t = { c, n, m: k }; b.ts = {}; b.tex = {}; await Promise.all((def.sets || []).map(async q => { const [c, n, m] = await Promise.all([L.tex(`${B}_${q}_c.webp`, { srgb: 1, aniso: 8 }), L.tex(`${B}_${q}_n.jpg`, { aniso: 8 }), L.tex(`${B}_${q}_m.jpg`, { aniso: 4 })]); b.ts[q] = { c, n, m }; })); await Promise.all(Object.entries(def.tex || {}).map(async ([q, [u, o]]) => { b.tex[q] = await L.tex(u, { srgb: 1, aniso: 4, ...o }); })); b.build(); return b;
  }
  build() {
    const { m, def, t } = this, G = this.root = new THREE.Group(); this.hit = v(new THREE.Vector4(1, .35, .2, 0)); this.clk = v(0); this.lit = v(1); /* 몸속 시계와 살아 있는 빛: 숨이 끊어지면 멈추고 꺼진다 */ this.b = {}; this.rest = {}; const list = m.meta.bones.map(([n, p, q]) => { const o = new THREE.Bone(); o.name = n; this.b[n] = o; this.rest[n] = new THREE.Vector3(...q); return o; });
    m.meta.bones.forEach(([n, p, q], i) => { const o = list[i]; o.position.set(...q); if (p >= 0) { o.position.sub(this.rest[m.meta.bones[p][0]]); list[p].add(o); } else G.add(o); o.userData.p = o.position.clone(); }); this.list = list; G.updateMatrixWorld(true); this.sk = new THREE.Skeleton(list);
    this.mesh = {}; const add = (k, geo, mat, o = {}) => { const s = new THREE.SkinnedMesh(geo, mat); s.bind(this.sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = o.cast ?? true; s.receiveShadow = true; G.add(s); this.mesh[k] = s; return thinOn(s, G, def.reach || 2.4); };
    const M = this.mat = def.mats(this), P = m.parts, big = q => { if (def.big && q?.isMaterial) q.userData.big = 1; return q; }; Object.values(M).forEach(big); add('body', P.body, M.body); if (def.sole) add('sole', soleGeo(P.body, def.sole), M.sole);
    this.furs = []; 
    /* 털은 살갗과 똑같은 면 위에 자라야 한다: 멀어서 살갗이 성긴 그물로 바뀌면 털도 같은 단계로 */
    const furry = (k, g0, mat) => {
      const a = g0.attributes.aC, u = g0.userData, f = u.furIx ||= (() => { const X = g0.index.array, out = [], cut = (s, n) => { const b = out.length; for (let i = s; i < s + n; i += 3) if (Math.max(a.getX(X[i]), a.getX(X[i + 1]), a.getX(X[i + 2])) > .04) out.push(X[i], X[i + 1], X[i + 2]); return [b, out.length - b]; }, n0 = cut(0, u.n0 || X.length)[1], lod = (u.lod || []).map(([s, n, E]) => [...cut(s, n), E]); return { ix: new THREE.BufferAttribute(new (a.count < 65536 ? Uint16Array : Uint32Array)(out), 1), n0, lod }; })(), g = new THREE.InstancedBufferGeometry();
      for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(f.ix); g.setDrawRange(0, f.n0); if (f.lod.length) g.userData = { n0: f.n0, lod: f.lod, sh: [] }; this.furs.push([g, mat]); add(k, g, mat, { cast: false });
    };
    if (M.fur) furry('fur', P.body, M.fur); for (const q of def.sets || []) if (M['fur_' + q]) furry('fur_' + q, P[q], M['fur_' + q]); this.shells([8, 12, 18, 24][this.g.level]);
    for (const k in P) if (k !== 'body' && M[k]) add(k, P[k], M[k]);
    this.eyes = (def.eyes || []).map(e => { const o = new THREE.Group(), r = this.rest[e.bone]; o.position.set(e.c[0] - r.x, e.c[1] - r.y, e.c[2] - r.z); const ga = v(new THREE.Vector3(...e.dir).normalize()), ball = new THREE.Mesh(ICO, big(eyeMat({ ...def.eye, gaze: ga, hit: this.hit }))); ball.scale.setScalar(e.r); ball.castShadow = true; ball.receiveShadow = true; o.add(ball); let lid = null; if (def.lid) { lid = [0, 1].map(i => { const q = new THREE.Group(), l = new THREE.Mesh(HALF[def.small ? 1 : 0], M.eyelid); l.scale.setScalar(e.r * 1.045); l.receiveShadow = true; q.add(l); o.add(q); return q; }); } this.b[e.bone].add(o); return { o, ball, lid, ga, e, base: ga.value.clone(), k: 0 }; });
    this.blink(0);
  }
  shells(n) { for (const [g, m] of this.furs) { g.instanceCount = n; m.uN.value = n; } }
  /* 0 뜬 눈, 1 감은 눈 */
  blink(k) { for (const e of this.eyes) if (e.lid) { const d = e.base, ya = Math.atan2(d.x, d.z), pi = Math.asin(d.y); e.lid.forEach((q, i) => { const open = this.def.lid[i], a = open + (this.def.lid[2 + i] - open) * k; q.rotation.set(0, 0, 0); q.rotateY(ya); q.rotateX(-pi + (i ? Math.PI : 0) + a); }); } }
  rest0() { for (const o of this.list) { o.position.copy(o.userData.p); o.quaternion.identity(); o.scale.set(1, 1, 1); } }
}
