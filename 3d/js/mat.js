/* 재질 공장. 모든 재질이 같은 해, 안개, 구름 그림자, 먼 그림자를 쓰도록 엔진 재질에 덧붙인다. */
import * as THREE from '../lib/three.module.js';
const v = value => ({ value });
export const U = {
  uTime: v(0), uWind: v(new THREE.Vector4(.8, .6, 1, 0)),            // 방향 xz, 세기, 돌풍
  uLand: v(null), uRect: v(new THREE.Vector4(0, 0, 1 / 384, 0)),      // 땅 빛 지도: R 해, G 하늘 트임, B 젖음, A 풀
  uHgt: v(null), uFar: v(new THREE.Vector2(48, 62)),                   // 먼 그림자로 넘어가는 거리
  uSunDir: v(new THREE.Vector3(.4, .7, .4)), uSunCol: v(new THREE.Color(1, 1, 1)),
  uFogCol: v(new THREE.Color(.7, .8, .9)), uFogSun: v(new THREE.Color(1, .9, .7)), uFogP: v(new THREE.Vector4(.004, .03, 0, 8)), // 짙기, 높이 줄어듦, 기준 높이, 시작
  uCloud: v(new THREE.Vector4(.012, .35, 0, 0)),                      // 크기, 세기
  uPush: v(Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0))),
  uHitP: v(new THREE.Vector4(0, -99, 0, 1.2)),                        // 방금 맞은 자리와 번지는 넓이
  uSee: v(new THREE.Vector4(0, 0, 0, 0)), uDz: v(0), uSeeM: v(new THREE.Vector2(0, 0)),     // 사냥꾼 자리와 틀 넓이(0 이면 끔), 비쳐 보이는 점무늬 흔들기, 몬스터 몸이 비치는 만큼(사냥꾼을 가렸을 때, 카메라가 몸에 닿을 때)
  uRimK: v(.7), uAmb: v(1), uBnc: v(new THREE.Color(.05, .045, .025)),               // 둘레 빛 세기, 땅에서 튀어 오르는 빛
};
/* 사람의 몸 가장자리에 얹는 옅은 하늘빛: 그늘이나 큰 몬스터 앞에서도 사냥꾼이 또렷하다 */
export const RIM = '{float r=1.-saturate(dot(normal,normalize(vViewPosition)));gl_FragColor.rgb+=mix(uFogCol,vec3(1.),.25)*uRimK*r*r*r*(.2+.8*smoothstep(-.5,.7,inverseTransformDirection(normal,viewMatrix).y));}';
export const NOISE = `
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
float vf(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.3)*.125+vn(p*8.3+1.7)*.125;}
`;
const COMMON_V = `
uniform float uTime;uniform vec4 uWind;uniform vec4 uRect;varying vec3 vW;
`;
const COMMON_F = `
uniform float uTime;uniform sampler2D uLand;uniform vec4 uRect;uniform vec2 uFar;uniform vec3 uSunDir,uSunCol,uFogCol,uFogSun;uniform vec4 uFogP,uCloud,uWind;uniform float uAmb,uRimK;uniform vec3 uBnc;uniform vec4 uHitP,uSee;uniform float uDz;uniform vec2 uSeeM;varying vec3 vW;
float gSun=1.;${NOISE}
/* 눈앞을 가리는 것은 스르르 비쳐 보인다. k 가 1 이면 카메라에서 사냥꾼까지의 길도 트고, 음수면 몬스터: 사냥꾼을 통째로 가렸을 때만 반쯤 비친다 */
void seeThru(float k){vec3 p=vW-cameraPosition,A=uSee.xyz-cameraPosition;float w=k<0.?uSeeM.x*.76:k>0.?.94:0.,b=k<0.?uSeeM.y*1.02:0.;k=max(k,0.);float L=max(length(A),.01),n=uSee.w>0.?1.:2.1,e=smoothstep(mix(.7,2.1*n,k),mix(.35,.8*n,k),length(p));if(b>.01)e=max(e,b*smoothstep(L+1.2,L-.2,dot(p,A)/L));if(w>.01&&uSee.w>0.){float t=dot(p,A)/L;if(t>0.&&t<L-.3)e=max(e,w*smoothstep(1.,.45,length(p-A*(t/L))/(uSee.w*mix(.45,1.,t/L))));}if(fract(52.9829189*fract(dot(gl_FragCoord.xy+uDz,vec2(.06711056,.00583715))))<e)discard;}
/* a 가 음수면 모습을 감추는 중: 눈가루처럼 흩어지고 가장자리만 반짝인다 */
float hitK(float a){if(a<0.){float n=smoothstep(.24,.76,vn(vW.xy*6.+vec2(vW.z*4.3,uTime*1.3))*.55+vn(vW.zy*13.+vec2(vW.x*7.1,uTime*2.2))*.45);if(n<-a)discard;return 1.4*smoothstep(mix(.14,.42,-a),0.,n+a);}vec3 d=vW-uHitP.xyz;return a*exp(-dot(d,d)/(uHitP.w*uHitP.w));}
float cloudSh(vec3 p){vec2 q=(p.xz-uSunDir.xz/max(uSunDir.y,.15)*p.y)*uCloud.x+uTime*vec2(.011,.006);return 1.-uCloud.y*smoothstep(.42,.72,vf(q));}
vec4 landTex(){vec2 q=(vW.xz-uRect.xy)*uRect.z;vec4 t=texture2D(uLand,q);vec2 e=smoothstep(vec2(.5),vec2(.47),abs(q-.5));return mix(vec4(1.,1.,0.,0.),t,e.x*e.y);}
vec3 wildFog(vec3 c,vec3 p){vec3 V=p-cameraPosition;float d=length(V);V/=d;float dd=max(0.,d-uFogP.w),k=uFogP.y,vy=V.y;
float a=abs(vy*k)<1e-4?dd:(1.-exp(-dd*vy*k))/(vy*k);float f=1.-exp(-uFogP.x*exp(-(cameraPosition.y-uFogP.z)*k)*max(0.,a));
float m=max(dot(V,uSunDir),0.);return mix(c,mix(uFogCol,uFogSun,pow(m,6.)*.75+pow(m,48.)*.25),clamp(f,0.,1.));}
`;
/* see: 1 나뭇잎처럼 사냥꾼을 가리면 비쳐 보인다, 2 카메라에 너무 가까울 때만, 3 집과 기둥과 바위: 사냥꾼을 가리는 곳과 코앞만, 4 큰 몬스터(userData.big) */
/* still: 땅과 집처럼 움직이지 않는 것. 화소의 투명도 칸에 0 을 적어 두면, 장면을 겹칠 때 움직이는 몸과 구별된다 */
/* o: vPars vNor vPos vEnd (꼭짓점) / fPars fMap fNor fRough fLit fEnd (화소) / trans [색, 세기, 뾰족함] / uni / key / noFog */
export function wild(m, o = {}) {
  m.defines = { ...(m.defines || {}), WILD: '' };
  const key = o.key || '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uni || {});
    const V = (a, b) => { if (!s.vertexShader.includes(a)) throw Error('v ' + a); s.vertexShader = s.vertexShader.replace(a, b); };
    const R = (a, b) => { if (!s.fragmentShader.includes(a)) throw Error('f ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    V('#include <common>', '#include <common>\n' + COMMON_V + (o.vPars || ''));
    if (o.vNor) V('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vNor);
    if (o.vPos) V('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vPos);
    V('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=worldPosition.xyz;' + (o.vEnd || ''));
    R('#include <common>', '#include <common>\n' + COMMON_F);
    R('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
${o.fPars || ''}
float wildSun(float s){
#if defined(USE_SHADOWMAP) && NUM_SUN_LIGHT_SHADOWS > 0
float d=vSunShadowWorldPosition.w;s=mix(s,${o.far || 'landTex().r'},smoothstep(uFar.x,uFar.y,d));
#endif
s*=cloudSh(vW);gSun=s;return s;}
`);
    const see = m.userData.big ? 4 : o.see; if (o.fMap || see) R('#include <map_fragment>', (see ? `seeThru(${['', '1.', '0.', '.3', '-1.'][see]});\n` : '') + (o.fMap || '#include <map_fragment>'));
    if (o.fRough) R('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.fRough);
    if (o.fNor) R('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.fNor);
    const li = THREE.ShaderChunk.lights_fragment_begin.replace('getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;', 'wildSun( getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) ) : 1.0;');
    if (li === THREE.ShaderChunk.lights_fragment_begin) throw Error('sun chunk');
    R('#include <lights_fragment_begin>', li + (o.trans ? `
{vec3 L=uSunDirV;float bk=pow(saturate(dot(geometryViewDir,-normalize(L+geometryNormal*.25))),uTr.w)*1.4+saturate(dot(geometryNormal,-L))*.55+.08;
reflectedLight.directDiffuse+=uSunCol*gSun*uTr.rgb*diffuseColor.rgb*bk*RECIPROCAL_PI*trK;}` : ''));
    R('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
{float sv=mix(landTex().g,1.,smoothstep(3.,22.,vW.y-uRect.w));sv=sv*sv*.35+sv*.65;float g=uAmb*mix(.30,1.,sv);irradiance*=g;irradiance+=uSunCol*uBnc*(.25+.75*landTex().r)*(.55-.45*inverseTransformDirection(geometryNormal,viewMatrix).y)*max(uSunDir.y,.2)*PI;radiance*=mix(.3,1.,sv);
#ifdef USE_CLEARCOAT
clearcoatRadiance*=mix(.3,1.,sv);
#endif
}` + (o.fLit || ''));
    if (o.trans) { R('varying vec3 vViewPosition;', 'varying vec3 vViewPosition;\nuniform vec4 uTr;uniform vec3 uSunDirV;'); R('#include <lights_physical_fragment>', 'float trK=1.;\n' + (o.trK || '') + '\n#include <lights_physical_fragment>'); s.uniforms.uTr = v(o.trans); s.uniforms.uSunDirV = SUNV; }
    R('#include <fog_fragment>', (o.fEnd || '') + (o.noFog ? '' : '\ngl_FragColor.rgb=wildFog(gl_FragColor.rgb,vW);') + (o.still ? '\ngl_FragColor.a=0.;' : ''));
    if (o.after) o.after(s);
  };
  m.customProgramCacheKey = () => 'w' + key + (o.far ? 'f' : '') + (o.trans ? 't' : '') + (o.noFog ? 'n' : '') + (o.still ? 's' : '') + (m.userData.big ? 4 : o.see || '');
  return m;
}
export const SUNV = v(new THREE.Vector3());
export const std = (p, o) => wild(new THREE.MeshStandardMaterial(p), o);
export const phys = (p, o) => wild(new THREE.MeshPhysicalMaterial(p), o);
