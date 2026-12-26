/* 뼈대 다루기: 뼈마다 자기 회전(rot)이나 몸 기준 절대 방향(abs)을 정하면 차례로 풀어 준다. 발은 두 마디로 짚는다(IK). */
import * as THREE from '../lib/three.module.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = new THREE.Euler(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), A = V(), Bv = V(), C = V(), D = V(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion();
const basis = (m, d, u) => { X.copy(d).normalize(); Z.crossVectors(X, u).normalize(); Y.crossVectors(Z, X); return m.makeBasis(X, Y, Z); };
/* 묶인 자세의 (방향, 윗면)을 새 (방향, 윗면)으로 돌리는 회전 */
export function turn(d0, u0, d1, u1, out = new THREE.Quaternion()) { basis(M, d0, u0).transpose(); basis(M2, d1, u1).multiply(M); return out.setFromRotationMatrix(M2); }
export class Rig {
  constructor(b) {
    this.b = b; this.n = b.list.map(o => o.name); this.ix = Object.fromEntries(this.n.map((n, i) => [n, i])); const k = this.n.length; this.par = b.m.meta.bones.map(q => q[1]); this.rest = this.n.map(n => b.rest[n]);
    this.q = Array.from({ length: k }, () => new THREE.Quaternion()); this.t = Array.from({ length: k }, () => V()); this.s = new Float32Array(k).fill(1); this.sv = {}; this.ab = new Uint8Array(k); this.qm = Array.from({ length: k }, () => new THREE.Quaternion()); this.pm = Array.from({ length: k }, () => V()); this.sm = new Float32Array(k).fill(1);
  }
  clear() { for (let i = 0; i < this.q.length; i++) { this.q[i].identity(); this.t[i].set(0, 0, 0); this.s[i] = 1; this.ab[i] = 0; } this.sv = {}; }
  /* 제 부모 기준으로 돌리기(라디안). 여러 번 부르면 더해진다 */
  rot(n, x = 0, y = 0, z = 0) { const i = this.ix[n]; if (i === undefined) return this; this.q[i].multiply(Q0.setFromEuler(E.set(x, y, z, 'YXZ'))); return this; }
  mov(n, x = 0, y = 0, z = 0) { const i = this.ix[n]; if (i !== undefined) this.t[i].add(A.set(x, y, z)); return this; }
  scl(n, s) { const i = this.ix[n]; if (i !== undefined) this.s[i] *= s; return this; }
  sc3(n, x, y, z) { this.sv[n] = [x, y, z]; return this; }
  abs(n, q) { const i = this.ix[n]; if (i !== undefined) { this.q[i].copy(q); this.ab[i] = 1; } return this; }
  /* 몸 기준 자리와 회전을 차례로 푼다 */
  solve(from = 0) {
    for (let i = from; i < this.q.length; i++) {
      const p = this.par[i]; if (p < 0) { this.qm[i].copy(this.q[i]); this.pm[i].copy(this.rest[i]).add(this.t[i]); this.sm[i] = this.s[i]; continue; }
      this.sm[i] = this.sm[p] * this.s[i]; if (this.ab[i]) this.qm[i].copy(this.q[i]); else this.qm[i].multiplyQuaternions(this.qm[p], this.q[i]); this.pm[i].copy(this.rest[i]).sub(this.rest[p]).add(this.t[i]).multiplyScalar(this.sm[p]).applyQuaternion(this.qm[p]).add(this.pm[p]);
    }
    return this;
  }
  at(n, out = V()) { return out.copy(this.pm[this.ix[n]]); }
  /* 두 마디 다리: a 위, b 가운데, c 끝. 끝을 t 로 보내고 무릎은 pole 쪽으로 굽힌다 */
  leg(a, b, c, t, pole, foot) {
    const ia = this.ix[a], ib = this.ix[b], ic = this.ix[c], ra = this.rest[ia], rb = this.rest[ib], rc = this.rest[ic], l1 = ra.distanceTo(rb), l2 = rb.distanceTo(rc), P = this.pm[ia]; A.copy(t).sub(P); let d = A.length(); const mx = (l1 + l2) * .998; if (d > mx) { A.multiplyScalar(mx / d); d = mx; } d = Math.max(d, Math.abs(l1 - l2) + .01); A.normalize();
    Bv.copy(pole).addScaledVector(A, -pole.dot(A)).normalize(); const co = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), h = l1 * Math.sqrt(Math.max(0, 1 - co * co)); C.copy(A).multiplyScalar(l1 * co).addScaledVector(Bv, h); D.copy(A).multiplyScalar(d).sub(C);
    const r1 = V().copy(rb).sub(ra), r2 = V().copy(rc).sub(rb), u0 = V().crossVectors(r1, r2); if (u0.lengthSq() < 1e-6) u0.set(1, 0, 0); const u1 = V().crossVectors(C, D); if (u1.lengthSq() < 1e-8) u1.copy(u0);
    this.abs(a, turn(r1, u0, C, u1, Q1)); this.abs(b, turn(r2, u0, D, u1, Q1)); if (foot) this.abs(c, foot); return this;
  }
  /* 실제 뼈에 옮긴다 */
  apply() {
    this.solve(); const L = this.b.list; for (let i = 0; i < L.length; i++) { const p = this.par[i], o = L[i], r = o.userData.p; o.position.copy(r).add(this.t[i]); if (this.ab[i] && p >= 0) o.quaternion.copy(this.qm[p]).invert().multiply(this.qm[i]); else o.quaternion.copy(this.q[i]); const s = this.s[i], v = this.sv[this.n[i]]; v ? o.scale.set(v[0] * s, v[1] * s, v[2] * s) : o.scale.setScalar(s); }
  }
}
export { V };
