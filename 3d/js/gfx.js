/* 화면 그리기: 빛과 그림자, 접촉 그늘(AO), 빛줄기, 번짐(블룸), 색 보정, 외곽 다듬기. 화질 단계도 여기에 있다. */
import * as THREE from '../lib/three.module.js';
import { SunLight } from '../lib/SunLight.js'; import { SunMap } from './sun.js'; import { thin } from './model.js';
import { U, SUNV } from './mat.js';
{ /* 그림자 가장자리: 점무늬 없이 매끈한 5x5 거르기 */
  const c = THREE.ShaderChunk.shadowmap_pars_fragment, a = c.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), b = c.indexOf('* 0.2;', a); if (a < 0 || b < 0) throw Error('pcf');
  THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, a) + 'shadow = pcf5( shadowMap, shadowCoord.xyz );' + c.slice(b + 6);
  THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('float interleavedGradientNoise( vec2 position ) {', `float pcf5(sampler2DShadow m,vec3 c){vec2 S=vec2(textureSize(m,0)),T=1./S,uv=c.xy*S,b=floor(uv+.5);float s=uv.x+.5-b.x,t=uv.y+.5-b.y;b=(b-.5)*T;vec3 uw=vec3(4.-3.*s,7.,1.+3.*s),u=vec3((3.-2.*s)/uw.x-2.,(3.+s)/7.,s/uw.z+2.)*T.x,vw=vec3(4.-3.*t,7.,1.+3.*t),v=vec3((3.-2.*t)/vw.x-2.,(3.+t)/7.,t/vw.z+2.)*T.y;
return (vw.x*(uw.x*texture(m,vec3(b+vec2(u.x,v.x),c.z))+uw.y*texture(m,vec3(b+vec2(u.y,v.x),c.z))+uw.z*texture(m,vec3(b+vec2(u.z,v.x),c.z)))+vw.y*(uw.x*texture(m,vec3(b+vec2(u.x,v.y),c.z))+uw.y*texture(m,vec3(b+vec2(u.y,v.y),c.z))+uw.z*texture(m,vec3(b+vec2(u.z,v.y),c.z)))+vw.z*(uw.x*texture(m,vec3(b+vec2(u.x,v.z),c.z))+uw.y*texture(m,vec3(b+vec2(u.y,v.z),c.z))+uw.z*texture(m,vec3(b+vec2(u.z,v.z),c.z))))/144.;}
float interleavedGradientNoise( vec2 position ) {`);
}
export const LEVEL = {
  0: { n: '가볍게', res: .62, msaa: 0, shadow: 1024, far: 38, ao: 0, rays: 0, grass: .22, tree: .55, fx: .5, refl: 0 },
  1: { n: '보통', res: .8, msaa: 2, shadow: 1536, far: 48, ao: 1, rays: 0, grass: .45, tree: .75, fx: .8, refl: 0 },
  2: { n: '높음', res: 1, msaa: 4, shadow: 2048, far: 60, ao: 1, rays: 1, grass: .8, tree: 1, fx: 1, refl: 1 },
  3: { n: '최고', res: 1, msaa: 4, shadow: 3072, far: 72, ao: 1, rays: 1, grass: 1.25, tree: 1.25, fx: 1.2, refl: 1 },
};
const VS = `varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const JIT = { value: new THREE.Vector2() };
const mk = (f, u, d) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + f, uniforms: { ...Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), uJ: JIT }, depthTest: false, depthWrite: false, defines: d || {}, toneMapped: false });
const LIN = `uniform highp sampler2D tD;uniform vec4 uP;float lin(float z){return uP.w/(z*2.-1.+uP.z);}vec3 vpos(vec2 u){float d=lin(textureLod(tD,u,0.).x);return vec3((u*2.-1.)/uP.xy*d,-d);}
uniform vec2 uJ;float b4(vec2 p){ivec2 i=ivec2(p+uJ)&3;const int M[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(M[i.y*4+i.x])+.5)/16.;}`;
/* 둘째 번에 그리는 재질이 함께 쓰는 값 */
export const V2 = { tScene: { value: null }, tDepth: { value: null }, uProj: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2() }, uSS: { value: 1 }, uVP: { value: new THREE.Matrix4() } };
export const V2G = `uniform highp sampler2D tDepth;uniform sampler2D tScene;uniform vec4 uProj;uniform vec2 uRes;uniform float uSS;float linZ(float z){return uProj.w/(z*2.-1.+uProj.z);}`;
/* 화소 안의 어디를 볼지 장면마다 조금씩 옮긴다 */
const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; }, HAL = Array.from({ length: 16 }, (_, i) => [hal(i + 1, 2), hal(i + 1, 3)]), M4 = new THREE.Matrix4();
export class Gfx {
  constructor(canvas, level = 2) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(55, 16 / 9, .12, 2600);
    this.sun = new SunLight(0xffffff, 4); this.sun.castShadow = true; this.sun.shadow = new SunMap(); this.scene.add(this.sun);
    this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .035; this.sun.shadow.radius = 1.6;
    this.tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.tri.frustumCulled = false;
    this.fs = new THREE.Scene(); this.fs.add(this.tri); this.fc = new THREE.Camera();
    this.grade = { key: .2, adapt: .6, adMax: 2, exp: 1, sat: 1.06, con: 1.05, tint: new THREE.Color(1, 1, 1), shadow: new THREE.Color(0, 0, 0), vig: .32, bloom: .055, rays: .5, dof: 0, focus: 8, grain: .0035, fade: 0, hurt: 0, flash: 0, flashC: new THREE.Color(1, .97, .92), gray: 0 };
    this.over = true; this.taa = true; this.hi = 0; this.pv = new THREE.Matrix4(); this.mov = []; this.sun.layers.enableAll(); this.mats(); this.setLevel(level); this.scaleDyn = 1; this.w = this.h = 0;
  }
  setLevel(l) { this.level = l; const q = this.q = { ...LEVEL[l] }; this.sun.shadow.mapSize.set(q.shadow, q.shadow); this.sun.shadow.every = [4, 3, 2, 1][l]; thin.tx = q.shadow; this.sun.shadow.camera.far = q.far; if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } U.uFar.value.set(q.far * .8, q.far * .98); this.w = 0; }
  size(w, h, dpr = 1) {
    const s = this.q.res * this.scaleDyn, W = Math.max(64, Math.round(w * dpr * s)), H = Math.max(64, Math.round(h * dpr * s)), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (W === this.w && H === this.h && cw === this.cw && ch === this.ch) return;
    this.w = W; this.h = H; this.cw = cw; this.ch = ch; this.r.setSize(cw, ch, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const k of ['hdr', 'dcp', 'ldr', 'cmp', 'ao', 'ao2', 'ray', 'ray2']) this[k]?.dispose(); this.his?.forEach(b => b.dispose()); this.dcp = null; this.bl?.forEach(b => b.dispose());
    const RT = (w, h, o) => { const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); t.texture.generateMipmaps = false; return t; };
    const DT = () => { const t = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); t.minFilter = t.magFilter = THREE.NearestFilter; return t; }, dt = DT();
    this.hdr = RT(W, H, { depthBuffer: true, samples: this.q.msaa, depthTexture: dt }); if (!this.q.msaa) this.dcp = RT(W, H, { depthBuffer: true, depthTexture: DT(), type: THREE.UnsignedByteType }); this.cmp = RT(W, H); this.ldr = RT(W, H, { type: THREE.UnsignedByteType }); this.his = [RT(W, H), RT(W, H)]; this.fresh = 1;
    const w2 = W >> 1, h2 = H >> 1; this.ao = RT(w2, h2, { type: THREE.UnsignedByteType }); this.ao2 = RT(w2, h2, { type: THREE.UnsignedByteType }); this.ray = RT(w2, h2); this.ray2 = RT(w2, h2);
    this.bl = []; let bw = w2, bh = h2; for (let i = 0; i < 6 && bw > 8 && bh > 8; i++) { this.bl.push(RT(bw, bh)); bw >>= 1; bh >>= 1; }
  }
  mats() {
    this.mCp = mk(`uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vUv);}`, { t: null });
    this.mAO = mk(LIN + `uniform vec2 uPx;uniform float uR;void main(){vec3 P=vpos(vUv);if(-P.z>90.){gl_FragColor=vec4(1.);return;}
vec3 a=vpos(vUv+vec2(uPx.x,0.))-P,b=P-vpos(vUv-vec2(uPx.x,0.)),c=vpos(vUv+vec2(0.,uPx.y))-P,d=P-vpos(vUv-vec2(0.,uPx.y));
vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float ph=b4(gl_FragCoord.xy)*1.0472,js=b4(gl_FragCoord.yx+vec2(1.,2.));float o=0.,o2=0.;
float rs=min(.32,uR*uP.y*.5/-P.z);for(int i=0;i<6;i++){float t=ph+float(i)*1.0472;vec2 D=vec2(cos(t),sin(t))*vec2(uP.x/uP.y,1.);
for(int j=0;j<4;j++){float f=(float(j)+.35+js*.65)/4.;f*=f;vec3 v=vpos(vUv+D*rs*f)-P;float l2=dot(v,v);float w=max(0.,1.-l2/(uR*uR));o+=max(0.,dot(N,v)*inversesqrt(l2+1e-5)-.09)*w;}}
o/=24.;gl_FragColor=vec4(clamp(1.-o*3.1,0.,1.),0.,0.,1.);}`, { tD: null, uP: new THREE.Vector4(), uPx: new THREE.Vector2(), uR: 1.5 });
    this.mBl = mk(LIN + `uniform sampler2D t;uniform vec2 uPx;void main(){float d=lin(textureLod(tD,vUv,0.).x);vec4 s=vec4(0.);float w=0.;for(int y=-2;y<=1;y++)for(int x=-2;x<=1;x++){vec2 u=vUv+vec2(x,y)*uPx;float e=lin(textureLod(tD,u,0.).x);float k=exp(-abs(e-d)/(d*.035+.04));s+=textureLod(t,u,0.)*k;w+=k;}gl_FragColor=w>0.?s/w:texture2D(t,vUv);}`, { tD: null, t: null, uP: new THREE.Vector4(), uPx: new THREE.Vector2() });
    this.mRay = mk(LIN + `uniform sampler2DShadow tS;uniform mat4 uM[2];uniform vec4 uC[2];uniform mat4 uCam;uniform vec3 uE,uL,uCol;uniform vec4 uH;uniform sampler2D uLand;uniform vec4 uRect;
