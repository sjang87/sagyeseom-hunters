/* 무기: 재질과 불러오기. 아이디는 2D판과 같다(w1 w2 w3 s1 s2 t1 t2 h1 h2 f1 f2 o1 o2 z1) */
import * as THREE from '../lib/three.module.js';
import * as L from './load.js'; import { bin } from './model.js'; import { skinMat } from './beast.js'; import { EXTRA } from './wear.js';
const v = value => ({ value });
/* C.a: 스스로 빛나는 정도(칠한 색으로 빛난다) */
export function wepMat(t, o = {}) {
  const m = skinMat(t, { see: o.see, key: 'wep' + (o.micro || '') + (o.rim ? 'r' : ''), rim: o.rim, micro: o.micro || 300, bump: .16, bfar: 660 / (o.micro || 300), spec: 1, trans: [.8, .7, .6, 4], thin: '.05', hit: o.hit, tint: o.tint, fPars: 'uniform float uGw;', fEnd: 'gl_FragColor.rgb+=kC.a*kC.rgb*uGw*(.82+.18*sin(uTime*3.1+vB.y*7.+sin(uTime*7.3)*.6));',
    after: s => { s.uniforms.uGw = m.uGw; s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=kM.b;'); } }); m.uGw = v(o.glow ?? 1); return m;
}
export const LOOK = { w1: ['w1'], w2: ['w2'], w3: ['w3'], s1: ['s'], s2: ['s', 1.07, [1.04, .86, .92], 1.4], t1: ['t'], t2: ['t', 1.07, [1.05, 1.04, .84], 1.4], h1: ['h'], h2: ['h', 1.07, [1.18, .84, .72], 1.3], f1: ['f', 1, [1, 1, 1], 5], f2: ['f', 1.07, [1.05, 1, .95], 9], o1: ['o', 1, [1, 1, 1], 1.4], o2: ['o', 1.07, [.88, .96, 1.08], 2.6], z1: ['z', 1.05, [1, 1, 1], 4.5] };
export async function weapon(type, id) {
  const [k, sc = 1, tint, glow = 1] = LOOK[id] || LOOK.w1, n = `wep/${type}_${k}`; const [m, c, nn, mk] = await Promise.all([bin(n + '.bin'), L.tex(n + '_c.webp', { srgb: 1, aniso: 8 }), L.tex(n + '_n.jpg', { aniso: 8 }), L.tex(n + '_m.jpg', { aniso: 4 })]);
  const W = { type, id, sc, meta: m.meta, parts: {}, mats: {} }, M = W.mat = wepMat({ c, n: nn, m: mk }, { tint, glow, rim: 1 });
  for (const [q, g] of Object.entries(m.parts)) { const [p, x] = q.split('_'), G = W.parts[p] = W.parts[p] || new THREE.Group(), s = new THREE.Mesh(g, x ? W.mats[x] = W.mats[x] || EXTRA[x]() : M); s.castShadow = s.receiveShadow = true; G.add(s); G.scale.setScalar(p === 'main' && type === 'bow' ? 1 : sc); } return W;
}
