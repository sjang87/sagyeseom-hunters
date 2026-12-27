/* 하늘: 미리 계산한 풍경 그림 + 해. 같은 그림으로 주변 빛(환경광)도 만든다. */
import * as THREE from '../lib/three.module.js';
import { U } from './mat.js'; import * as L from './load.js';
const F = `uniform sampler2D tS;uniform float uM,uGain,uStar,uSpin,uLift;uniform vec3 uSunP,uSunC,uGnd,uTintH;uniform float uEnv,uDisk,uDz;varying vec3 vD;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
/* 그림 파일의 색은 255단계뿐이라 잔잔한 구름에 계단이 진다. 둘레의 비슷한 색을 섞어 계단만 지우고 구름의 결은 남긴다 */
vec3 tap(vec2 q){return textureGrad(tS,q,vec2(0.),vec2(0.)).rgb;}
vec3 calm(vec2 q){vec3 c=tap(q);if(uEnv>.5)return c;float n=h13(vec3(gl_FragCoord.xy,mod(uDz,97.)));for(int i=0;i<2;i++){float a=fract(n*(3.7+float(i)*5.1))*6.2831853,r=(i==0?9.:26.)*(.35+.65*fract(n*(11.3+float(i)*7.9)));vec2 e=vec2(cos(a),sin(a))*r,o=e*vec2(1./8192.,.5/1024.),p=vec2(-e.y,e.x)*vec2(1./8192.,.5/1024.);vec3 m=(tap(q+o)+tap(q-o)+tap(q+p)+tap(q-p))*.25,f=abs(c-m);c=mix(m,c,smoothstep(.010,.020,max(f.r,max(f.g,f.b))));}return c;}
vec3 pano(vec3 d){float el=degrees(asin(clamp(d.y,-1.,1.)));float v=pow(clamp((el+4.)/94.,0.,1.),1./1.5);float u=atan(d.z,d.x)/6.2831853-uSpin;vec2 q=vec2(fract(u+1.),1.-v);vec3 c=calm(q);c=c*c*uM;float cs=(c.b-c.r)/max(c.b,.01),cm=smoothstep(.42,.08,cs)*smoothstep(.03,.14,d.y)*uLift*(.62-.38*dot(d,uSunP));float cl=dot(c,vec3(.3,.5,.2));return mix(c,mix(vec3(cl),c,.45)*vec3(1.05,1.,.97)*(1.+1.5*smoothstep(.02,.55,cl)),cm);}
void main(){vec3 d=normalize(vD);vec3 c=pano(d)*uGain;
if(uStar>0.&&d.y>0.){vec3 p=d*190.,i=floor(p);float s=h13(i);vec3 f=fract(p)-.5;c+=vec3(1.,.95,.9)*step(.9965,s)*smoothstep(.28,.0,length(f))*uStar*smoothstep(.05,.4,d.y)*(s-.9965)*280.;}
float m=max(dot(d,uSunP),0.);
if(uEnv>.5){c=mix(uGnd,c,smoothstep(-.06,.01,d.y));c+=uSunC*pow(m,60.)*.6;}
else{float a=acos(min(1.,m));c+=uSunC*(smoothstep(.0125,.0085,a)*26.*uDisk+pow(m,900.)*1.6+pow(m,90.)*.16);}
gl_FragColor=vec4(c,1.);}`;
export class Sky {
  constructor(gfx) {
    this.g = gfx; this.u = { tS: { value: null }, uM: { value: 4 }, uGain: { value: 1 }, uStar: { value: 0 }, uSpin: { value: 0 }, uLift: { value: 0 }, uSunP: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uGnd: { value: new THREE.Color(.1, .12, .08) }, uTintH: { value: new THREE.Color() }, uEnv: { value: 0 }, uDisk: { value: 1 }, uDz: U.uDz };
    const vs = `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: F, uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth, toneMapped: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 900; gfx.scene.add(this.mesh);
    const eu = { ...this.u, uEnv: { value: 1 } }; this.es = new THREE.Scene(); this.es.add(new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24), new THREE.ShaderMaterial({ vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: F, uniforms: eu, side: THREE.BackSide, toneMapped: false })));
  }
  async set(name, o = {}) {
    const [t, j] = await Promise.all([L.tex(`sky/${name}.webp`, { nomip: 1, max: o.max || 8192, aniso: 1 }), L.json(`sky/${name}.json`)]); t.wrapS = THREE.RepeatWrapping; const u = this.u, g = this.g;
    u.tS.value = t; u.uM.value = j.max; u.uGain.value = o.gain ?? 1; u.uStar.value = o.star || 0; u.uLift.value = o.lift || 0; u.uDisk.value = o.disk ?? 1; const P = u.uSunP.value.set(...j.sun).normalize(); if (o.az !== undefined) { const h = Math.hypot(P.x, P.z), a0 = Math.atan2(P.z, P.x), a1 = o.az * Math.PI / 180; u.uSpin.value = (a1 - a0) / Math.PI / 2; P.set(Math.cos(a1) * h, P.y, Math.sin(a1) * h); } else u.uSpin.value = 0; if (o.el) { const a = Math.atan2(P.z, P.x), e = o.el * Math.PI / 180; U.uSunDir.value.set(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)); } else U.uSunDir.value.copy(P); const sc = new THREE.Color(...j.sc); if (o.sunTint) sc.multiply(new THREE.Color(...o.sunTint)); u.uSunC.value.copy(sc); u.uGnd.value.set(...(o.gnd || [.10, .12, .07]));
    g.sun.color.copy(sc); g.sun.intensity = o.sun ?? 4.6; U.uSunCol.value.copy(sc).multiplyScalar(g.sun.intensity); U.uFogCol.value.set(...(o.fog || [.62, .72, .82])); U.uFogSun.value.set(...(o.fogSun || [1, .92, .78])); U.uFogP.value.set(...(o.fogP || [.0032, .035, 0, 10])); U.uCloud.value.y = o.cloud ?? .3; U.uAmb.value = o.amb ?? 1; U.uRimK.value = o.rim ?? .75;
    this.env?.dispose(); const p = new THREE.PMREMGenerator(g.r); this.env = p.fromScene(this.es, 0, .1, 20); p.dispose(); g.scene.environment = this.env.texture; g.scene.environmentIntensity = o.env ?? 1;
  }
}