void main(){vec3 vp=vpos(vUv);float D=min(length(vp),uH.w);vec3 V=normalize((uCam*vec4(normalize(vp),0.)).xyz);float zf=-normalize(vp).z;float j=b4(gl_FragCoord.xy);const int N=18;float s=0.;float dt=D/float(N);
for(int i=0;i<N;i++){float t=(float(i)+j)*dt;vec3 p=uE+V*t;float z=t*zf;float sh=1.;for(int c=1;c>=0;c--)if(z<uC[c].y){vec4 q=uM[c]*vec4(p,1.);sh=textureLod(tS,q.xyz,0.);}
if(z>=uC[1].y)sh=textureLod(uLand,(p.xz-uRect.xy)*uRect.z,0.).r;s+=sh*exp(-max(0.,p.y-uH.x)*uH.y)*dt;}
float m=dot(V,uL);float g=.76;float ph=(1.-g*g)/pow(1.+g*g-2.*g*m,1.5)*.07+.006;gl_FragColor=vec4(uCol*s*ph*uH.z,1.);}`, { tD: null, tS: null, uP: new THREE.Vector4(), uM: [new THREE.Matrix4(), new THREE.Matrix4()], uC: [new THREE.Vector4(), new THREE.Vector4()], uCam: new THREE.Matrix4(), uE: new THREE.Vector3(), uL: new THREE.Vector3(), uCol: new THREE.Color(), uH: new THREE.Vector4(0, .08, .02, 60), uLand: null, uRect: null });
    this.mCmp = mk(LIN + `uniform sampler2D tC,tA,tR;uniform vec2 uK;uniform vec4 uF;void main(){vec4 c=texture2D(tC,vUv);float d=lin(textureLod(tD,vUv,0.).x);
if(uK.x>0.){float a=texture2D(tA,vUv).r;float l=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,1.,max(smoothstep(.5,2.2,l)*.6,smoothstep(9.,34.,d)));c.rgb*=mix(vec3(1.),vec3(a)+vec3(.06,.02,0.)*(1.-a)*a,uK.x);}
if(uK.y>0.){vec3 r=texture2D(tR,vUv).rgb*uK.y;c.rgb+=r/(1.+dot(r,vec3(.3,.5,.2))*1.6);}gl_FragColor=vec4(min(c.rgb,vec3(60.)),clamp((d-uF.x)*uF.y,-1.,1.)*.5+.5);}`, { tC: null, tA: null, tR: null, tD: null, uP: new THREE.Vector4(), uK: new THREE.Vector2(1, 1), uF: new THREE.Vector4(8, .05, 0, 0) });
    this.mDn = mk(`uniform sampler2D t;uniform vec2 uPx;uniform float uTh;vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*uPx).rgb;return uTh>0.?c/(1.+dot(c,vec3(.2126,.7152,.0722))*.18):c;}
