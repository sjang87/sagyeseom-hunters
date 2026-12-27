/* 사람: 뼈대, 피부, 눈, 머리카락, 옷, 손에 든 것, 발 딛기, 흔들리는 것 */
import * as THREE from '../lib/three.module.js';
import { std, phys, RIM } from './mat.js'; import * as L from './load.js'; import { bin, faces, thinOn } from './model.js'; import { eyeMat, MICRO } from './beast.js'; import { Rig, turn, V } from './rig.js'; import * as A from './anim.js';
const v = value => ({ value }), Q = () => new THREE.Quaternion(), C3 = a => new THREE.Color(...a), cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const VP = 'attribute vec4 aC;centroid varying vec4 vA;varying vec3 vB;', VE = 'vA=aC;vB=position;';
/* 피부: 빛이 살짝 스며드는 살. uGlv: 장갑 색(rgb)과 손가락을 어디까지 덮는지(w, 0이면 맨손) */
export function faceMat(map, nor, o) {
  const uni = { uTin: v(C3(o.tone || [1, 1, 1])), uGlv: v(new THREE.Vector4(.1, .06, .035, 0)), uHit: o.hit, uWet: v(0) }, m = phys({ map, normalMap: nor, normalScale: new THREE.Vector2(.38, .38), roughness: .5, metalness: 0, specularIntensity: .75 }, { key: 'face', uni, trans: new THREE.Vector4(1, .42, .30, 3), trK: 'trK=.05*(1.-gv);', vPars: VP, vEnd: VE,
    fPars: `centroid varying vec4 vA;varying vec3 vB;uniform vec3 uTin;uniform vec4 uGlv,uHit;uniform float uWet;float gv=0.;${MICRO}`,
    fMap: `{vec4 k=texture2D(map,vMapUv);gv=smoothstep(.45,.55,vA.g)*step(.01,uGlv.w)*smoothstep(uGlv.w+.03,uGlv.w-.03,vA.b);float g=n3(vB*420.)*.5+n3(vB*160.)*.3+n3(vB*47.)*.2;vec3 le=uGlv.rgb*(.55+.9*g);diffuseColor.rgb=mix(pow(k.rgb,vec3(2.15,2.2,2.2))*vec3(.93,.95,.97)*uTin*mix(vec3(.10,.05,.05),vec3(1.),smoothstep(0.,.07,vA.r)),le,gv);}`,
    fRough: `roughnessFactor=mix(mix(.40,.52,n3(vB*300.)),.66,gv)-uWet*.2;`, fLit: `{float ao=mix(.22,1.,vA.r);irradiance*=mix(vec3(ao),vec3(sqrt(ao),ao,ao),.35);radiance*=ao;float nl=dot(geometryNormal,uSunDirV);reflectedLight.directDiffuse+=(1.-gv)*uSunCol*gSun*diffuseColor.rgb*vec3(.20,.055,.03)*exp(-nl*nl*14.)*RECIPROCAL_PI*ao;reflectedLight.directDiffuse*=mix(.55,1.,ao);reflectedLight.directSpecular*=ao;}`, fEnd: RIM + 'gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*.3;' });
  m.uTin = uni.uTin; m.uGlv = uni.uGlv; return m;
}
/* 머리카락: 결을 따라 흐르는 두 겹 반짝임. 바탕 껍데기(그림)와 그 위의 다발(strand)이 같은 빛 계산을 쓴다 */
export const lod = { hair: 1 };
export function hairMat(map, o) {
  const S = o.strand, uni = { uHc: v(C3(o.color || [.05, .03, .02])), uHit: o.hit, uHk: v(o.gain ?? 1), uWk: v(1), uHat: o.hat || v(new THREE.Vector4(0, 9, 0, 0)), uHatR: o.hatR || v(new THREE.Vector4(1, 1, 1, 0)) }, m = std({ map: S ? null : map, roughness: .55, side: THREE.DoubleSide, alphaTest: o.brow ? .02 : S ? .42 : .36, ...(o.brow ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 } : { alphaToCoverage: true }) }, { key: 'hair' + (o.brow ? 'b' : S ? 's' : ''), uni, trans: new THREE.Vector4(1, .8, .6, 5), trK: 'trK=.55*vA.r;', vPars: VP + 'varying vec3 vTg;uniform vec4 uHat,uHatR;' + (S ? 'attribute vec3 aW;uniform float uWk;varying vec2 vS;' : ''), vPos: o.brow ? '' : `{vec3 q=(position-uHat.xyz)/uHatR.xyz;float l=length(q),w=smoothstep(uHatR.w-.35,uHatR.w+.02,q.y/max(l,.01))*uHat.w;if(l>1.)transformed=uHat.xyz+(position-uHat.xyz)*mix(1.,1./l,w);${S ? 'transformed+=aW*uWk*(1.-w);vS=uv;' : ''}}`, vEnd: VE + 'vTg=normalMatrix*mat3(skinMatrix)*(aC.gba*2.-1.);', fPars: `centroid varying vec4 vA;varying vec3 vB,vTg;uniform vec3 uHc;uniform vec4 uHit;uniform float uHk;float hL=.5;${S ? 'varying vec2 vS;float hs(float n){return fract(sin(n*12.9898)*43758.5453);}' : ''}${MICRO}`,
    /* 다발 하나에 머리카락 예닐곱 올. 멀어서 올이 화소보다 가늘어지면 고른 띠로 바뀐다 */
    fMap: S ? `{float id=floor(vS.x),x=(fract(vS.x)-.02)/.96,s=vS.y,q=x*6.,i=min(floor(q),5.),f=abs(fract(q)-.5)*2.;float a1=hs(id*7.3+i*1.7),a2=hs(id*3.1+i*5.9+2.),a3=hs(id*11.7+1.);float en=mix(.60,1.05,a1),th=mix(.95,.28,smoothstep(.1,1.,s/en)),fw=fwidth(q);float be=.15*hs(id*5.1+i*3.3);th*=smoothstep(be-.04,be+.16,s);float a=smoothstep(th+fw,th-fw,f)*step(s,en)*step(be,s);a=mix(a,th*1.05,smoothstep(.45,1.3,fw));float n=mix(a2,.5,smoothstep(.4,1.2,fw));hL=.25+.35*a3+.4*n;diffuseColor=vec4(uHc*uHk*(.38+1.75*hL*hL)*mix(.60,1.12,smoothstep(0.,.55,s))*mix(.22,1.,vA.r),a);}`
      : `{vec4 k=texture2D(map,vMapUv);vec2 px=vMapUv*1024.;vec2 dx=dFdx(px),dy=dFdy(px);k.a*=1.+max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))))*.25;float l=dot(k.rgb,vec3(.33));hL=k.r;diffuseColor=vec4(uHc*uHk*${o.brow ? '(.25+1.7*l)' : '(.12+1.75*pow(l,1.9))*mix(.30,1.,vA.r)'},${o.brow ? 'smoothstep(.10,.95,k.a)*.86' : 'k.a'});}`,
    fLit: o.brow ? '' : `{vec3 T=normalize(vTg+1e-6);vec3 V=geometryViewDir,L=uSunDirV;float sh=(hL-.45)*.55;vec3 T1=normalize(T+geometryNormal*(.10+sh*.5)),T2=normalize(T-geometryNormal*(.16-sh*.5));vec3 H=normalize(L+V);float a=dot(T1,H),b=dot(T2,H);float k1=pow(sqrt(max(0.,1.-a*a)),110.),k2=pow(sqrt(max(0.,1.-b*b)),28.);float w=smoothstep(-.25,.35,dot(geometryNormal,L))*gSun*vA.r;reflectedLight.directSpecular=uSunCol*w*(k1*vec3(.050)*(.4+1.2*hL)+k2*uHc*(.5+2.*hL));vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float e=dot(T1,normalize(up+V));irradiance*=mix(.25,1.,vA.r);radiance*=(.10+.30*pow(max(0.,1.-e*e),12.))*(.4+1.2*hL);}`, fEnd: 'gl_FragColor.rgb+=uHit.rgb*hitK(uHit.a)*.25;',
    after: s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); } });
  m.uHc = uni.uHc; m.uHk = uni.uHk; m.uWk = uni.uWk; return m;
}
/* 저장해 둔 다발의 가운데 줄을 납작한 띠로 편다. 다발은 뒤섞인 순서라 앞에서부터 일부만 그려도 고르게 성기다 */
function strandGeo(g) {
  if (g.userData.st) return g.userData.st; const { k, n } = g.userData.x, A = g.attributes, P = A.position.array, M = A.normal.array, C = A.aC.array, J = A.skinIndex.array, W = A.skinWeight.array, N = n * k * 2, pos = new Float32Array(N * 3), off = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), col = new Uint8Array(N * 4), jn = new Uint8Array(N * 4), wg = new Uint8Array(N * 4), I = new (N > 65535 ? Uint32Array : Uint16Array)(n * (k - 1) * 6), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }; let q = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const o = i * k + j, a = (i * k + Math.max(0, j - 1)) * 3, b = (i * k + Math.min(k - 1, j + 1)) * 3; let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const nx = M[o * 3], ny = M[o * 3 + 1], nz = M[o * 3 + 2]; let sx = ty * nz - tz * ny, sy = tz * nx - tx * nz, sz = tx * ny - ty * nx; l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
    const s = j / (k - 1), tl = C[o * 4 + 3] / 127.5 - 1, c = Math.cos(tl), d = Math.sin(tl), w = C[o * 4 + 2] / 255 * .006 * (.3 + .7 * ss(0, .25, s)) * (1 - .7 * ss(.55, 1, s)), wx = sx * c + nx * d, wy = sy * c + ny * d, wz = sz * c + nz * d;
    for (let e = 0; e < 2; e++) { const u = o * 2 + e, g = e ? 1 : -1; pos.set([P[o * 3], P[o * 3 + 1], P[o * 3 + 2]], u * 3); off.set([wx * w * g, wy * w * g, wz * w * g], u * 3); const h = g * .42 - tl * .5; let ax = nx + sx * h, ay = ny + sy * h, az = nz + sz * h; const m = Math.hypot(ax, ay, az) || 1; nor.set([ax / m, ay / m, az / m], u * 3); uv[u * 2] = (C[o * 4 + 1] >> 2) + (e ? .98 : .02); uv[u * 2 + 1] = s; col.set([C[o * 4], tx * 127.5 + 127.5, ty * 127.5 + 127.5, tz * 127.5 + 127.5], u * 4); for (let f = 0; f < 4; f++) { jn[u * 4 + f] = J[o * 4 + f]; wg[u * 4 + f] = W[o * 4 + f]; } }
    if (j < k - 1) { const u = o * 2; I[q++] = u; I[q++] = u + 1; I[q++] = u + 2; I[q++] = u + 1; I[q++] = u + 3; I[q++] = u + 2; }
  }
  const G = new THREE.BufferGeometry(), at = (n, a, s, f) => G.setAttribute(n, new THREE.BufferAttribute(a, s, f)); at('position', pos, 3); at('aW', off, 3); at('normal', nor, 3); at('uv', uv, 2); at('aC', col, 4, true); at('skinIndex', jn, 4); at('skinWeight', wg, 4, true); G.setIndex(new THREE.BufferAttribute(I, 1)); G.userData.per = (k - 1) * 6; G.userData.n = n; return g.userData.st = G;
}
/* 입술 뒤에 숨은 이와 입안은 빛이 들지 않게 어둡게 해 둔다. 앞에서 보았을 때 다른 면에 가려진 점을 찾는다 */
function mouth(g, me) {
  if (g.userData.mouth) return; g.userData.mouth = 1; const P = g.attributes.position.array, C = g.attributes.aC, I = faces(g), q = me.mo['skin:open'], [, ey, ez] = me.eyeL; let ly = 0, n = 0; q[0].forEach((i, j) => { if (Math.abs(P[i * 3]) < .012 && P[i * 3 + 2] > ez && q[1][j * 3 + 1] < -100 && P[i * 3 + 1] > ey - .075) { ly += P[i * 3 + 1]; n++; } }); if (!n) return; ly /= n;
  const S = .0016, W = 64, H = 44, x0 = -W * S / 2, y0 = ly - .036, Z = new Float32Array(W * H).fill(-9), at = (x, y) => { const i = (x - x0) / S | 0, j = (y - y0) / S | 0; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; }, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
  for (let t = 0; t < I.length; t += 3) { for (let k = 0; k < 3; k++) { a[k] = P[I[t] * 3 + k]; b[k] = P[I[t + 1] * 3 + k]; c[k] = P[I[t + 2] * 3 + k]; } if (a[2] < ez - .04 || Math.abs(a[0]) > .05 || a[1] < y0 || a[1] > y0 + H * S) continue; for (let u = 0; u <= 6; u++) for (let w = 0; w <= 6 - u; w++) { const e = u / 6, f = w / 6, h = 1 - e - f, k = at(a[0] * h + b[0] * e + c[0] * f, a[1] * h + b[1] * e + c[1] * f); if (k >= 0) Z[k] = Math.max(Z[k], a[2] * h + b[2] * e + c[2] * f); } }
  for (let i = 0; i < P.length / 3; i++) { const k = at(P[i * 3], P[i * 3 + 1]); if (k >= 0 && Math.abs(P[i * 3]) < .034 && P[i * 3 + 1] > ly - .021 && P[i * 3 + 1] < ly + .016 && P[i * 3 + 2] > ez - .03 && P[i * 3 + 2] < Z[k] - .0045) C.array[i * 4] = 0; } C.needsUpdate = true;
}
/* 모자마다: 머리통에서 띄운 두께, 아래 경계 */
export const HATS = { start: [.0125, .16], iron: [.014, .05], snail: [.013, .3], turtle: [.014, .1], hedge: [.014, .0], owl: [.014, -.1], whale: [.012, .3], elder: [.0125, .25], smith: [.012, .15], cook: [.013, .30], shop: [.0115, .28], gem: [.012, .34] };
/* ── 머리띠에 눌린 머리카락 ── 얇은 띠 모양 모자는 띠가 지나는 자리의 머리카락만 두피 가까이 눌러, 머리카락이 띠를 덮지 않게 한다.
   머리 가운데에서 본 방위 72칸, 높이 36칸마다 머리카락이 나갈 수 있는 거리를 적어 두고, 띠에서 멀어질수록 비스듬히 풀어 준다 */
