/* 마을 건물: 재질 열 가지를 한 장의 배열 질감에 담아, 건물 하나를 한 번에 그린다 */
import * as THREE from '../lib/three.module.js';
import * as L from './load.js'; import { bin, dropBin, thinOn } from './model.js'; import { std } from './mat.js';
const LAY = ['beam', 'siding', 'plaster', 'rubble', 'tile', 'cloth', 'metal', 'straw', 'deck'], v = value => ({ value });
/* 재질마다: 1미터에 몇 번 되풀이되는지, 거칠기, 쇠인지, 울퉁불퉁한 정도 / 평균 색으로 나누는 값 */
const SC = [1.15, .72, .42, .55, .85, 2.1, 1.2, .95, .46, 1], RO = [.74, .84, .93, .86, .66, .92, .40, .93, .78, .55], ME = [0, 0, 0, 0, 0, 0, .85, 0, 0, 0], NO = [1.15, 1, .9, 1.25, .8, .7, .5, 1.1, 1, 0], IM = [[2, 2, 2], [2, 2.04, 2.08], [1.52, 1.74, 2.25], [1.78, 1.98, 2.31], [2, 2, 2], [2, 2, 2], [2, 2, 2], [1.43, 1.89, 3.69], [2.05, 2.08, 2.16], [1, 1, 1]];
const arr = (n, a) => `float ${n}(int i){${a.map((q, i) => i < a.length - 1 ? `if(i==${i})return ${q.toFixed(3)};` : `return ${q.toFixed(3)};`).join('')}}`, arr3 = (n, a) => `vec3 ${n}(int i){${a.map((q, i) => (i < a.length - 1 ? `if(i==${i})` : '') + `return vec3(${q.map(x => x.toFixed(3)).join()});`).join('')}}`;
let MAT = null, MP = null, TX = [];
/* 여러 건물이 한꺼번에 부르므로, 만드는 중인 약속을 나눠 갖는다. 질감은 온 마을에 한 벌뿐이다 */
export const houseMat = (level = 2) => MP ||= makeMat(level);
async function makeMat(level) {
  const n = level < 1 ? 512 : 1024; const [c, nn] = TX = await Promise.all([L.texArray(LAY.map(k => `house/${k}_c.webp`), n, 1), L.texArray(LAY.map(k => `house/${k}_n.jpg`), n)]);
  MAT = std({ roughness: 1, metalness: 1, side: THREE.DoubleSide }, { still: 1, see: 3,
    key: 'house', uni: { hC: v(c), hN: v(nn) },
    vPars: 'attribute vec4 aC;attribute vec4 skinIndex;centroid varying vec4 vC;flat varying int vL;centroid varying vec3 vQ;varying vec2 vT;varying vec3 vN;', vEnd: 'vC=aC;vL=int(skinIndex.x+.5);vQ=skinIndex.yzw/255.;vT=uv;vN=mat3(modelMatrix)*normal;\n#ifdef USE_INSTANCING\nvN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;\n#endif\n',
    fPars: `precision highp sampler2DArray;uniform sampler2DArray hC,hN;centroid varying vec4 vC;flat varying int vL;centroid varying vec3 vQ;varying vec2 vT;varying vec3 vN;vec3 hT;float hA,hMo,hW,hG;
${arr('sSc', SC)}${arr('sRo', RO)}${arr('sMe', ME)}${arr('sNo', NO)}${arr3('sIm', IM)}
mat3 tfr(vec3 p,vec3 N,vec2 u){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(u),d=dFdy(u);vec3 q=cross(b,N),r=cross(N,a);vec3 T=q*c.x+r*d.x,B=q*c.y+r*d.y;float m=max(dot(T,T),dot(B,B)),s=m==0.?0.:inversesqrt(m);return mat3(T*s,B*s,N);}`,
    fMap: `vec2 hu=vec2(vT.x,-vT.y)*sSc(vL);vec3 ht=vC.rgb*vC.rgb;hT=vL<9?texture(hN,vec3(hu,float(vL))).rgb:vec3(.5,.5,.6);vec3 hc=ht;if(vL<9)hc*=texture(hC,vec3(hu,float(vL))).rgb*sIm(vL);
hA=vC.a*(gl_FrontFacing?1.:.42);float n1=vf(vW.xz*1.7+vW.y*vec2(.9,1.3)),n2=vf(vec2(vW.x+vW.z,vW.y*.6)*.55+3.);if(vL<5||vL==8)hc*=.84+.34*n2;
hW=vQ.y*smoothstep(.30,.62,n1+(hT.b-.5)*.5);hc=mix(hc,vL==6?hc*2.1+.04:hc*1.75+.018,hW*.62);
vec3 wn=normalize(vN);if(!gl_FrontFacing)wn=-wn;hMo=vL==6||vL==9?0.:vQ.z*smoothstep(.02,.62,wn.y)*smoothstep(.40,.66,vf(vW.xz*.9+17.)*.62+n1*.42+(hT.b-.5)*.22);hc=mix(hc,mix(vec3(.052,.078,.016),vec3(.13,.155,.034),n1),hMo*.86);
hG=vQ.x;diffuseColor.rgb=hG>.7?vec3(.030,.026,.024)*(.6+n1):hG>0.?ht*.25:hc;`,
    fRough: 'roughnessFactor=mix(clamp(sRo(vL)+(.5-hT.b)*.22-hW*.10,.08,1.),.98,hMo);if(hG>0.&&hG<.6)roughnessFactor=.07;',
    fNor: 'metalnessFactor=sMe(vL);if(vL<9){vec3 q=hT*2.-1.;q.z=sqrt(max(.05,1.-dot(q.xy,q.xy)));q.xy*=sNo(vL)*(1.-.5*hMo);normal=normalize(tfr(-vViewPosition,normal,vT)*normalize(q));}',
    fLit: 'irradiance*=hA;radiance*=mix(hA,1.,.12);reflectedLight.directDiffuse*=mix(.70,1.,hA);reflectedLight.directSpecular*=smoothstep(.05,.7,hA);',
    trans: new THREE.Vector4(1, .95, .6, 3), trK: 'trK=vL==5?.9:vL==9&&hG==0.?.55:0.;',
    fEnd: `if(hG>0.){float w=1.;if(hG<.6){vec3 V=normalize(vViewPosition);vec2 o=vT*2.3+V.xy*1.1;w=.28+1.25*smoothstep(.25,.85,vn(o)*.6+vn(o*2.7+5.)*.4);}if(hG>.7){vec3 p=vW*21.;float a=vn(p.xy+p.z*.7)*.5+vn(p.zy*1.3+p.x*.6+9.)*.5,b=vn(p.xz*2.7+p.y+3.),h=smoothstep(.40,.74,a*.72+b*.28+(hG-.85)*.5+.05*sin(uTime*1.7+vW.x*9.+vW.z*7.));gl_FragColor.rgb+=mix(vec3(.55,.030,.004),vec3(1.5,.50,.10),h*h)*h*hG*hG*3.2*(.9+.1*sin(uTime*7.+vW.x*5.)*sin(uTime*11.3+vW.z*3.));}else gl_FragColor.rgb+=ht*hG*hG*(hG<.6?3.6:2.6)*w;}`,
  }); MAT.shadowSide = THREE.DoubleSide; return MAT;
}
export async function house(name, level) { const [m, q] = await Promise.all([houseMat(level), bin(`house/${name}.bin`)]), g = new THREE.Group(); for (const [k, ge] of Object.entries(q.parts)) { const e = new THREE.Mesh(ge, m); e.castShadow = e.receiveShadow = true; e.userData.keep = 1; thinOn(e); if (q.meta.at?.[k]) e.position.set(...q.meta.at[k]); e.name = k; g.add(e); } g.name = name; return g; }
/* 터에 적힌 자리마다 세운다. 같은 것이 셋 이상이면 한꺼번에 그린다 */
export async function placeAll(g, land, level) {
  const grp = new THREE.Group(), by = {}, o = new THREE.Object3D(); for (const p of land.f.place) (by[p[0]] ||= []).push(p); grp.userData.at = by; grp.userData.sail = [];
  await Promise.all(Object.entries(by).map(async ([n, L]) => {
    const h = await house(n, level), set = (q, [, x, z, r]) => { q.position.set(x, land.h(x, z), z); q.rotation.y = r || 0; };
    if (n === 'fence') for (const p of L) { const c = Math.cos(p[3]), s = Math.sin(p[3]); p.y = land.h(p[1], p[2]); p.t = Math.atan2(land.h(p[1] + c, p[2] - s) - land.h(p[1] - c, p[2] + s), 2); }
    if (L.length > 2) for (const e of [...h.children]) { const m = new THREE.InstancedMesh(e.geometry, e.material, L.length); m.castShadow = m.receiveShadow = true; m.userData.keep = 1; L.forEach((p, i) => { set(o, p); o.rotation.z = p.t || 0; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); thinOn(m); grp.add(m); } else L.forEach((p, i) => { const q = i ? h.clone() : h; if (i) q.traverse(e => { if (e.isMesh) thinOn(e); }); q.name = n; set(q, p); grp.add(q); q.traverse(e => { if (e.name === 'sail') grp.userData.sail.push(e); }); });
  }));
  /* 기둥과 기둥 사이에 줄 깃발을 건다 */
  if (by.pole?.length === 4) { const P = by.pole, y = p => land.h(p[1], p[2]) + 4.55, f = await house('flags', level); [[0, 1], [1, 3], [3, 2], [2, 0]].forEach(([a, b], i) => { const p = P[a], q = P[b], e = i ? f.clone() : f, dx = q[1] - p[1], dz = q[2] - p[2], d = Math.hypot(dx, dz); e.position.set(p[1], y(p), p[2]); e.rotation.set(0, Math.atan2(-dz, dx), 0); e.rotateZ(Math.atan2(y(q) - y(p), d)); e.scale.set(Math.hypot(d, y(q) - y(p)) / 9, 1, 1); grp.add(e); }); }
  g.scene.add(grp); return grp;
}
/* 마을을 떠날 때 */
export function dropHouses() { if (!MAT) return; MAT.dispose(); for (const t of TX) t.dispose(); MAT = MP = null; TX = []; dropBin(/^house\//); }
