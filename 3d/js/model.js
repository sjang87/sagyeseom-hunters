/* 우리 모델 파일(.bin) 읽기 */
import * as THREE from '../lib/three.module.js';
import * as L from './load.js';
const A = { s: Int16Array, S: Uint16Array, b: Int8Array, B: Uint8Array, I: Uint32Array, f: Float32Array }, C = new Map();
export function bin(u) {
  if (C.has(u)) return C.get(u);
  const p = L.gz(u).then(b => {
    const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), get = q => new A[q[2]](b, 4 + n + q[0], q[1]), out = { meta: h.meta, parts: {} };
    for (const [k, e] of Object.entries(h.parts)) {
      const g = new THREE.BufferGeometry(), q = get(e.pos), P = new Float32Array(q.length), m = get(e.nor), N = new Float32Array(m.length); for (let i = 0; i < q.length; i++) { const a = i % 3; P[i] = e.lo[a] + q[i] * e.sc[a]; N[i] = m[i] / 127; }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      if (e.alt) g.userData.alt = [P, ...e.alt.map(x => { const q = get(x.pos), O = new Float32Array(q.length); for (let i = 0; i < q.length; i++) O[i] = x.lo[i % 3] + q[i] * x.sc[i % 3]; return O; })];
      if (e.uv) { const t = get(e.uv), T = new Float32Array(t.length); for (let i = 0; i < t.length; i++) T[i] = e.ul[i & 1] + t[i] * e.us[i & 1]; g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); }
      if (e.col) g.setAttribute('aC', new THREE.BufferAttribute(get(e.col), 4, true));
      if (e.jnt) { g.setAttribute('skinIndex', new THREE.BufferAttribute(get(e.jnt), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(get(e.wgt), 4, true)); }
      g.setIndex(new THREE.BufferAttribute(get(e.idx), 1)); g.userData.x = e.x; out.parts[k] = g;
    }
    return out;
  });
  C.set(u, p); return p;
}
export function dropBin(re) { for (const [k, p] of C) if (re.test(k)) { C.delete(k); p.then(m => { for (const g of Object.values(m.parts)) { g.dispose(); for (const q in g.userData) g.userData[q]?.dispose?.(); } }, () => {}); } }