void main(){vec3 a=s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));vec3 b=s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)),c=s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2));gl_FragColor=vec4(max(a*.125+s(vec2(0))*.125+b*.0625+c*.03125,vec3(0.)),1.);}`, { t: null, uPx: new THREE.Vector2(), uTh: 0 });
    this.mLum = mk(`uniform sampler2D t,tO;uniform float uK;void main(){float s=0.,w=0.;for(int y=0;y<6;y++)for(int x=0;x<8;x++){vec2 u=(vec2(x,y)+.5)/vec2(8.,6.);float k=1.-.6*length(u-.5);s+=log(max(1e-4,dot(textureLod(t,u,0.).rgb,vec3(.2126,.7152,.0722))))*k;w+=k;}float l=s/w;gl_FragColor=vec4(mix(texture2D(tO,vec2(.5)).r,l,uK),0.,0.,1.);}`, { t: null, tO: null, uK: 1 });
    this.lum = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.li = 0; this.lumOn = 0;
    this.mUp = mk(`uniform sampler2D t;uniform vec2 uPx;uniform float uK;void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=(texture2D(t,vUv+vec2(uPx.x,0.)).rgb+texture2D(t,vUv-vec2(uPx.x,0.)).rgb+texture2D(t,vUv+vec2(0.,uPx.y)).rgb+texture2D(t,vUv-vec2(0.,uPx.y)).rgb)*2.;c+=texture2D(t,vUv+uPx).rgb+texture2D(t,vUv-uPx).rgb+texture2D(t,vUv+vec2(uPx.x,-uPx.y)).rgb+texture2D(t,vUv+vec2(-uPx.x,uPx.y)).rgb;gl_FragColor=vec4(c/16.*uK,1.);}`, { t: null, uPx: new THREE.Vector2(), uK: 1 });
    this.mUp.blending = THREE.CustomBlending; this.mUp.blendSrc = THREE.OneFactor; this.mUp.blendDst = THREE.OneFactor; this.mUp.blendEquation = THREE.AddEquation;
    this.mFin = mk(`uniform sampler2D t,tB,tE;uniform vec4 uA,uB,uD;uniform vec3 uE;uniform vec3 uTint,uShd,uFl;uniform vec2 uPx;uniform float uT;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 agx(vec3 v){const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
v=A*v;v=clamp(log2(max(v,vec3(1e-6))),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;return v;}
vec3 agxO(vec3 v){const mat3 I=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return pow(max(I*v,vec3(0.)),vec3(2.2));}
vec3 aces(vec3 x){const mat3 M=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=M*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(O*x,0.,1.);}
void main(){vec2 q=vUv-.5;vec3 c=texture2D(t,vUv).rgb;
if(uD.x>0.){float z=texture2D(t,vUv).a*2.-1.;float r=clamp(abs(z)*uD.x,0.,1.)*uD.y;if(r>.4){vec3 s=c;float w=1.;for(int i=0;i<28;i++){float a=float(i)*2.39996+h(gl_FragCoord.xy)*6.28,l=sqrt((float(i)+.5)/28.);vec4 k=textureLod(t,vUv+vec2(cos(a),sin(a))*l*r*uPx,0.);float e=k.a*2.-1.;float g=e<z-.08&&abs(e)*uD.x<.25?.05:1.;g*=1.+dot(k.rgb,vec3(.2))*.4;s+=k.rgb*g;w+=g;}c=s/w;}}
vec3 b=texture2D(tB,vUv).rgb;c=mix(c,b,uA.w);float ev=exp(texture2D(tE,vec2(.5)).r);c*=uA.x*clamp(pow(uE.x/max(ev,1e-4),uE.y),1./uE.z,uE.z)*uTint;c*=1.-uB.x*smoothstep(.12,.85,dot(q,q)*1.7);
vec3 k=mix(agxO(agx(c*1.2)),aces(c*.72),.72);float l=dot(k,vec3(.2126,.7152,.0722));k=mix(vec3(l),k,uA.y*(1.-uD.w));k=pow(max(k,vec3(0.)),vec3(uA.z));k+=uShd*(1.-l)*(1.-l);
float e=smoothstep(.1,.75,length(q)*1.15);k=mix(k,vec3(.38,.01,.015)*(.4+l),e*uB.z);k=mix(k,uFl,uB.w*mix(mix(.10,1.,smoothstep(.22,.5,uB.w)),1.,smoothstep(.22,.92,length(q)*1.15)));k*=1.-uD.z;
k=pow(clamp(k,0.,1.),vec3(1./2.2));k+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*uB.y;gl_FragColor=vec4(k,dot(k,vec3(.299,.587,.114)));}`,
      { t: null, tB: null, tE: null, uE: new THREE.Vector3(.2, .6, 2), uA: new THREE.Vector4(), uB: new THREE.Vector4(), uD: new THREE.Vector4(), uTint: new THREE.Color(), uShd: new THREE.Color(), uFl: new THREE.Color(1, .97, .92), uPx: new THREE.Vector2(), uT: 0 });
    /* 지난 장면들을 겹쳐 가는 선과 점무늬를 없앤다. 카메라가 움직인 만큼 되짚어 찾고, 움직이는 몸은 몸이 옮겨 간 만큼 더 되짚는다 */
    this.mTA = mk(LIN + `uniform sampler2D t,tH,tM;uniform mat4 uIn,uPV;uniform vec2 uPx;uniform float uK;uniform vec4 uMv[8],uMd[8];
vec3 hist(vec2 u){vec2 S=1./uPx,p=u*S,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f;vec2 w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1.,w3=.5*f3-.5*f2,w2=1.-w0-w1-w3,w12=w1+w2,a=(c-1.)*uPx,b=(c+w2/w12)*uPx,d=(c+2.)*uPx;float k0=w12.x*w0.y,k1=w0.x*w12.y,k2=w12.x*w12.y,k3=w3.x*w12.y,k4=w12.x*w3.y;
return max((texture2D(tH,vec2(b.x,a.y)).rgb*k0+texture2D(tH,vec2(a.x,b.y)).rgb*k1+texture2D(tH,b).rgb*k2+texture2D(tH,vec2(d.x,b.y)).rgb*k3+texture2D(tH,vec2(b.x,d.y)).rgb*k4)/(k0+k1+k2+k3+k4),vec3(0.));}
void main(){vec3 c=texture2D(t,vUv).rgb;if(uK>=1.){gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));return;}vec2 o=vec2(0.);float zm=1.;for(int i=0;i<5;i++){vec2 e=i==0?vec2(0.):vec2(float((i&1)*2-1),float((i&2)-1))*uPx;float z=textureLod(tD,vUv+e,0.).x;if(z<zm){zm=z;o=e;}}
float d=lin(min(zm,.9999999));vec3 w=(uIn*vec4((vUv*2.-1.)/uP.xy*d,-d,1.)).xyz;float k=uK,mv=0.;if(texture2D(tM,vUv+o).a>.4){float b=1.;vec3 D=vec3(0.);for(int i=0;i<8;i++){float r=length(w-uMv[i].xyz)/max(uMv[i].w,.01);if(r<b){b=r;D=uMd[i].xyz;mv=1.;}}w-=D;}
vec4 q=uPV*vec4(w,1.);vec2 h=q.xy/q.w*.5+.5;vec3 a=vec3(0.),b=vec3(0.),mn=vec3(9.),mx=vec3(-9.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 s=textureLod(t,vUv+vec2(x,y)*uPx,0.).rgb;a+=s;b+=s*s;mn=min(mn,s);mx=max(mx,s);}a/=9.;vec3 sg=sqrt(max(b/9.-a*a,vec3(0.)));
vec3 H=hist(h),lo=max(mn,a-sg*1.35)-.004,hi=min(mx,a+sg*1.35)+.004,cc=(lo+hi)*.5,ex=(hi-lo)*.5+1e-4,v=H-cc,r=abs(v/ex);float m=max(r.x,max(r.y,r.z));if(m>1.)H=cc+v/m;vec2 dv=(h-vUv)/uPx;k=mix(k,.22,mv);k=clamp(k+min(.16,length(dv)*.006),0.,1.);if(h.x<0.||h.y<0.||h.x>1.||h.y>1.||q.w<=0.)k=1.;
vec3 R=mix(H,c,k);if(!(dot(R,vec3(1.))<1e4))R=c;gl_FragColor=vec4(R,dot(R,vec3(.299,.587,.114)));}`, { t: null, tH: null, tM: null, tD: null, uP: new THREE.Vector4(), uIn: new THREE.Matrix4(), uPV: new THREE.Matrix4(), uPx: new THREE.Vector2(), uK: .1, uMv: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, .01)), uMd: Array.from({ length: 8 }, () => new THREE.Vector4()) });
    this.mAA = mk(`uniform sampler2D t;uniform vec2 uPx;uniform float uS,uF;void main(){vec4 m=texture2D(t,vUv);float M=m.a,a=texture2D(t,vUv+vec2(-uPx.x,-uPx.y)*.5).a,b=texture2D(t,vUv+vec2(uPx.x,-uPx.y)*.5).a,c=texture2D(t,vUv+vec2(-uPx.x,uPx.y)*.5).a,d=texture2D(t,vUv+uPx*.5).a;
float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));vec2 D=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=max((a+b+c+d)*.03,.008),q=1./(min(abs(D.x),abs(D.y))+k);D=clamp(D*q,-8.,8.)*uPx;vec3 r=m.rgb;
if(uF>0.&&hi-lo>max(.045,hi*.12)){vec3 A=.5*(texture2D(t,vUv+D*(1./3.-.5)).rgb+texture2D(t,vUv+D*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,vUv-D*.5).rgb+texture2D(t,vUv+D*.5).rgb);float l=dot(B,vec3(.299,.587,.114));r=(l<lo||l>hi)?A:B;}
else if(uS>0.){vec3 n=texture2D(t,vUv+vec2(0.,uPx.y)).rgb,s=texture2D(t,vUv-vec2(0.,uPx.y)).rgb,e=texture2D(t,vUv+vec2(uPx.x,0.)).rgb,w=texture2D(t,vUv-vec2(uPx.x,0.)).rgb;vec3 mn=min(r,min(min(n,s),min(e,w))),mx=max(r,max(max(n,s),max(e,w)));vec3 am=sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(.001)),0.,1.));vec3 wt=-am*mix(.125,.2,uS);r=clamp((r+(n+s+e+w)*wt)/(1.+4.*wt),0.,1.);}
gl_FragColor=vec4(r,1.);}`, { t: null, uPx: new THREE.Vector2(), uS: .5, uF: 1 });
  }
  /* 한 겹으로 그리는 '가볍게' 화질: 그리면서 깊이를 읽을 수 없으니 깊이를 따로 떠 둔다 */
  keepDepth() { const r = this.r, g = r.getContext(), P = r.properties; if (!P.get(this.dcp).__webglFramebuffer) r.initRenderTarget(this.dcp); const S = r.state; S.bindFramebuffer(g.READ_FRAMEBUFFER, P.get(this.hdr).__webglFramebuffer); S.bindFramebuffer(g.DRAW_FRAMEBUFFER, P.get(this.dcp).__webglFramebuffer); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.DEPTH_BUFFER_BIT, g.NEAREST); S.bindFramebuffer(g.READ_FRAMEBUFFER, null); S.bindFramebuffer(g.DRAW_FRAMEBUFFER, null); }
  copy(a, b) { const u = this.mCp.uniforms; u.t.value = a.texture; this.pass(this.mCp, b); }
  /* 쓰일 셰이더를 한꺼번에 맡겨 두고, 화면을 멈추지 않은 채 다 될 때까지 기다린다. say(된 몫 0~1) */
  async prep(say) {
    const r = this.r, c = this.cam, S = this.scene, q = this.q, gl = r.getContext(), L = [[], []], of = l => ({ traverse: f => l.forEach(f), traverseVisible() { } }), old = r.getRenderTarget(), was = c.layers.mask, full = (m, to) => { r.setRenderTarget(to); r.compile(of(m.map(m => new THREE.Mesh(this.tri.geometry, m))), this.fc, this.fs); };
    S.traverse(o => { if (o.material && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) L[o.layers.mask & 2 ? 1 : 0].push(o); });
    r.setRenderTarget(this.hdr); for (const i of [0, 1]) { c.layers.set(i); r.compile(of(L[i]), c, S); } c.layers.mask = was;
    full([this.mCmp, this.mDn, this.mUp, this.mLum, this.mFin, this.mTA, ...(q.msaa ? [] : [this.mCp]), ...(q.ao ? [this.mAO, this.mBl] : []), ...(q.rays ? [this.mRay] : [])], this.ldr); full([this.mAA], null); r.setRenderTarget(old);
    const P = r.info.programs, t0 = performance.now(), n0 = P.filter(p => !p.isReady()).length; for (let n = n0; n > 0 && !gl.isContextLost() && performance.now() - t0 < 120000; n = P.filter(p => !p.isReady()).length) { say?.(1 - n / n0); await new Promise(f => setTimeout(f, 40)); } say?.(1);
  }
  pass(m, to) { this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.fs, this.fc); }
  render(time) {
    const r = this.r, c = this.cam, g = this.grade, q = this.q, P = c.projectionMatrix.elements; r.info.reset(); r.autoClear = true;
    c.updateMatrixWorld(); const PE = c.projectionMatrix.elements, p8 = PE[8], p9 = PE[9], n = this.fi = ((this.fi || 0) + 1) % 16; M4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (this.taa) { PE[8] += (HAL[n][0] - .5) * 2 / this.w; PE[9] += (HAL[n][1] - .5) * 2 / this.h; JIT.value.set(n * 5 & 3, n * 7 >> 2 & 3); U.uDz.value = n * 5.588238; } else { JIT.value.set(0, 0); U.uDz.value = 0; } SUNV.value.copy(U.uSunDir.value).transformDirection(c.matrixWorldInverse); this.sun.position.copy(U.uSunDir.value).multiplyScalar(100); this.sun.updateMatrixWorld();
    this.sun.shadow.plan(c, U.uSunDir.value); thin.k = PE[5] * this.h / 2 / [2.4, 1.5, 1, .7][this.level];
    r.setRenderTarget(this.hdr); c.layers.set(0); r.shadowMap.autoUpdate = true; r.render(this.scene, c); r.autoClear = false; r.shadowMap.autoUpdate = false;
    /* 둘째 번: 물, 꽃잎, 불빛처럼 비치는 것들. 앞에서 그린 그림과 깊이를 읽을 수 있다. */
    V2.tScene.value = this.hdr.texture; V2.tDepth.value = this.hdr.depthTexture; V2.uProj.value.set(P[0], P[5], P[10], P[14]); V2.uRes.value.set(this.w, this.h); V2.uSS.value = q.msaa ? 1 : 0; V2.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    if (this.over) { c.layers.set(1); if (!q.msaa) { this.copy(this.hdr, this.cmp); V2.tScene.value = this.cmp.texture; this.keepDepth(); V2.tDepth.value = this.dcp.depthTexture; } r.setRenderTarget(this.hdr); r.render(this.scene, c); c.layers.set(0); }
    this.tris = r.info.render.triangles; this.calls = r.info.render.calls;
    const up = m => m.uniforms.uP.value.set(P[0], P[5], P[10], P[14]), D = this.hdr.depthTexture, w2 = this.ao.width, h2 = this.ao.height;
    if (q.ao) { let u = this.mAO.uniforms; u.tD.value = D; up(this.mAO); u.uPx.value.set(1 / w2, 1 / h2); this.pass(this.mAO, this.ao2); u = this.mBl.uniforms; u.tD.value = D; u.t.value = this.ao2.texture; up(this.mBl); u.uPx.value.set(1 / w2, 1 / h2); this.pass(this.mBl, this.ao); }
    const rk = q.rays && this.sun.shadow.map ? g.rays : 0;
    if (rk > 0) {
      let u = this.mRay.uniforms; const s = this.sun.shadow; u.tD.value = D; up(this.mRay); u.tS.value = s.map.depthTexture; for (let i = 0; i < 2; i++) { u.uM.value[i].copy(s.getMatrix(i)); u.uC.value[i].copy(s._cascadeData[i]); }
      u.uCam.value.copy(c.matrixWorld); u.uE.value.copy(c.position); u.uL.value.copy(U.uSunDir.value); u.uCol.value.copy(this.sun.color).multiplyScalar(this.sun.intensity); u.uH.value.set(U.uFogP.value.z, .07, .02, Math.min(70, q.far * 1.2)); u.uLand.value = U.uLand.value; u.uRect.value = U.uRect.value;
      this.pass(this.mRay, this.ray2); u = this.mBl.uniforms; u.tD.value = D; u.t.value = this.ray2.texture; up(this.mBl); u.uPx.value.set(1 / w2, 1 / h2); this.pass(this.mBl, this.ray);
    }
    { const u = this.mCmp.uniforms; u.tC.value = this.hdr.texture; u.tD.value = D; up(this.mCmp); u.tA.value = this.ao.texture; u.tR.value = this.ray.texture; u.uK.value.set(q.ao ? 1 : 0, rk); u.uF.value.set(g.focus, 1 / Math.max(2, g.focus * 1.6), 0, 0); this.pass(this.mCmp, this.cmp); }
    let src = this.cmp; this.bl.forEach((b, i) => { const u = this.mDn.uniforms; u.t.value = src.texture; u.uPx.value.set(1 / src.width, 1 / src.height); u.uTh.value = i ? 0 : 1; this.pass(this.mDn, b); src = b; });
    { const u = this.mLum.uniforms, a = this.lum[this.li], b = this.lum[this.li ^= 1], dt = Math.min(.2, Math.max(0, (time || 0) - (this.lt || 0))); this.lt = time || 0; u.t.value = src.texture; u.tO.value = a.texture; u.uK.value = this.lumOn ? 1 - Math.exp(-dt * 1.6) : 1; this.lumOn = 1; this.pass(this.mLum, b); }
    for (let i = this.bl.length - 1; i > 0; i--) { const u = this.mUp.uniforms; u.t.value = this.bl[i].texture; u.uPx.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); u.uK.value = 1; this.pass(this.mUp, this.bl[i - 1]); }
    { const u = this.mFin.uniforms; u.t.value = this.cmp.texture; u.tB.value = this.bl[0].texture; u.tE.value = this.lum[this.li].texture; u.uE.value.set(g.key, g.adapt, g.adMax); u.uA.value.set(g.exp, g.sat, g.con, g.bloom / this.bl.length * 2.4); u.uB.value.set(g.vig, g.grain, g.hurt, g.flash); u.uD.value.set(g.dof, this.h / 90, g.fade, g.gray); u.uTint.value.copy(g.tint); u.uShd.value.copy(g.shadow); u.uFl.value.copy(g.flashC); u.uPx.value.set(1 / this.w, 1 / this.h); u.uT.value = time || 0; this.pass(this.mFin, this.ldr); }
    PE[8] = p8; PE[9] = p9; let out = this.ldr; if (this.taa) {
      const u = this.mTA.uniforms, e = c.matrixWorld.elements, L = this.lastE ||= e.slice(), jump = Math.hypot(e[12] - L[12], e[13] - L[13], e[14] - L[14]) > 3 || e[8] * L[8] + e[9] * L[9] + e[10] * L[10] < .86; for (let i = 0; i < 16; i++) L[i] = e[i]; const A = this.his[this.hi ^= 1], B = this.his[this.hi ^ 1]; u.t.value = this.ldr.texture; u.tH.value = B.texture; u.tM.value = this.hdr.texture; u.tD.value = D; up(this.mTA); u.uIn.value.copy(c.matrixWorld); u.uPV.value.copy(this.pv); u.uPx.value.set(1 / this.w, 1 / this.h); this.age = this.fresh || jump ? 0 : this.age + 1; u.uK.value = Math.max(.085, 1 / (this.age + 1)); this.fresh = 0;
      const mv = this.mov; for (let i = 0; i < 8; i++) { const m = mv[i]; if (m) { u.uMv.value[i].set(m[0], m[1], m[2], m[3]); u.uMd.value[i].set(m[4], m[5], m[6], 0); } else u.uMv.value[i].set(0, -999, 0, .01); } this.pass(this.mTA, A); out = A;
    } this.pv.copy(M4);
    { const u = this.mAA.uniforms; u.t.value = out.texture; u.uPx.value.set(1 / this.w, 1 / this.h); u.uF.value = this.taa ? 0 : 1; u.uS.value = this.taa ? (this.w < this.cw ? .75 : .4) : this.w < this.cw ? .5 : .15; this.pass(this.mAA, null); }
  }
}