const BAND = { start: 1, snail: 1, owl: 1, whale: 1 }, NI = 72, NJ = 36, E0 = -20, DE = 3, LIM = new Map();
function radial(g, c, lo, hi) {
  const P = g.attributes.position.array, I = faces(g), p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let t = 0; t < I.length; t += 3) {
    let top = -9; for (let k = 0; k < 3; k++) { const i = I[t + k] * 3; for (let a = 0; a < 3; a++) p[k][a] = P[i + a] - c[a]; top = Math.max(top, p[k][1]); } if (top < -.05) continue; const [A, B, C] = p, n = Math.ceil(cl(Math.max(d(A, B), d(B, C), d(C, A)) / .0025, 1, 14));
    for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) { const U = u / n, W = w / n, H = 1 - U - W, x = A[0] * H + B[0] * U + C[0] * W, y = A[1] * H + B[1] * U + C[1] * W, z = A[2] * H + B[2] * U + C[2] * W, l = Math.hypot(x, y, z) || 1e-6, j = Math.floor((Math.asin(y / l) * 57.29578 - E0) / DE); if (j < 0 || j >= NJ) continue; const k = Math.floor((Math.atan2(x, z) / 6.2831853 + .5) * NI) % NI * NJ + j; if (l < lo[k]) lo[k] = l; if (l > hi[k]) hi[k] = l; }
  }
}
function limits(f, set) {
  const key = f.id + '_' + set; if (LIM.has(key)) return LIM.get(key); const c = f.m.meta.head.c, n = NI * NJ, mk = v => new Float32Array(n).fill(v), sk = mk(0), lo = mk(9), hi = mk(0), g0 = mk(9), g1 = mk(0); let R = mk(9);
  radial(f.m.parts.skin, c, mk(9), sk); radial(f.mesh.w_hat.geometry, c, lo, hi); for (const k of ['w_hat_gem', 'w_hat_leaf']) if (f.mesh[k]) radial(f.mesh[k].geometry, c, g0, g1);
  for (let k = 0; k < n; k++) { if (hi[k]) R[k] = lo[k] * .45 + hi[k] * .55 - .0018; if (g1[k]) R[k] = Math.min(R[k], g0[k] - .001); if (R[k] < 9 && sk[k]) R[k] = Math.max(R[k], sk[k] + .0008); }
  for (let e = 0; e < 5; e++) { const M = R.slice(); for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const y = j + b; if (!a && !b || y < 0 || y >= NJ) continue; M[i * NJ + j] = Math.min(M[i * NJ + j], R[(i + a + NI) % NI * NJ + y] + .09 * Math.hypot(a * 6.2831853 / NI, b * DE / 57.29578)); } R = M; }
  const o = { R, hi }; LIM.set(key, o); return o;
}
function tucked(g0, f, set, up) {
  const id = 'tk_' + set; if (g0.userData[id]) return g0.userData[id]; const { R: L, hi } = limits(f, set), { c, r } = f.m.meta.head, [q, w0] = HATS[set], P = g0.attributes.position.array, O = new Float32Array(P.length), W = g0.attributes.aW?.array.slice(), R = r.map(v => v + q + .005 + up), at = (i, j) => Math.min(L[(i % NI + NI) % NI * NJ + j], .5);
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i] - c[0], y = P[i + 1] - c[1], z = P[i + 2] - c[2], e = Math.hypot(x / R[0], y / R[1], z / R[2]), l = Math.hypot(x, y, z) || 1e-6; let k = 1; if (e > 1) { const s = cl((y / R[1] / e - w0 + .35) / .37); k = 1 + (1 / e - 1) * s * s * (3 - 2 * s); }
    const u = (Math.atan2(x, z) / 6.2831853 + .5) * NI - .5, v = (Math.asin(y / l) * 57.29578 - E0) / DE - .5, a = Math.floor(u), b = Math.floor(v);
    if (b >= 0 && b < NJ - 1) { const s = u - a, t = v - b, m = (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t; if (l * k > m) { k = m / l; if (W && hi[(Math.round(u) % NI + NI) % NI * NJ + Math.round(v)]) W[i] = W[i + 1] = W[i + 2] = 0; } }
    O[i] = c[0] + x * k; O[i + 1] = c[1] + y * k; O[i + 2] = c[2] + z * k;
  }
  const g = new THREE.BufferGeometry(); Object.assign(g.attributes, g0.attributes); g.setAttribute('position', new THREE.BufferAttribute(O, 3)); if (W) g.setAttribute('aW', new THREE.BufferAttribute(W, 3)); g.setIndex(g0.index); g.drawRange = g0.drawRange; g.userData = g0.userData; return g0.userData[id] = g;
}
const HANDS = { relax: [[.30, .42, .25], [.12, .2, .15]], grip: [[1.05, 1.42, .75], [.62, .55, .45]], fist: [[1.35, 1.6, .9], [.75, .7, .5]], open: [[.02, .08, .04], [-.05, .02, .02]], hold: [[.75, 1.05, .6], [.5, .35, .3]], pull: [[.55, 1.5, .5], [.5, .4, .3]] };
const ICO = new THREE.IcosahedronGeometry(1, 5), qa = Q(), qb = Q(), qc = Q(), va = V(), vb = V(), vc = V(), E = new THREE.Euler();
export class Folk {
  static async load(id, o = {}) {
    await A.loadAnim(); const [m, c, n, br, la] = await Promise.all([bin(`hum/${id}.bin`), L.tex(`hum/${id}_c.webp`, { srgb: 0, aniso: 8, max: o.max }), L.tex(`hum/${id}_n.jpg`, { aniso: 8, max: o.max }), 0, 0]); const f = new Folk(); f.id = id; f.m = m; f.tx = { c, n }; [f.tx.br, f.tx.la] = await Promise.all([L.tex(`hum/brow${m.meta.brow}.webp`, { srgb: 1 }), L.tex(`hum/lash${m.meta.lash}.webp`, { srgb: 1 })]); f.build(o); if (o.hair !== null) await f.hairSet(o.hair ?? m.meta.hair[0], o.hairColor); return f;
  }
  build(o) {
    const { m } = this, me = m.meta, G = this.root = new THREE.Group(); this.hit = v(new THREE.Vector4(1, .3, .2, 0)); this.b = {}; this.rest = {}; const list = me.bones.map(([n, , q]) => { const b = new THREE.Bone(); b.name = n; this.b[n] = b; this.rest[n] = V(...q); return b; });
    me.bones.forEach(([n, p, q], i) => { const b = list[i]; b.position.set(...q); if (p >= 0) { b.position.sub(this.rest[me.bones[p][0]]); list[p].add(b); } else G.add(b); b.userData.p = b.position.clone(); }); this.list = list; G.updateMatrixWorld(true); this.sk = new THREE.Skeleton(list); this.mesh = {}; this.cloth = {};
    const P = m.parts; mouth(P.skin, me); for (const k of ['skin', 'brow', 'lash']) this.morph(P[k], k); const F = this.skin = faceMat(this.tx.c, this.tx.n, { tone: o.tone, hit: this.hit }); this.add('skin', P.skin, F); this.hc = o.hairColor || [.045, .026, .018]; this.browM = hairMat(this.tx.br, { color: this.hc, hit: this.hit, brow: 1, gain: .8 }); this.add('brow', P.brow, this.browM, 0); this.add('lash', P.lash, hairMat(this.tx.la, { color: [.012, .008, .006], hit: this.hit, brow: 1 }), 0);
    this.hatU = v(new THREE.Vector4(0, 9, 0, 0)); this.hatR = v(new THREE.Vector4(1, 1, 1, 0)); this.eyeM = []; for (const s of ['L', 'R']) { const [x, y, z, r] = me['eye' + s], b = this.b['eye' + s], R = this.rest['eye' + s], mt = eyeMat({ iris: .49, pupil: .36, slit: 1, limb: .16, c1: [.020, .009, .004], c2: [.085, .040, .017], white: [.56, .52, .50], lidAO: 1, hit: this.hit, key: 'h', ...(o.eye || {}) }), e = new THREE.Mesh(ICO, mt); e.position.set(x - R.x, y - R.y, z - R.z); e.scale.setScalar(r * .985); e.castShadow = false; e.receiveShadow = true; b.add(e); this.eyeM.push(mt); }
    this.r = new Rig(this); this.hold = {}; for (const s of ['L', 'R']) { const g = me['grip' + s], h = new THREE.Group(), u = V(...g.up), p = V(...g.pal), x = V().crossVectors(u, p); h.position.set(...g.p).sub(this.rest['hand' + s]); h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, p)); this.b['hand' + s].add(h); this.hold[s] = h; } // y 는 날 방향, z 는 손바닥이 보는 쪽
    this.fit(); this.cur = A.pose(); this.from = A.pose(); this.to = A.pose(); A.sample('idle', 0, 1, this.cur); this.fk = 1; this.fd = .2; this.key = ''; this.hand = { L: [HANDS.relax, HANDS.relax, 1], R: [HANDS.relax, HANDS.relax, 1] }; this.gq = Array.from({ length: A.NB }, Q); this.t = 0; this.bl = 1 + Math.random() * 3; this.face = {}; this.sp = {}; this.lookW = 0; this.lookQ = [0, 0]; this.up = 0;
  }
  morph(g, k) { const mo = this.m.meta.mo, n = g.attributes.position.count; g.morphAttributes.position = this.m.meta.morph.map(e => { const a = new Float32Array(n * 3), q = mo[k + ':' + e]; if (q) q[0].forEach((i, j) => { a[i * 3] = q[1][j * 3] / 1e5; a[i * 3 + 1] = q[1][j * 3 + 1] / 1e5; a[i * 3 + 2] = q[1][j * 3 + 2] / 1e5; }); return new THREE.BufferAttribute(a, 3); }); g.morphTargetsRelative = true; }
  add(k, geo, mat, cast = 1) { const s = new THREE.SkinnedMesh(geo, mat); s.bind(this.sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = !!cast; s.receiveShadow = true; this.root.add(s); this.mesh[k] = s; return thinOn(s, this.root); }
  async hairSet(h, c) { for (const k of ['hair', 'strand']) if (this.mesh[k]) { this.root.remove(this.mesh[k]); delete this.mesh[k]; } if (c) { this.hc = c; this.browM.uHc.value.setRGB(...c); } this.hairN = h; if (!h) return; const [g, t] = await Promise.all([bin(`hum/${this.id}_${h}.bin`), L.tex(`hum/hair_${h}.webp`, { srgb: 0, aniso: 8 })]); if (this.hairN !== h) return; const q = { color: this.hc, hit: this.hit, hat: this.hatU, hatR: this.hatR }; this.hairM = hairMat(t, { ...q, gain: g.parts.line ? .72 : 1 }); this.add('hair', g.parts.hair, this.hairM); if (!g.parts.line) { this.press(); return; }
    /* 다발은 화면 품질과 거리에 따라 적게 그리고, 적어진 만큼 굵게 한다 */
    const G = strandGeo(g.parts.line), M = hairMat(null, { ...q, strand: 1 }), s = this.add('strand', G, M, 0); s.onBeforeRender = (r, sc, cam) => { const e = cam.matrixWorld.elements, p = this.root.position, k = cl(lod.hair * cl(5.5 / Math.hypot(e[12] - p.x, e[13] - p.y - 1.6, e[14] - p.z), .12), .06); G.drawRange.count = Math.round(G.userData.n * k) * G.userData.per; M.uWk.value = Math.min(2.4, 1 / Math.sqrt(k)); }; this.press(); }
  /* 무기 쥐기. 손에 든 자리와 등·허리에 찬 자리를 함께 정해 두고 wield 로 오간다 */
  arm(W) {
    for (const g of this.gear || []) g.o.removeFromParent(); this.W = W; const me = this.m.meta, G = this.gear = [], P = W?.parts; if (!W) return; const R = this.rest, put = (o, a, b) => { G.push({ o, a, b }); }, at = (bone, p, x, y) => { const h = new THREE.Group(); y.normalize(); x.addScaledVector(y, -x.dot(y)).normalize(); h.position.copy(p).sub(R[bone]); h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y))); this.b[bone].add(h); this.slot = this.slot || []; this.slot.push(h); return h; };
    for (const h of this.slot || []) h.removeFromParent(); this.slot = []; const back = R.chest.z - (this.id === 'm' ? .155 : .140), cy = R.chest.y;
    if (W.type === 'sword') { P.main.rotation.y = Math.PI; put(P.main, this.hold.R, at('hips', V(R.hips.x + .185, R.hips.y + .075, R.hips.z + .115), V(0, -.35, -1), V(.05, .55, .83).negate())); const g = me.gripL, p = V(...g.pal).negate(), u = V(...g.up); put(P.shield, at('handL', V(...R.handL.toArray()).lerp(R.farmL, .16).addScaledVector(p, .062), V().crossVectors(u, p), u), at('chest', V(0, cy - .03, back - .005), V(-1, 0, 0), V(0, 1, 0))); }
    else if (W.type === 'hammer') { put(P.main, this.hold.R, at('chest', V(-.06, cy - .20, back - .040), V(-.45, -.9, 0), V(.42, .9, .02).multiplyScalar(-1).negate())); }
    else { put(P.main, this.hold.L, at('chest', V(.0, cy + .02, back - .035), V(-.8, -.6, 0), V(-.6, .8, 0))); this.arrow = P.arrow; P.arrow.visible = false; this.root.add(P.arrow); }
    this.wield(this.drawn ?? true);
  }
  wield(on) { this.drawn = on; for (const g of this.gear || []) (on ? g.a : g.b).add(g.o); }
  /* 칼을 거꾸로 쥐기 */
  flip(on) { const s = this.gear?.[1]; if (this.W?.type !== 'sword' || !!on === !!this.W.flip) return; this.W.flip = on; this.W.parts.main.rotation.x = on ? Math.PI : 0; if (s) (on || !this.drawn ? s.b : s.a).add(s.o); }
  /* 두 손 무기의 왼손 자리(세계). d 는 자루를 따라 내려간 길이 */
  haft(d = -.27) { this.hold.R.updateWorldMatrix(true, false); return this.hold.R.localToWorld(V(0, d, 0)); }
  /* 모자가 누르는 자리: 머리통 타원과 아래 경계(높이) */
  hatOn(set) { const h = this.m.meta.head, q = HATS[set]; this.hatN = set; this.press(); if (!q || BAND[set]) { this.hatU.value.w = 0; return; } this.hatU.value.set(...h.c, 1); this.hatR.value.set(h.r[0] + q[0], h.r[1] + q[0], h.r[2] + q[0], q[1]); }
  press() { const M = this.mesh, set = BAND[this.hatN] && M.w_hat ? this.hatN : ''; for (const k of ['hair', 'strand']) { const o = M[k]; if (!o) continue; const g = o.userData.g0 ||= o.geometry; o.geometry = set ? tucked(g, this, set, k === 'strand' ? .0015 : 0) : g; } }
  /* 자료 뼈대의 팔다리 방향에 우리 뼈대를 맞추는 회전 */
  fit() {
    this.al = A.NAMES.map(() => null); const B = n => V(...A.BIND[n]), R = this.rest, D = (n, c, s) => { const d0 = V().subVectors(R[c], R[n]).normalize(), s0 = V().subVectors(B(c), B(n)).normalize(); this.al[A.NAMES.indexOf(n)] = Q().setFromUnitVectors(d0, s0); };
    for (const s of ['L', 'R']) { D('uarm' + s, 'farm' + s); D('farm' + s, 'hand' + s); D('thigh' + s, 'calf' + s); D('calf' + s, 'foot' + s); const g = this.m.meta['grip' + s], sg = s === 'L' ? 1 : -1, fd = V().subVectors(R['md1' + s], R['hand' + s]).normalize(); this.al[A.NAMES.indexOf('hand' + s)] = turn(fd, V(...g.pal), V(sg, 0, 0), V(0, -1, 0), Q());
      this['ax' + s] = V().crossVectors(fd, V(...g.pal)).normalize(); const th = V().subVectors(R['th3' + s], R['th2' + s]).normalize(); this['tx' + s] = V().crossVectors(th, V(...g.pal).multiplyScalar(.75).addScaledVector(V(...g.up), -.9)).normalize(); const f0 = V().subVectors(R['toe' + s], R['foot' + s]).normalize(), f1 = V().subVectors(B('toe' + s), B('foot' + s)).normalize(); this.al[A.NAMES.indexOf('foot' + s)] = Q().setFromUnitVectors(f0, f1); }
    this.legK = (R.thighL.y - R.footL.y) / (A.BIND.thighL[1] - A.BIND.footL[1]);
  }
  setHand(s, n, w = 1) { const h = this.hand[s], p = HANDS[n] || n; if (h[1] !== p) { h[0] = this.hv?.[s] || h[1]; h[1] = p; h[2] = 0; } }
  /* 이번 장면의 자세를 정한다. key 가 바뀌면 fade 초 동안 부드럽게 넘어간다 */
  play(key, fade, fn) { if (key !== this.key) { A.copy(this.cur, this.from); this.key = key; this.fk = 0; this.fd = fade || .001; } fn(this.to); }
  /* dt 초 지난 모습. o: gy(x,z) 땅 높이, look 바라볼 곳(세계), lh 왼손이 잡을 곳(세계), after(r) 뒤에 덧붙일 것 */
  step(dt, o = {}) {
    this.t += dt; this.fk = Math.min(1, this.fk + dt / this.fd); const e = this.fk * this.fk * (3 - 2 * this.fk); A.mix(this.from, this.to, e, this.cur); const r = this.r, N = A.NAMES, g = this.gq, q = this.cur.q; r.clear();
    for (let i = 0; i < N.length; i++) { qa.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]); const p = A.PARENT[i]; if (p < 0) g[i].copy(qa); else g[i].multiplyQuaternions(g[p], qa); }
    if (o.lean) { qb.setFromEuler(E.set(o.lean[0], o.lean[1], o.lean[2], 'YXZ')); for (const n of ['spine1', 'spine2', 'chest']) this.pre(N.indexOf(n), qc.identity().slerp(qb, .34)); }
    if (o.aim) { for (const n of ['spine1', 'spine2', 'chest']) this.pre(N.indexOf(n), qc.setFromEuler(E.set(-o.aim[0] / 3, o.aim[1] / 3, 0, 'YXZ'))); }
    /* 고개 돌리기 */
    { const hi = N.indexOf('head'), want = o.look ? 1 : 0; this.lookW += (want - this.lookW) * Math.min(1, dt * 6); if (o.look) { va.copy(o.look); this.root.worldToLocal(va); va.sub(this.rest.head); const ya = Math.atan2(va.x, va.z), pi = Math.atan2(va.y, Math.hypot(va.x, va.z)); if (Math.abs(ya) < 2.1) { this.lookQ[0] += (cl(ya, -1.15, 1.15) - this.lookQ[0]) * Math.min(1, dt * 7); this.lookQ[1] += (cl(pi, -.5, .55) - this.lookQ[1]) * Math.min(1, dt * 7); } } if (this.lookW > .01) { va.set(0, 0, 1).applyQuaternion(g[hi]); const y0 = Math.atan2(va.x, va.z), p0 = Math.asin(cl(va.y, -1, 1)), dy = cl(Math.atan2(Math.sin(this.lookQ[0] - y0), Math.cos(this.lookQ[0] - y0)), -1.2, 1.2) * this.lookW, dp = cl(this.lookQ[1] - p0, -.6, .6) * this.lookW * .8; qb.setFromEuler(E.set(-dp * .5, dy * .4, 0, 'YXZ')); this.pre(N.indexOf('neck'), qb); qb.setFromEuler(E.set(-dp * .5, dy * .55, 0, 'YXZ')); g[hi].premultiply(qb); } }
    for (let i = 0; i < N.length; i++) { qa.copy(g[i]); if (this.al[i]) qa.multiply(this.al[i]); r.abs(N[i], qa); } const h = this.cur.h, k = this.legK; r.mov('hips', h[0] * k, h[1] * k + (o.dy || 0), h[2] * k);
    for (const s of ['L', 'R']) this.fingers(s, dt);
    r.solve(); if (o.gy) this.ground(o.gy, dt, o.stick ?? 1); if (o.after) { o.after(r, this); r.solve(); }
    if (o.lh) { r.solve(); va.copy(o.lh.p); this.root.worldToLocal(va); if (o.lh.q) { qa.copy(this.root.quaternion).invert().multiply(o.lh.q); } r.at('uarm' + (o.lh.s || 'L'), vb); vc.set(o.lh.s === 'R' ? -.5 : .5, -.9, -.35); r.leg('uarm' + (o.lh.s || 'L'), 'farm' + (o.lh.s || 'L'), 'hand' + (o.lh.s || 'L'), va, vc.normalize(), o.lh.q ? qa.clone() : null); }
    for (const s of ['L', 'R']) this.twist(s); this.sway(dt); r.apply(); this.wink(dt);
  }
  pre(i, q) { const g = this.gq; for (let j = i; j < g.length; j++) { let p = j; while (p >= 0 && p !== i) p = A.PARENT[p]; if (p === i) g[j].premultiply(q); } }
  fingers(s, dt) {
    const h = this.hand[s], r = this.r; h[2] = Math.min(1, h[2] + dt * 7); const w = h[2], a = h[0], b = h[1], M = (i, j) => a[i][j] + (b[i][j] - a[i][j]) * w; this.hv = this.hv || {}; this.hv[s] = [[M(0, 0), M(0, 1), M(0, 2)], [M(1, 0), M(1, 1), M(1, 2)]]; const [F, T] = this.hv[s], ax = this['ax' + s];
    ['ix', 'md', 'rg', 'pk'].forEach((f, i) => { for (let j = 0; j < 3; j++) { const k = r.ix[f + (j + 1) + s]; r.q[k].setFromAxisAngle(ax, F[j] * (1 + (i - 1) * .06)); } }); for (let j = 0; j < 3; j++) r.q[r.ix['th' + (j + 1) + s]].setFromAxisAngle(this['tx' + s], T[j]);
  }
  /* 손목을 돌릴 때 팔뚝이 절반 따라 돈다 */
  twist(s) { const r = this.r; r.solve(); const f = r.qm[r.ix['farm' + s]], h = r.qm[r.ix['hand' + s]], ax = va.subVectors(this.rest['hand' + s], this.rest['farm' + s]).normalize(); qa.copy(f).invert().multiply(h).multiply(this.hb?.[s] || (this.hb = this.hb || {}, this.hb[s] = Q())); const d = qa.x * ax.x + qa.y * ax.y + qa.z * ax.z; qb.set(ax.x * d, ax.y * d, ax.z * d, qa.w); if (qb.lengthSq() < 1e-6) return; qb.normalize(); if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); qc.identity().slerp(qb, .55); r.q[r.ix['ftw' + s]].copy(qc); }
  /* 비탈에 발 딛기 */
  ground(gy, dt, w) {
    const r = this.r, R = this.root, c = Math.cos(R.rotation.y), s = Math.sin(R.rotation.y), y0 = R.position.y, off = {}; let lo = 0; for (const k of ['L', 'R']) { r.at('foot' + k, va); const x = R.position.x + va.x * c + va.z * s, z = R.position.z - va.x * s + va.z * c; off[k] = cl(gy(x, z) - y0, -.45, .45) * w; lo = Math.min(lo, off[k]); } this.lo = (this.lo ?? lo) + (lo - (this.lo ?? lo)) * Math.min(1, dt * 14); r.t[0].y += this.lo; const F = {}; for (const k of ['L', 'R']) F[k] = r.at('foot' + k, V()); r.solve();
    for (const k of ['L', 'R']) { const f = F[k]; f.y += off[k]; if (Math.abs(off[k] - this.lo) < .004) continue; r.at('calf' + k, va); r.at('thigh' + k, vb); vc.copy(va).sub(vb); const m = r.at('foot' + k, V()).sub(vb); const pole = vc.addScaledVector(m, -vc.dot(m) / Math.max(1e-6, m.lengthSq())); if (pole.lengthSq() < 1e-5) pole.set(0, 0, 1); r.leg('thigh' + k, 'calf' + k, 'foot' + k, f, pole.normalize().clone(), r.qm[r.ix['foot' + k]].clone()); r.solve(); }
  }
  /* 머리꼬리·망토·치맛자락: 끝점이 늦게 따라온다 */
  sway(dt) {
    const r = this.r; r.solve(); this.root.updateMatrixWorld(); dt = Math.min(dt, .05); const S = [['hr1', 'hr2', .10, 60, 7], ['hr2', 'hr3', .10, 40, 6], ['cp1', 'cp2', .3, 34, 6], ['cp2', 'cp3', .3, 26, 5], ['skFL', 'slFL', .25, 55, 8], ['skFR', 'slFR', .25, 55, 8], ['skBL', 'slBL', .25, 45, 7], ['skBR', 'slBR', .25, 45, 7]];
    for (const [n, c, w, k, d] of S) {
      const i = r.ix[n], L0 = va.subVectors(this.rest[c], this.rest[n]).length(); const base = r.at(n, V()); this.root.localToWorld(base); const par = r.qm[r.par[i]]; vb.subVectors(this.rest[c], this.rest[n]).applyQuaternion(par).applyQuaternion(this.root.quaternion).normalize(); /* 원래 방향과 중력 */ vb.lerp(vc.set(0, -1, 0), w).normalize(); const tgt = V().copy(base).addScaledVector(vb, L0); let q = this.sp[n]; if (!q || q.p.distanceTo(tgt) > 2.5) q = this.sp[n] = { p: tgt.clone(), v: V() };
      q.v.addScaledVector(vc.subVectors(tgt, q.p), k * dt).multiplyScalar(Math.exp(-d * dt)); if (this.wind) q.v.addScaledVector(this.wind, dt); q.p.addScaledVector(q.v, dt); vc.subVectors(q.p, base).normalize(); if (n[0] === 's') { /* 급히 앉아도 치마가 뒤집히지 않는다 */ const co = vc.dot(vb), an = Math.acos(cl(co, -1, 1)); if (an > .72) { vc.addScaledVector(vb, -co).normalize().multiplyScalar(Math.sin(.72)).addScaledVector(vb, Math.cos(.72)); q.v.multiplyScalar(.8); } } q.p.copy(base).addScaledVector(vc, L0); const inv = qa.copy(this.root.quaternion).invert(); vc.applyQuaternion(inv); vb.subVectors(this.rest[c], this.rest[n]).applyQuaternion(par).normalize(); qb.setFromUnitVectors(vb, vc);
      if (n.startsWith('sk')) { const th = r.qm[r.ix[(n[2] === 'F' ? 'thigh' : 'thigh') + n[3]]], f = n[2] === 'F' ? 1 : -1; vb.set(0, 0, 1).applyQuaternion(th); const lift = V(0, -1, 0).applyQuaternion(th).z; const cz = vc.z * f, lz = lift * f; if (lz > cz) { vb.copy(vc); vb.z = lz * f; vb.normalize(); qb.setFromUnitVectors(va.subVectors(this.rest[c], this.rest[n]).applyQuaternion(par).normalize(), vb); } }
      r.abs(n, qc.multiplyQuaternions(qb, par)); r.solve(i);
    }
  }
  /* 눈 깜박임과 표정 */
  wink(dt) { this.bl -= dt; if (this.bl < -.16) this.bl = 1.6 + Math.random() * 3.6; const b = this.bl < 0 ? Math.sin(Math.min(1, -this.bl / .16) * Math.PI) : 0, M = this.m.meta.morph, f = this.face; for (const k of ['skin', 'brow', 'lash']) { const a = this.mesh[k].morphTargetInfluences; M.forEach((n, i) => { const t = n === 'blink' ? Math.max(b, f.blink || 0) : f[n] || 0; a[i] += (t - a[i]) * (n === 'blink' ? 1 : Math.min(1, dt * 9)); }); } }
}
