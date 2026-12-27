/* 땅: 높이 지도 -> 가까운 곳은 촘촘하고 먼 곳은 성긴 조각들. 질감 네 겹을 높이 따라 섞는다. 풀은 그래픽카드가 직접 심는다. */
import * as THREE from '../lib/three.module.js';
import { U, std, NOISE } from './mat.js'; import * as L from './load.js';
const CH = 40;
export class Land {
  constructor(g) { this.g = g; this.grp = new THREE.Group(); g.scene.add(this.grp); }
  async load(name, o) {
    const [f, hb, land, mask] = await Promise.all([L.json(`f_${name}/field.json`), L.gz(`f_${name}/h.bin`), L.tex(`f_${name}/land.webp`, { nomip: 1 }), L.tex(`f_${name}/mask.webp`, { nomip: 1 })]);
    const n = f.n, d = new Int16Array(hb, 0, n * n), H = this.H = new Float32Array(n * n), k = (f.hi - f.lo) / 65535; for (let j = 0, i = 0; j < n; j++) { let a = 0; for (let x = 0; x < n; x++, i++) { a = (a + d[i]) & 65535; H[i] = f.lo + a * k; } }
    this.D = new Uint8Array(hb, n * n * 2, f.nd * f.nd); this.f = f; this.n = n; this.cell = f.cell; this.x0 = -(n - 1) * f.cell / 2; this.size = (n - 1) * f.cell; this.water = f.water ?? -99;
    const ht = this.ht = new THREE.DataTexture(H, n, n, THREE.RedFormat, THREE.FloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;
    U.uLand.value = land; U.uHgt.value = ht; U.uRect.value.set(this.x0, this.x0, 1 / this.size, f.rooms[1]?.y || 0); mask.generateMipmaps = true; mask.minFilter = THREE.LinearMipmapLinearFilter; mask.needsUpdate = true; this.mask = { value: mask }; { const N = this.pn = 192, c = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true }); c.drawImage(mask.image, 0, 0, N, N); const d = c.getImageData(0, 0, N, N).data; this.P = Uint8Array.from({ length: N * N }, (_, i) => d[i * 4]); this.gcell(mask.image); }
    const [c, nn, li, ln] = await Promise.all([L.texArray(o.tex.map(t => `land/${t}_c.webp`), 1024, true).then(L.mine), L.texArray(o.tex.map(t => `land/${t}_n.jpg`), 1024, false).then(L.mine), L.tex(`land/${o.litter || 'petal'}_c.webp`, { srgb: 1, rep: 1, aniso: 8 }), L.tex(`land/${o.litter || 'petal'}_n.jpg`, { rep: 1 })]), ic = o.ice ? await L.tex('land/ice.jpg', { rep: 1, aniso: 8 }) : null;
    /* 계절이 땅을 타고 번지는 무대(하늘): 지금 색과 다음 색을 함께 들고, 동그라미가 커지며 갈아입는다 */
    const vv = x => ({ value: x }); this.se = o.season ? { uSe: vv(new THREE.Vector4(0, 0, 0, 0)), uSeC: vv(new THREE.Color(1, .9, .6)), uGa2: vv(new THREE.Color()), uGb2: vv(new THREE.Color()), uGc2: vv(new THREE.Color()), uSn: vv(new THREE.Vector2(0, 0)), uTa: vv(new THREE.Color(1, 1, 1)), uTb: vv(new THREE.Color(1, 1, 1)), uPet2: vv(new THREE.Vector4(1, 1, 1, 0)) } : null;
    this.build(c, nn, o, li, ln, ic); if (o.grass) this.grass(o.grass); return this;
  }
  h(x, z) { const n = this.n, a = Math.min(n - 1.001, Math.max(0, (x - this.x0) / this.cell)), b = Math.min(n - 1.001, Math.max(0, (z - this.x0) / this.cell)), i = a | 0, j = b | 0, u = a - i, v = b - j, H = this.H, q = j * n + i; return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + n] * (1 - u) + H[q + n + 1] * u) * v; }
  /* 다져진 길인가 (0~1). 발소리에 쓴다 */
  path(x, z) { const N = this.pn, i = (x - this.x0) / this.size * N | 0, j = (z - this.x0) / this.size * N | 0; return i < 0 || j < 0 || i >= N || j >= N ? 0 : this.P[j * N + i] / 255; }
  d(x, z) { const n = this.f.nd, c = this.cell * 2, a = Math.min(n - 1.001, Math.max(0, (x - this.x0) / c)), b = Math.min(n - 1.001, Math.max(0, (z - this.x0) / c)), i = a | 0, j = b | 0, u = a - i, v = b - j, H = this.D, q = j * n + i; return ((H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + n] * (1 - u) + H[q + n + 1] * u) * v) / 2 - 32; }
  nor(x, z, o = new THREE.Vector3()) { const e = .5; return o.set(this.h(x - e, z) - this.h(x + e, z), 2 * e, this.h(x, z - e) - this.h(x, z + e)).normalize(); }
  build(tc, tn, o, li, ln, ic) {
    const n = this.n, H = this.H, C = this.cell, x0 = this.x0, m = (n - 1) / CH, idx = [];
    for (const s of [1, 2, 4, 8]) {
      const a = [], w = CH + 1, q = (x, y) => y * w + x; for (let y = 0; y < CH; y += s) for (let x = 0; x < CH; x += s) a.push(q(x, y), q(x, y + s), q(x + s, y), q(x + s, y), q(x, y + s), q(x + s, y + s));
      const ed = [i => i, i => CH * w + i, i => i * w, i => i * w + CH]; ed.forEach((e, S) => { for (let i = 0; i < CH; i += s) { const A = w * w + S * w + i, B = A + s, p = e(i), r = e(i + s); a.push(p, A, r, r, A, B, p, r, A, r, B, A); } });
      idx.push(a);
    }
    /* 네 단계를 한 줄로 이어 두고 토막만 골라 그린다 */
    const ir = this.ir = []; { let at = 0; for (const a of idx) { ir.push([at, a.length]); at += a.length; } } const all = new THREE.BufferAttribute(new Uint16Array(idx.flat()), 1), use = (g, l) => { g.drawRange.start = ir[l][0]; g.drawRange.count = ir[l][1]; }; this.use = use;
    const se = this.se, mat = this.mat = std({ color: 0xffffff, roughness: 1, metalness: 0 }, { still: 1,
      key: 'land' + (ic ? 'i' : '') + (o.spark ? 's' : '') + (se ? '4' : ''), uni: { ...(se || {}), tIce: { value: ic }, uUw: { value: new THREE.Color(...(o.deep || [.16, .34, .30])) }, uSpk: { value: o.spark || 0 }, tC: { value: tc }, tN: { value: tn }, tM: this.mask, uSc: { value: new THREE.Vector4(...(o.scale || [.32, .36, .16, .3])) }, uT0: { value: new THREE.Color(...(o.tint?.[0] || [1, 1, 1])) }, uT1: { value: new THREE.Color(...(o.tint?.[1] || [1, 1, 1])) }, uT2: { value: new THREE.Color(...(o.tint?.[2] || [1, 1, 1])) }, uT3: { value: new THREE.Color(...(o.tint?.[3] || [1, 1, 1])) }, uRgh: { value: new THREE.Vector4(...(o.rough || [.95, .9, .82, .95])) }, uWl: { value: this.water }, uGg: { value: new THREE.Vector4(...(o.grass?.t || [1, 1, 1]), Math.min(.8, Math.max(o.grass?.gw || 0, 1.05 - this.g.q.grass * 1.1))) }, uPet: { value: this.pet = new THREE.Vector4(...(o.petal || [1, .8, .86, 0])) }, tLi: { value: li }, tLn: { value: ln }, uLs: { value: o.litterSize || 1 } },
      vPars: 'varying vec3 vNW;', vEnd: 'vNW=objectNormal;',
      fPars: `${se ? 'uniform vec4 uSe;uniform vec3 uSeC;uniform vec2 uSn;uniform vec3 uTa,uTb;uniform vec4 uPet2;float gSe=0.,gSd=0.;' : ''}uniform mediump sampler2DArray tC,tN;uniform sampler2D tM;uniform vec4 uSc,uRgh;uniform vec3 uT0,uT1,uT2,uT3;uniform float uWl;uniform vec4 uGg;varying vec3 vNW;vec3 lN;float lR,lH,lWet;uniform vec4 uPet;uniform sampler2D tLi,tLn,tIce;uniform float uLs,uSpk;uniform vec3 uUw;float lIc,lSp,lF;
vec2 rot(vec2 p){return mat2(.8,.6,-.6,.8)*p;}
void lay(int l,vec2 p,vec2 dx,vec2 dy,float k,float mx,inout vec3 C,inout vec3 N,inout float W,vec3 tint){vec3 c=textureGrad(tC,vec3(p,l),dx,dy).rgb,n=textureGrad(tN,vec3(p,l),dx,dy).rgb;
if(mx>.02){vec2 q=rot(p)*.61+.37;vec3 c2=textureGrad(tC,vec3(q,l),rot(dx)*.61,rot(dy)*.61).rgb,n2=textureGrad(tN,vec3(q,l),rot(dx)*.61,rot(dy)*.61).rgb;n2.xy=(n2.xy-.5)*mat2(.8,.6,-.6,.8)+.5;float a=smoothstep(.3,.7,mx+(n2.z-n.z)*.35);c=mix(c,c2,a);n=mix(n,n2,a);}
if(lF>0.){c=mix(c,textureLod(tC,vec3(p,l),10.).rgb,lF);n=mix(n,textureLod(tN,vec3(p,l),10.).rgb,lF);}
float w=k*pow(max(.02,n.z*.8+k),7.);C+=c*tint*w;N+=n*w;W+=w;}`,
      fMap: `vec3 gN=normalize(vNW);vec2 P=vW.xz;vec3 mk=texture2D(tM,(P-uRect.xy)*uRect.z).rgb;float sl=1.-gN.y;float na=vf(P*.13),nb=vf(P*.021+9.);float D=length(cameraPosition-vW);lF=smoothstep(26.,84.,D)*.85;
float kR=smoothstep(.20,.34,sl+(na-.5)*.16),kD=smoothstep(.2,.8,mk.r+(na-.5)*.5)*(1.-kR),kS=smoothstep(.38,.7,mk.g+(na-.5)*.55)*(1.-kR)*(1.-kD),kG=max(0.,1.-kR-kD-kS);
vec3 Cc=vec3(0.),Nn=vec3(0.);float Ww=0.;float mx=clamp((nb-.38)*3.,0.,1.);vec2 dx=dFdx(P),dy=dFdy(P);
if(kG>.01)lay(0,P*uSc.x,dx*uSc.x,dy*uSc.x,kG,mx,Cc,Nn,Ww,uT0);if(kD>.01)lay(1,P*uSc.y,dx*uSc.y,dy*uSc.y,kD,mx,Cc,Nn,Ww,uT1);if(kS>.01)lay(3,P*uSc.w,dx*uSc.w,dy*uSc.w,kS,mx,Cc,Nn,Ww,uT3);
vec3 tNn=Ww>0.?Nn/Ww:vec3(.5,.5,.5);vec3 wN=normalize(vec3(gN.x+(tNn.x-.5)*2.2,gN.y,gN.z+(tNn.y-.5)*2.2));
if(kR>.01){vec3 a=pow(abs(gN),vec3(5.));a/=a.x+a.y+a.z;vec3 q=vW*uSc.z,qx=dFdx(q),qy=dFdy(q);vec3 c=vec3(0.),n=vec3(0.);
if(a.y>.04){vec3 t=textureGrad(tN,vec3(q.xz,2),qx.xz,qy.xz).rgb;c+=textureGrad(tC,vec3(q.xz,2),qx.xz,qy.xz).rgb*a.y;n+=vec3(t.x-.5,0.,t.y-.5)*a.y;tNn.z=mix(tNn.z,t.z,kR*a.y);}
if(a.x>.04){vec3 t=textureGrad(tN,vec3(q.zy,2),qx.zy,qy.zy).rgb;c+=textureGrad(tC,vec3(q.zy,2),qx.zy,qy.zy).rgb*a.x;n+=vec3(0.,t.y-.5,t.x-.5)*a.x;tNn.z=mix(tNn.z,t.z,kR*a.x);}
if(a.z>.04){vec3 t=textureGrad(tN,vec3(q.xy,2),qx.xy,qy.xy).rgb;c+=textureGrad(tC,vec3(q.xy,2),qx.xy,qy.xy).rgb*a.z;n+=vec3(t.x-.5,t.y-.5,0.)*a.z;tNn.z=mix(tNn.z,t.z,kR*a.z);}
float st=.78+.3*vn(vec2(vW.y*.9+na*2.,nb*4.))+.12*vn(vec2(vW.y*4.1+na*3.,3.));float w=kR*pow(max(.02,.5+kR),7.);Cc+=c*uT2*st*w;Ww+=w;wN=normalize(mix(wN,normalize(gN+n*2.4),smoothstep(.2,.7,kR)));}
Cc/=max(Ww,1e-5);${se ? '{float q=distance(P,uSe.xy)+(vf(P*.31)-.5)*9.;gSd=q-uSe.z;gSe=uSe.z>0.?smoothstep(0.,-5.,gSd):0.;Cc*=mix(vec3(1.),mix(uTa,uTb,gSe),kG+kS);}' : ''}Cc*=.72+.56*nb;Cc*=mix(${o.spark ? '.87' : '.62'},${o.spark ? '1.03' : '1.06'},smoothstep(.0,.55,tNn.z));lH=tNn.z;lWet=clamp(texture2D(uLand,(P-uRect.xy)*uRect.z).b*1.2,0.,1.);
if(lF>0.)Cc*=1.+lF*.5*(vf(P*.19)+vf(P*.53+3.)*.7-.85);Cc*=mix(vec3(1.),uGg.rgb,smoothstep(.1,.8,mk.b)*max(uGg.w,smoothstep(34.,88.,D)*.85));
if(vW.y<uWl+.05){float u=uWl-vW.y;Cc*=mix(mix(vec3(.62,.66,.62),vec3(.9),step(.4,uUw.g)),uUw,clamp(u*.8,0.,1.));float ca=vn(P*2.6+uTime*vec2(.5,.2))+vn(P*2.9-uTime*vec2(.3,.45)+5.);Cc*=1.+.9*pow(1.-abs(ca-1.),7.)*smoothstep(0.,.35,u)*smoothstep(2.4,.8,u);}
${se ? 'vec4 pt=mix(uPet,uPet2,gSe);' : 'vec4 pt=uPet;'}if(pt.w>0.){float pd=smoothstep(.95,.30,landTex().g)*pt.w*(1.-kR*.85);float cl=smoothstep(.34,.70,vf(P*.27+4.)*.72+vf(P*1.13)*.28);pd=clamp((pd*(.10+1.45*cl)+.05*cl*min(pt.w,1.))*mix(1.45,.75,lH),0.,1.)*(1.-lWet);vec2 q=P*uLs;vec4 li=texture2D(tLi,q);float th=1.-pd;float w=.03;float c1=smoothstep(th-w,th+w,li.a)*step(.02,li.a);float av=pd*.62;float far=smoothstep(9.,34.,D);float pc=mix(c1,av,far);vec3 ln=texture2D(tLn,q).rgb;Cc=mix(Cc,li.rgb*pt.rgb*mix(1.,.92,far),pc);wN=normalize(mix(wN,normalize(vec3(gN.x+(ln.x-.5)*1.5,gN.y,gN.z-(ln.y-.5)*1.5)),pc*(1.-far)));tNn.z=mix(tNn.z,.8,pc);}
${ic ? `{lIc=smoothstep(.42,.58,lWet+(na-.5)*.12);if(lIc>.004){vec3 V=normalize(vW-cameraPosition);vec2 q=P*.105,pv=V.xz/max(.14,-V.y)*.75;vec3 s0=texture2D(tIce,q*1.9+.2).rgb,s1=texture2D(tIce,q+pv*.022).rgb,s2=texture2D(tIce,q*1.27+.37+pv*.062).rgb,s3=texture2D(tIce,q*.71+.11+pv*.13).rgb;
vec3 c=mix(vec3(.012,.058,.080),vec3(.055,.225,.275),clamp(s1.g*.75+s3.g*.25,0.,1.));c+=vec3(.50,.74,.82)*(s1.r*.62+s2.r*.34+s3.r*.18);c+=vec3(.55,.78,.84)*(s1.b*.20+s2.b*.34);float dz=vf(P*.16+3.)*.75+vf(P*1.1)*.30+vn(P*vec2(5.,1.4))*.10;float sd=smoothstep(.55,.72,dz+smoothstep(.95,.62,lWet)*.35);c=mix(c+s0.r*.10,vec3(.80,.85,.92)*(.86+.2*vn(P*9.)),sd);
Cc=mix(Cc,c,lIc);wN=normalize(mix(wN,normalize(vec3((s0.g-.5)*.05+(vn(P*1.3)-.5)*.03,1.,(s0.r-.2)*.05+(vn(P*1.3+7.)-.5)*.03)),lIc*(1.-sd*.6)));tNn.z=mix(tNn.z,.9,lIc);lH=mix(lH,.9,lIc);lIc*=1.-sd;}else lIc=0.;}lN=wN;lR=dot(vec4(kG,kD,kR,kS),uRgh);lR=mix(lR-lH*.06,.10,lIc);` : 'lIc=0.;Cc*=mix(1.,.55,lWet);lN=wN;lR=dot(vec4(kG,kD,kR,kS),uRgh);lR=mix(lR,.32,lWet*.75)-lH*.06;'}
${se ? '{float sn=mix(uSn.x,uSn.y,gSe);if(sn>0.){float c=sn*smoothstep(.10,.55,sn*1.1-.55+vf(P*.7)*.62+lH*.22)*(1.-kR*.55*smoothstep(.2,.6,sl));vec3 w=vec3(.78,.84,.93)*(.90+.16*vn(P*7.));Cc=mix(Cc,w,c);wN=normalize(mix(wN,normalize(gN+vec3(vn(P*2.1)-.5,0.,vn(P*2.1+9.)-.5)*.35),c));lN=wN;lR=mix(lR,.72,c);}}' : ''}
${o.spark ? `{vec2 g=floor(P*95.);vec3 rn=vec3(h12(g),h12(g+17.3),h12(g+41.7))-.5;vec3 H=normalize(uSunDir-normalize(vW-cameraPosition));lSp=pow(max(dot(normalize(wN+rn*1.15),H),0.),220.)*step(.62,h12(g+3.7))*smoothstep(15.,2.,D)*uSpk*(1.-lIc)*(1.-kR);}` : 'lSp=0.;'}diffuseColor.rgb*=Cc;`,
      fRough: 'roughnessFactor=clamp(lR,.08,1.);', fNor: 'normal=normalize((viewMatrix*vec4(lN,0.)).xyz);',
      fLit: `irradiance*=mix(${o.spark ? '.86' : '.55'},1.,smoothstep(0.,.5,lH));${ic ? 'radiance*=1.-lIc;' : ''}`, fEnd: (o.spark ? 'gl_FragColor.rgb+=lSp*uSunCol*gSun*.55;' : '') + (se ? '{float b=uSe.z>0.?(exp(-gSd*gSd*.9)+exp(-gSd*gSd*.10)*.35)*uSe.w:0.;gl_FragColor.rgb+=uSeC*b;}' : ''),
    });
    this.chunks = []; const w = CH + 1;
    for (let cj = 0; cj < m; cj++) for (let ci = 0; ci < m; ci++) {
      const p = new Float32Array((w * w + 4 * w) * 3), nn = new Float32Array(p.length), i0 = ci * CH, j0 = cj * CH; let lo = 1e9, hi = -1e9;
      const put = (o, i, j, dy) => { const h = H[j * n + i], a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(n - 1, j + 1); p[o] = x0 + i * C; p[o + 1] = h - dy; p[o + 2] = x0 + j * C; let nx = (H[j * n + a] - H[j * n + b]) / ((b - a) * C), nz = (H[c * n + i] - H[d * n + i]) / ((d - c) * C), l = 1 / Math.hypot(nx, 1, nz); nn[o] = nx * l; nn[o + 1] = l; nn[o + 2] = nz * l; if (h < lo) lo = h; if (h > hi) hi = h; };
      let o = 0; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++, o += 3) put(o, i0 + x, j0 + y, 0);
      for (let s = 0; s < 4; s++) for (let i = 0; i < w; i++, o += 3) put(o, i0 + (s < 2 ? i : s === 2 ? 0 : CH), j0 + (s === 0 ? 0 : s === 1 ? CH : i), 2.5);
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(p, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); ge.setIndex(all); use(ge, 0);
      const cx = x0 + (i0 + CH / 2) * C, cz = x0 + (j0 + CH / 2) * C; ge.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, (lo + hi) / 2, cz), Math.hypot(CH * C * .71, (hi - lo) / 2 + 2.5));
      const me = new THREE.Mesh(ge, mat); me.receiveShadow = true; me.castShadow = true; this.grp.add(me); const q = { me, cx, cz, y: (lo + hi) / 2, l: 0 }; this.chunks.push(q); me.onBeforeShadow = (_, o, c, s) => use(ge, Math.max(q.l, s.right > 26 ? 1 : 0)); me.onAfterShadow = () => use(ge, q.l);
    }
  }
  /* 풀밭을 여덟 미터 칸으로 나누고 칸마다 풀이 가장 빽빽한 곳의 양을 적어 둔다: 꼭 필요한 포기만 그린다 */
  gcell(im) {
    const S = this.GS = 8, cn = this.gcn = Math.ceil(this.size / S), W = im.width, H = im.height, c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); const d = c.getImageData(0, 0, W, H).data, q = W / this.size, M = this.gz = new Float32Array(cn * cn);
    for (let b = 0; b < cn; b++) for (let a = 0; a < cn; a++) { let m = 0; const i0 = Math.max(0, Math.floor(a * S * q) - 2), i1 = Math.min(W - 1, Math.ceil((a + 1) * S * q) + 1), j1 = Math.min(H - 1, Math.ceil((b + 1) * S * q) + 1); for (let j = Math.max(0, Math.floor(b * S * q) - 2); j <= j1 && m < 255; j++) for (let i = i0; i <= i1; i++) { const v = d[(j * W + i) * 4 + 2]; if (v > m) m = v; } M[b * cn + a] = Math.min(1, Math.max(0, (m / 255 - .03) / .82)); }
  }
  grass(o) {
    const mk = (seg, N, seed, bl) => {
      const g = new THREE.InstancedBufferGeometry(), p = [], id = []; let n = 0; for (let b = 0; b < bl; b++) { for (let i = 0; i <= seg; i++) { const t = i / seg; if (i < seg) p.push(-1, t, b, 1, t, b); else p.push(0, 1, b); } for (let i = 0; i < seg - 1; i++) { const a = n + i * 2; id.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } const a = n + (seg - 1) * 2; id.push(a, a + 1, a + 2); n += seg * 2 + 1; }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length), 3)); g.setIndex(id); let s = seed; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const I = new Float32Array(N * 4), side = Math.ceil(Math.sqrt(N)), ord = [...Array(N).keys()]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
      ord.forEach((c, i) => { const gx = c % side, gz = (c / side) | 0; I[i * 4] = (gx + R()) / side - .5; I[i * 4 + 1] = (gz + R()) / side - .5; I[i * 4 + 2] = R(); I[i * 4 + 3] = (i + .5) / N; }); g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); return g;
    };
    const S = this.GS;
    const base = Math.round((o.n || 4600) * this.g.q.grass); this.gb = base; const geo = [mk(4, base, 7, 4), mk(3, base, 7, 3), mk(2, base, 7, 2)];
    const uni = this.gu = { tM: this.mask, uHgt: U.uHgt, uPush: U.uPush, uGa: { value: new THREE.Color(...(o.a || [.028, .06, .012])) }, uGb: { value: new THREE.Color(...(o.b || [.13, .2, .045])) }, uGc: { value: new THREE.Color(...(o.c || [.21, .19, .07])) }, uGh: { value: new THREE.Vector4(o.h || .40, o.hv || .5, o.w || .0062, S) }, uGl: { value: new THREE.Vector4(this.g.q.grass, 13, 40, o.far || 88) }, uGs: { value: o.snow || 0 }, uGcl: { value: o.clump || 0 }, uGm: { value: o.lift || 0 }, uWl: { value: this.water }, uPet: { value: this.pet }, uLandV: U.uLand };
    const se = this.se, m = this.gm = std({ color: 0xffffff, roughness: .62, metalness: 0, side: THREE.DoubleSide }, { still: 1,
      key: 'grass' + (se ? '4' : ''), uni: { ...uni, ...(se || {}) }, trans: new THREE.Vector4(1.0, 1.05, .5, 3),
      vPars: `${se ? 'varying vec2 vSe;uniform vec4 uSe,uPet2;' : ''}attribute vec4 aI;uniform sampler2D tM,uHgt;uniform vec4 uGh,uGl;uniform vec4 uPush[6];uniform float uWl,uGcl,uGm;varying vec4 vG;varying vec2 vGs;varying float vPt;uniform vec4 uPet;uniform sampler2D uLandV;vec3 gP,gN;float gK;${NOISE}`,
      vNor: `{vec2 c=(modelMatrix*vec4(aI.x*uGh.w,0.,aI.y*uGh.w,1.)).xz;vec2 uv=(c-uRect.xy)*uRect.z;vec3 mk=textureLod(tM,uv,0.).rgb;float gh=textureLod(uHgt,uv,0.).r;float D=length(cameraPosition-vec3(c.x,gh,c.y));
float r3=h12(c*11.7+9.),pe=smoothstep(.03,.60,textureLod(tM,uv,2.4).r);vec2 bo=vec2(h12(c*5.1+position.z*7.7),h12(c*8.3+position.z*3.1));c+=(bo-.5)*.17;float r1=h12(c*7.13),r2=h12(c*3.71+5.);float cl=vf(c*.16),cs=vn(c*.9);mk.b*=mix(1.,smoothstep(.42,.66,vn(c*.85+3.7)*.65+vn(c*2.3)*.35),uGcl);
float dn=D<uGl.y?1.:D<uGl.z?mix(1.,.27,(D-uGl.y)/(uGl.z-uGl.y)):mix(.27,.045,clamp((D-uGl.z)/(uGl.w-uGl.z),0.,1.));
float dens=mk.b,dg=clamp((dens-.03)/.82,0.,1.);float k=smoothstep(0.,.10*mix(.25,1.,dg),dn*dg-aI.w)*smoothstep(uGl.w,uGl.w*.86,D);k*=step(pe*.82,h12(c*3.3+1.7));k*=smoothstep(.35,1.7,distance(cameraPosition,vec3(c.x,gh+.2,c.y)));if(gh<uWl+.02)k=0.;
float H=uGh.x*(.42+.85*r1*r1+uGh.y*cl)*(.55+.55*dens)*mix(.7,1.25,cs)*mix(1.,.40,pe)*k;float W=uGh.z*(.75+.6*r2)*min(4.6,1./sqrt(max(.05,dn)))*sqrt(1./max(uGl.x,.2));
float a=(aI.z+bo.x*.8)*6.2831;vec2 f=vec2(cos(a),sin(a));float t=position.y;float ln=(.22+.7*r2)*(.8+.6*cs);
vec2 wd=uWind.xy;float g1=vf(c*.055-wd*uTime*.62),g2=sin(uTime*(2.6+r1*2.)+r3*6.28+c.x*.8);float wb=(g1*1.35-.32+g2*.075)*uWind.z;vec2 bend=f*ln+wd*wb;
for(int i=0;i<6;i++){vec2 q=c-uPush[i].xy;float l=length(q);float s=smoothstep(uPush[i].z,uPush[i].z*.25,l)*uPush[i].w;bend=mix(bend,q/max(l,.05)*1.9,s);H*=1.-.35*s;}
float bl=length(bend);float th=min(1.35,bl*.95);vec2 bd=bend/max(bl,1e-3);float at=th*t;float R=H/max(th,.05);vec2 off=th<.06?vec2(H*t*bl*.5*t,H*t):vec2(R*(1.-cos(at)),R*sin(at));
float wd2=W*(1.-t*t*.92)*step(.0001,H);vec2 sd=vec2(-f.y,f.x);vec3 cp=vec3(c.x+bd.x*off.x,gh+off.y-.02,c.y+bd.y*off.x);vec3 toC=normalize(cameraPosition-cp);vec2 vs=normalize(vec2(-toC.z,toC.x)+1e-4);sd=normalize(mix(sd,dot(sd,vs)<0.?-vs:vs,.55*smoothstep(2.,14.,D)));
cp.xz+=sd*wd2*position.x;gP=cp;vec3 tg=normalize(vec3(bd.x*sin(at),cos(at),bd.y*sin(at)));vec3 nn=normalize(cross(vec3(sd.x,0.,sd.y),tg));nn=normalize(nn+vec3(sd.x,0.,sd.y)*position.x*.55);if(dot(nn,toC)<0.)nn=-nn;
gN=normalize(mix(nn,vec3(0.,1.,0.),mix(.42,.8,smoothstep(8.,40.,D))));vG=vec4(t,cl,r1,r2);${se ? 'float qd=distance(c,uSe.xy)+(vf(c*.31)-.5)*9.-uSe.z,sk=uSe.z>0.?smoothstep(0.,-5.,qd):0.;vSe=vec2(sk,uSe.z>0.?(exp(-qd*qd*.9)+exp(-qd*qd*.10)*.35)*uSe.w:0.);float pw=mix(uPet.w,uPet2.w,sk);' : 'float pw=uPet.w;'}vPt=pw*smoothstep(.85,.3,textureLod(uLandV,uv,0.).g)*step(r3*bo.y,.085)*step(.3,t);vGs=vec2(D,max(uGm,smoothstep(.85,.25,sqrt(uGl.x*dn)*(.35+.65*dg))*.85));}
objectNormal=(vec4(gN,0.)*modelMatrix).xyz;`,
      vPos: 'transformed=(inverse(modelMatrix)*vec4(gP,1.)).xyz;',
      fPars: `${se ? 'varying vec2 vSe;uniform vec3 uGa2,uGb2,uGc2,uSeC;uniform vec2 uSn;uniform vec4 uPet2;' : ''}uniform vec3 uGa,uGb,uGc;uniform float uGs;uniform vec4 uPet;varying vec4 vG;varying vec2 vGs;varying float vPt;`,
      fMap: `${se ? 'vec3 GA=mix(uGa,uGa2,vSe.x),GB=mix(uGb,uGb2,vSe.x),GC=mix(uGc,uGc2,vSe.x),GP=mix(uPet.rgb,uPet2.rgb,vSe.x);float GS=mix(uSn.x,uSn.y,vSe.x);' : 'vec3 GA=uGa,GB=uGb,GC=uGc,GP=uPet.rgb;float GS=uGs;'}float gFk=smoothstep(14.,58.,vGs.x)*.8,gT=mix(vG.x,.66,max(gFk,vGs.y));{float t=gT;vec3 b=mix(GB,GC,smoothstep(.45,.85,vG.y*.75+vG.z*.45));b*=mix(.72+.55*vG.w,1.,gFk);vec3 a=mix(GA,GA*1.6,vG.y);vec3 c=mix(a,b,smoothstep(0.,.9,t));c=mix(c,vec3(.82,.88,.96),GS*smoothstep(.15,.7,t+vG.z*.3));c=mix(c,GP*vec3(.95,.78,.84)*(.8+.3*vG.z),min(1.,vPt)*step(.45,t));diffuseColor.rgb=c;}`,
      trK: 'trK=vG.x;', fLit: '{float ao=mix(.22,1.,smoothstep(0.,.75,gT));irradiance*=ao;radiance*=ao*.7;reflectedLight.directDiffuse*=mix(.35,1.,smoothstep(0.,.6,gT));reflectedLight.directSpecular*=ao*.6;}', fEnd: se ? 'gl_FragColor.rgb+=uSeC*vSe.y*vG.x*1.3;' : '',
    });
    this.gpool = []; this.ggeo = geo; for (let i = 0; i < 520; i++) { const me = new THREE.Mesh(geo[0], m); me.visible = false; me.receiveShadow = true; me.matrixAutoUpdate = false; me.frustumCulled = false; this.grp.add(me); this.gpool.push(me); }
  }
  update(cam) {
    const c = cam.position, K = [.45, .75, 1, 1][this.g.level]; for (const k of this.chunks) { const d = Math.max(0, Math.hypot(k.cx - c.x, k.cz - c.z) - 17) / K, l = d < 40 ? 0 : d < 90 ? 1 : d < 170 ? 2 : 3; if (l !== k.l) { k.l = l; this.use(k.me.geometry, l); } }
    if (!this.gpool) return;
    const S = this.GS, far = 88, pm = this._pm ||= new THREE.Matrix4(), fr = this._fr ||= new THREE.Frustum(), sp = this._sp ||= new THREE.Sphere(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let u = 0; this.gt = 0;
    const a0 = Math.floor((c.x - far) / S), a1 = Math.floor((c.x + far) / S), b0 = Math.floor((c.z - far) / S), b1 = Math.floor((c.z + far) / S);
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
      const x = (a + .5) * S, z = (b + .5) * S, D = Math.hypot(x - c.x, z - c.z); if (D > far + 5 || Math.abs(x) > this.size / 2 || Math.abs(z) > this.size / 2) continue; const gm = this.gz[Math.floor((z - this.x0) / S) * this.gcn + Math.floor((x - this.x0) / S)]; if (!gm) continue; const y = this.h(x, z); sp.center.set(x, y, z); sp.radius = 7.2; if (!fr.intersectsSphere(sp)) continue;
      const d = Math.max(0, Math.hypot(x - c.x, y - c.y, z - c.z) - 5.8), dn = d < 13 ? 1 : d < 40 ? 1 + (.27 - 1) * (d - 13) / 27 : .27 + (.045 - .27) * Math.min(1, (d - 40) / 48), l = d < 9 ? 0 : d < 30 ? 1 : 2, me = this.gpool[u++]; if (!me) return;
      const ge = this.ggeo[l]; if (!me.userData.g || me.userData.l !== l) { me.userData.g = ge.clone(); me.userData.g.attributes = ge.attributes; me.userData.g.index = ge.index; me.geometry = me.userData.g; me.userData.l = l; }
      me.geometry.instanceCount = Math.ceil(this.gb * dn * gm); this.gt += me.geometry.instanceCount; const q = (a * 7 + b * 13) & 3; me.matrix.makeRotationY(q * Math.PI / 2); me.matrix.setPosition(x, 0, z); me.matrixWorld.copy(me.matrix); me.visible = true;
    }
    for (; u < this.gpool.length; u++) this.gpool[u].visible = false;
  }
}
