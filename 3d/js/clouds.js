/* 섬 아래에 깔린 구름 바다: 위에서 내려다보는 두꺼운 구름 층을 한 겹씩 파고들며 그린다 */
import * as THREE from '../lib/three.module.js';
import { U, NOISE } from './mat.js'; import { V2, V2G } from './gfx.js';
let TX = null;
function tile() {
  if (TX) return TX; const N = 256, d = new Uint8Array(N * N * 4), P = new Uint8Array(512); let s = 7; for (let i = 0; i < 256; i++) P[i] = i; for (let i = 255; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [P[i], P[j]] = [P[j], P[i]]; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const g = (h, x, y) => { const a = (h & 15) / 16 * 6.2832; return Math.cos(a) * x + Math.sin(a) * y; }, f = t => t * t * t * (t * (t * 6 - 15) + 10), pn = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = f(u), b = f(v), H = (p, q) => P[P[((p % w) + w) % w] + ((q % w) + w) % w]; const A = g(H(i, j), u, v), B = g(H(i + 1, j), u - 1, v), C = g(H(i, j + 1), u, v - 1), D = g(H(i + 1, j + 1), u - 1, v - 1); return (A + (B - A) * a) * (1 - b) + (C + (D - C) * a) * b; };
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 4) { let h = 0, a = 1, w = 4, wx = pn(i / N * 4, j / N * 4, 4) * .35, wy = pn(i / N * 4 + 1.5, j / N * 4 + 2.5, 4) * .35; for (let o = 0; o < 5; o++) { h += a * (1 - 2.1 * Math.abs(pn((i / N + wx * .12) * w, (j / N + wy * .12) * w, w))); a *= .52; w *= 2; } let q = 0; a = 1; w = 3; for (let o = 0; o < 3; o++) { q += a * pn(i / N * w + 9.2, j / N * w + 3.1, w); a *= .5; w *= 2; } d[k] = Math.max(0, Math.min(255, (h / 2 * .62 + q * .42 + .10) * 255)); d[k + 3] = 255; }
  TX = new THREE.DataTexture(d, N, N); TX.wrapS = TX.wrapT = THREE.RepeatWrapping; TX.magFilter = THREE.LinearFilter; TX.minFilter = THREE.LinearMipmapLinearFilter; TX.generateMipmaps = true; TX.anisotropy = 4; TX.needsUpdate = true; return TX;
}
export function cloudSea(g, o = {}) {
  const ge = new THREE.PlaneGeometry(1800, 1800); ge.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { ...U, ...V2, tH: { value: tile() }, uS: { value: new THREE.Vector4(o.y0 ?? -17, o.y1 ?? -4, o.scale || .0065, o.speed || .0011) }, uA: { value: new THREE.Color(...(o.sky || [.52, .62, .80])) }, uB: { value: new THREE.Color(...(o.lit || [.34, .33, .32])) }, uN: { value: g.level ? 20 : 11 } },
    vertexShader: 'varying vec3 vW;void main(){vec3 p=position+vec3(cameraPosition.x,0.,cameraPosition.z);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `${V2G}uniform sampler2D tH;uniform vec4 uS;uniform vec3 uA,uB,uSunDir,uSunCol,uFogCol,uFogSun;uniform float uTime,uN,uDz;varying vec3 vW;
float ch(vec2 p,float l){return textureLod(tH,p*uS.z+uTime*uS.w*vec2(1.,.4),l).r*.74+textureLod(tH,p*uS.z*2.9+.31+uTime*uS.w*vec2(2.1,-.8),l+1.4).r*.26;}
void main(){vec3 O=cameraPosition,V=vW-O;float D=length(V);V/=D;float dz=1./gl_FragCoord.w,sz=linZ(texture2D(tDepth,gl_FragCoord.xy/uRes).x)*D/dz;if(sz<D)discard;
float hh=uS.y-uS.x,t=D,T=1.;vec3 C=vec3(0.);float ds=max(.55+D*.012,min(hh/max(-V.y,.004),1600.)/(uN>12.?33.:13.8)),ig=fract(52.9829189*fract(dot(gl_FragCoord.xy+uDz,vec2(.06711056,.00583715))));t+=ds*ig;float lod=max(0.,log2(D*.012));vec2 L=normalize(uSunDir.xz)*7.;float m=max(dot(V,uSunDir),0.);float ph=pow(m,5.)*.9+pow(m,24.)*.8;
for(float i=0.;i<uN;i++){if(t>sz)break;vec3 p=O+V*t;if(p.y<uS.x)break;float h=ch(p.xz,lod),top=uS.x+hh*h,d=top-p.y;if(d>0.){float dn=smoothstep(0.,hh*.16,d);float sh=clamp(.62+(h-ch(p.xz+L,lod))*3.4,.12,1.25);float k=clamp((p.y-uS.x)/hh,0.,1.);vec3 c=uA*(.42+.72*k)+uSunCol*uB*sh*(.30+.85*k)*(1.+ph*(1.-dn*.6));float a=1.-exp(-dn*min(ds,(sz-t)*1.6)*.55);C+=T*a*c;T*=1.-a;if(T<.02)break;}t+=ds;ds*=1.055;}
if(sz>t)T*=smoothstep(170.,70.,D);
float far=smoothstep(180.,760.,D);float al=1.-T;if(sz>t&&al>.02){C/=al;al=mix(al,1.,smoothstep(.25,.8,al)*smoothstep(20.,90.,D));C*=al;}
vec3 fc=mix(uFogCol,uFogSun,pow(m,6.)*.6);C=mix(C,fc*al,far*.92);al*=smoothstep(860.,520.,D);C*=smoothstep(860.,520.,D);gl_FragColor=vec4(C,al);}`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const me = new THREE.Mesh(ge, m); me.position.y = 0; ge.translate(0, o.y1 ?? -4, 0); me.layers.set(1); me.frustumCulled = false; me.renderOrder = 5; g.scene.add(me); return me;
}
