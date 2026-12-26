/* 규칙은 1초에 60번 돌지만 화면은 더 자주(또는 느린 장면에서는 더 잘게) 그린다. 직전과 지금 사이의 자세를 이어 준다 */
import * as THREE from '../lib/three.module.js';
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
export class Lag {
  constructor(root, list) { this.L = [root, ...list]; this.n = this.L.length; this.a = new Float32Array(this.n * 8); this.b = new Float32Array(this.n * 8); this.t = -1; this.fresh = 2; }
  /* 이번 순간의 자세를 적어 둔다 */
  push() { const { L, a, b } = this; a.set(b); for (let i = 0, j = 0; i < L.length; i++, j += 8) { const o = L[i], p = o.position, q = o.quaternion; b[j] = p.x; b[j + 1] = p.y; b[j + 2] = p.z; b[j + 3] = q.x; b[j + 4] = q.y; b[j + 5] = q.z; b[j + 6] = q.w; b[j + 7] = o.scale.x; } if (this.fresh > 0 || Math.hypot(a[0] - b[0], a[2] - b[2]) > 3) { a.set(b); this.fresh--; } }
  /* k: 0 직전, 1 지금 */
  mix(k) { const { L, a, b } = this; for (let i = 0, j = 0; i < L.length; i++, j += 8) { const o = L[i], A = a, B = b; o.position.set(A[j] + (B[j] - A[j]) * k, A[j + 1] + (B[j + 1] - A[j + 1]) * k, A[j + 2] + (B[j + 2] - A[j + 2]) * k); q0.set(A[j + 3], A[j + 4], A[j + 5], A[j + 6]); q1.set(B[j + 3], B[j + 4], B[j + 5], B[j + 6]); const s = q0.dot(q1) < 0 ? -1 : 1, h = 1 - k, e = k * s; o.quaternion.set(q0.x * h + q1.x * e, q0.y * h + q1.y * e, q0.z * h + q1.z * e, q0.w * h + q1.w * e).normalize(); } }
}
