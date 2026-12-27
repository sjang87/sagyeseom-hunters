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
      const I = get(e.idx); g.userData.x = e.x; out.parts[k] = g; if (!e.lod && !e.sh) { g.setIndex(new THREE.BufferAttribute(I, 1)); continue; }
      /* 솎은 면 목록들을 한 줄로 이어 두고, 그릴 때마다 어느 토막을 쓸지만 고른다 */
      const X = [...(e.lod || []), ...(e.sh || [])], J = new I.constructor(I.length + X.reduce((s, q) => s + q[1], 0)); J.set(I); let at = I.length; const put = q => { const a = get(q), s = at; let v = 0; for (let i = 0; i < a.length; i++) J[at++] = v += a[i]; return [s, q[1], q[3]]; };
      g.userData.n0 = I.length; g.userData.lod = (e.lod || []).map(put); g.userData.sh = (e.sh || []).map(put); g.setIndex(new THREE.BufferAttribute(J, 1)); g.setDrawRange(0, I.length);
    }
    return out;
  });
  C.set(u, p); return p;
}
/* 솎지 않은 원래 면 */
export const faces = g => g.userData.n0 ? g.index.array.subarray(0, g.userData.n0) : g.index.array;
/* ── 성긴 그물 ── 어긋남이 화면에서 눈에 띄지 않을 만큼 멀면 솎은 면을 그린다. 점은 그대로라 모양이 튀지 않는다.
   k: 1미터 앞의 1미터가 몇 화소인지 / 봐줄 화소 수 (0이면 늘 원래 면), tx: 그림자 지도 한 변의 화소 */
export const thin = { k: 0, tx: 2048 }; const TV = new THREE.Vector3(), TM = new THREE.Matrix4();
export function thinOn(o, root, r = 1.2) {
  const g = o.geometry, { lod, sh, n0 } = g.userData; if (!n0) return o; const D = g.drawRange, back = () => { D.start = 0; D.count = n0; }; let box = null, inv = null;
  /* root 가 있으면(사람, 몬스터) 그 자리에서 r 미터까지, 없으면(건물) 상자까지의 거리 */
  const far = c => { const e = c.matrixWorld.elements; TV.set(e[12], e[13], e[14]); if (root) { const m = root.matrixWorld.elements; return Math.hypot(TV.x - m[12], TV.y - m[13] - r * .8, TV.z - m[14]) - r; } if (!box) { g.computeBoundingBox(); box = g.boundingBox; inv = new THREE.Matrix4(); }
    if (o.isInstancedMesh) { let d = 1e9; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, TM); inv.copy(TM).invert(); d = Math.min(d, box.distanceToPoint(TV.set(e[12], e[13], e[14]).applyMatrix4(inv))); } return d; } return box.distanceToPoint(TV.applyMatrix4(inv.copy(o.matrixWorld).invert())); };
  if (lod.length) { o.onBeforeRender = (_, s, c) => { if (!thin.k) return; const E = far(c) / thin.k; for (let i = lod.length - 1; i >= 0; i--) if (lod[i][2] <= E) { D.start = lod[i][0]; D.count = lod[i][1]; return; } }; o.onAfterRender = back; }
  if (sh.length) { o.onBeforeShadow = (_, q, c, s) => { if (!thin.k) return; const E = (s.right - s.left) / thin.tx * 1.1; for (let i = sh.length - 1; i >= 0; i--) if (sh[i][2] <= E) { D.start = sh[i][0]; D.count = sh[i][1]; return; } }; o.onAfterShadow = back; }
  return o;
}
export function dropBin(re) { for (const [k, p] of C) if (re.test(k)) { C.delete(k); p.then(m => { for (const g of Object.values(m.parts)) { g.dispose(); for (const q in g.userData) g.userData[q]?.dispose?.(); } }, () => {}); } }
