/* 옷과 갑옷 입히기: 옷감·가죽·쇠 재질, 부위마다 갈아입기 */
import * as THREE from '../lib/three.module.js';
import * as L from './load.js'; import { bin } from './model.js'; import { skinMat, partMat, cryMat } from './beast.js'; import { PLUME } from './mons.js';
const v = value => ({ value }); export const PARTS = ['hat', 'coat', 'glove', 'shoe'];
/* C.a: 물들일 곳(또는 별빛), M: 그늘·거칠기·쇠 */
export function clothMat(t, o = {}) {
  const uDye = o.dye || v(new THREE.Color(.5, .05, .04)), m = skinMat(t, { key: 'cloth' + (o.glow ? 'g' : ''), rim: 1, micro: o.micro || 420, bump: .30, bfar: 2.6, spec: .8, trans: [.8, .7, .6, 4], thin: '.05', hit: o.hit, vPars: 'attribute float aTk;uniform float uTuck;', vPos: 'transformed-=objectNormal*(uTuck*aTk);', fPars: 'uniform vec3 uDye;uniform float uGw;', fMap: o.glow ? '' : 'diffuseColor.rgb=mix(kC.rgb,uDye*(kC.r*kC.r*3.1),kC.a);', fEnd: o.glow ? 'gl_FragColor.rgb+=kC.a*uGw*vec3(.55,.75,1.25)*(.8+.35*sin(uTime*1.7+vB.y*9.+vB.x*7.));' : '',
    after: s => { s.uniforms.uDye = uDye; s.uniforms.uTuck = o.tuck || v(0); s.uniforms.uGw = v(o.glow || 0); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=kM.b;'); } }); m.uDye = uDye; m.side = THREE.DoubleSide; return m;
}
const setTex = (n, max) => Promise.all([L.tex(`arm/${n}_c.webp`, { srgb: 1, aniso: 8, max }), L.tex(`arm/${n}_n.jpg`, { aniso: 8, max }), L.tex(`arm/${n}_m.jpg`, { aniso: 4, max })]);
/* 장갑이 손을 덮는 색과 자리(손가락 어디까지) */
export const GLOVE = { start: [.045, .030, .022, .42], iron: [.040, .034, .032, 1.2], snail: [.42, .30, .24, .42], turtle: [.05, .075, .030, 1.2], hedge: [.075, .032, .014, 1.2], owl: [.34, .38, .44, 1.2], whale: [.018, .024, .060, 1.2], elder: [0, 0, 0, 0], smith: [.055, .034, .022, 1.2], cook: [0, 0, 0, 0], shop: [.055, .024, .080, .42], gem: [.62, .64, .66, 1.2] };
export const EXTRA = { feath: h => partMat({ key: 'wf', side: THREE.DoubleSide, trans: [.9, .9, .9, 3], tk: '.7', hit: h, rough: .78, sway: '.015', fMap: PLUME }), leaf: h => partMat({ key: 'wl', hit: h, rough: .55 }), quill: h => partMat({ key: 'wq', hit: h, rough: .42, tk: '.15' }), fur: h => partMat({ key: 'wu', hit: h, rough: .9, tk: '.5' }), gem: h => cryMat({ hit: h, key: 'ice', c: [.16, .42, 1.], glow: .9 }), cry: h => cryMat({ hit: h }), wire: h => partMat({ key: 'wr', hit: h, rough: .22, metal: 1 }) };
/* 앉을 때 허벅지 옷이 치마를 뚫고 나오지 않게 안으로 줄일 만큼(무릎 위만) */
function tuckIn(g, f) { const P = g.attributes.position, a = new Float32Array(P.count), k = f.rest.calfL.y; for (let i = 0; i < P.count; i++) a[i] = Math.min(1, Math.max(0, (P.getY(i) - k + .01) / .09)); g.setAttribute('aTk', new THREE.BufferAttribute(a, 1)); }
export async function wear(f, part, set, dye) {
  const id = f.id, [m, t] = await Promise.all([bin(`arm/${set}.bin`), setTex(set, f.max)]), alt = Math.max(0, m.meta.ids.indexOf(id)), W = f.worn = f.worn || {}; for (const s of W[part] || []) f.root.remove(s); W[part] = []; f.dye = f.dye || v(new THREE.Color(.42, .030, .024)); if (dye) f.dye.value.setRGB(...dye); f.cm = f.cm || {}; const M = f.cm[set] = f.cm[set] || clothMat({ c: t[0], n: t[1], m: t[2] }, { dye: f.dye, hit: f.hit, tuck: f.tuck = f.tuck || v(0), glow: set === 'whale' ? 2.2 : 0 });
  for (const [k, g0] of Object.entries(m.parts)) { const [p, x] = k.split('_'); if (p !== part) continue; let g = g0; if (alt && g0.userData.alt) { g = g0.userData['g' + alt]; if (!g) { g = g0.userData['g' + alt] = g0.clone(); g.setAttribute('position', new THREE.BufferAttribute(g0.userData.alt[alt], 3)); } } if (k === 'shoe' && !g.attributes.aTk) tuckIn(g, f); const s = f.add('w_' + k, g, x ? f.cm['x' + x] = f.cm['x' + x] || EXTRA[x](f.hit) : M); s.userData.set = set; W[part].push(s); }
  if (part === 'glove') { const q = GLOVE[set] || GLOVE.start; f.skin.uGlv.value.set(...q); }
  if (part === 'hat') f.hatOn(set);
}
export const dress = (f, S, dye) => Promise.all(PARTS.map(p => S[p] === null ? 0 : wear(f, p, S[p] || S.all || 'start', dye)));
/* 한 부위를 벗겨 맨모습(머리는 머리카락)으로 */
export function bare(f, part) { for (const s of f.worn?.[part] || []) { f.root.remove(s); for (const k in f.mesh) if (f.mesh[k] === s) delete f.mesh[k]; } if (f.worn) f.worn[part] = []; if (part === 'hat') f.hatOn(''); }
