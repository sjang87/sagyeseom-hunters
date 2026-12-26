/* 몬스터의 움직임. 자세는 모두 시간과 상태로 계산한다 */
import * as THREE from '../lib/three.module.js';
import { V, turn } from './rig.js';
const sin = Math.sin, cos = Math.cos, PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* 새 날개: k 0 활짝, 1 접기. flap 퍼덕임(라디안), tw 비틀기 */
const FD = { wa: [[.22, -.62, -.75], [1, .15, .30]], wb: [[.10, .30, .95], [1, .1, -.10]], wc: [[-.10, -.86, -.50], [1, .1, .15]] }, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qz = new THREE.Quaternion(), ZA = V(0, 0, 1), XA = V(1, 0, 0);
export function wings(r, k, flap = 0, sweep = 0, side = [1, -1], bend = 0) {
  const w = r.b.m.meta.wing, P = [w.S, w.E, w.W, w.T].map(a => V(...a)); r.solve(); const body = r.qm[r.ix.chest];
  for (const s of side) {
    const n = s > 0 ? 'L' : 'R', m = v => { const o = v.clone(); o.x *= s; return o; }; const d = [P[1].clone().sub(P[0]), P[2].clone().sub(P[1]), P[3].clone().sub(P[2])], up = V(0, 1, 0), ks = Array.isArray(k) ? k[s > 0 ? 0 : 1] : k; const fl = [flap, flap * 1.25 - bend * .5, flap * 1.55 - bend], out = [];
    ['wa', 'wb', 'wc'].forEach((nm, i) => {
      const d0 = m(d[i]); qa.setFromAxisAngle(ZA, fl[i] * s); if (sweep) qa.multiply(qz.setFromAxisAngle(V(0, 1, 0), sweep * s * [.5, 1, 1.2][i])); turn(d0, up, m(V(...FD[nm][0])), m(V(...FD[nm][1])), qb); const q = qa.clone().slerp(qb, ss(0, 1, cl(ks * 1.12 - [0, .06, .12][i] * (1 - ks)))); q.premultiply(body); r.abs(nm + n, q); out.push(q);
    });
    const kk = ss(0, 1, ks), go = (nm, d0, base, fold, lift) => { qa.copy(base); turn(m(d0), up, m(fold), m(V(1, .12, .10)), qb).premultiply(body); r.abs(nm, qa.slerp(qb, kk)); };
    go('wt' + n, V(.17, 0, -1), out[0], V(-.10, -.52, -.84));
    for (let i = 0; i < w.np; i++) { const t = i / (w.np - 1), a = -.10 + 1.36 * t ** .9; go(`p${i}${n}`, V(cos(a), -.03, -sin(a)), out[2], V(-.20 + .05 * t, -.80 + .10 * t, -.56 - .08 * t)); }
    for (let i = 0; i < w.ns; i++) { const t = (i + .5) / w.ns, a = 1.30 + .24 * t; go(`s${i}${n}`, V(cos(a), -.03, -sin(a)), out[1], V(-.12, -.74 + .10 * t, -.64 - .06 * t)); }
  }
}
export { sin, cos, PI, mix, cl, ss, V };
