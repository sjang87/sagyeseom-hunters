/* 해 그림자 지도: 가까운 칸과 먼 칸 둘. 먼 칸은 조금 넓게 떠 두고 몇 장면에 한 번만 다시 그린다.
   그 사이에는 지난번 그림과 그때의 자리를 그대로 쓰고, 카메라가 여유를 벗어나면 바로 다시 그린다. */
import * as THREE from '../lib/three.module.js';
import { SunLightShadow } from '../lib/SunLightShadow.js';
const V = () => new THREE.Vector3(), ZERO = V(), UP = V().set(0, 1, 0), SIDE = V().set(0, 0, 1), P = V(), T = V(), O = new THREE.Matrix4(), I = new THREE.Matrix4(), HIGH = 90;
export class SunMap extends SunLightShadow {
  constructor() { super(); this.every = 1; this.age = 99; this.turn = 2; this.far = true; this.C = [V(), V()]; this.R = [1, 1]; this.d = V(); this.q = V(); }
  /* 카메라가 보는 토막(앞 a, 뒤 b)을 감싸는 가장 작은 공 */
  ball(v, a, b, o) { const M = v.projectionMatrix.elements, t = 1 / (M[0] * M[0]) + 1 / (M[5] * M[5]), z = Math.min(b, (a + b) / 2 * (1 + t)); o.set(0, 0, -z).applyMatrix4(v.matrixWorld); return Math.sqrt((b - z) * (b - z) + b * b * t); }
  /* 그리기 전에 한 번: 이번 장면에 먼 칸도 그릴지 정한다 */
  plan(v, dir) {
    const n = v.near, f = Math.min(this.camera.far, v.far), m = (n + (f - n) * .5 + n * Math.sqrt(f / n)) * .5, a = m - .1 * (m - n); this._cascadeData[0].set(-1e10, m, a, 0); this._cascadeData[1].set(a, f, f - .1 * (f - m), 0);
    this.R[0] = this.ball(v, n, m, this.C[0]); const r = this.ball(v, a, f, this.q) * 1.06;
    this.far = !this.map || ++this.age >= this.every || this.d.distanceToSquared(dir) > 1e-8 || Math.abs(r / this.R[1] - 1) > .01 || this.q.distanceTo(this.C[1]) > r * .05; if (this.far) { this.age = 0; this.C[1].copy(this.q); this.R[1] = r; } this.d.copy(dir); this.turn = this.far ? 2 : 1;
    if (this.map) { this.map.scissorTest = !this.far; this.map.scissor.set(0, 0, this.mapSize.x, this.mapSize.y); }
  }
  /* 그림자를 그릴 때 한 번, 빛을 셈할 때 또 한 번 불린다. 셈할 때는 늘 두 칸이다 */
  getViewportCount() { const n = this.turn; this.turn = 2; return n; }
  updateMatrices(_, v) {
    if (!v) return; const S = this.mapSize.x, e = Math.min(.25, (Math.ceil(this.radius) + 1) / S), res = S * (1 - 2 * e); O.lookAt(ZERO, T.copy(this.d).negate(), Math.abs(this.d.y) > .99 ? SIDE : UP); I.copy(O).transpose();
    for (let i = 0; i < (this.far ? 2 : 1); i++) {
      /* 화소 칸에 맞춰 옮겨야 걸을 때 그림자 가장자리가 떨리지 않는다 */
      const c = this._cameras[i], R = this.R[i] / (1 - 1 / res), q = 2 * R / res; P.copy(this.C[i]).applyMatrix4(I); P.set(Math.round(P.x / q) * q, Math.round(P.y / q) * q, P.z + R + HIGH).applyMatrix4(O); this._viewports[i].set(i + e, e, 1 - 2 * e, 1 - 2 * e);
      c.position.copy(P); c.quaternion.setFromRotationMatrix(O); c.left = c.bottom = -R; c.right = c.top = R; c.near = .5; c.far = 2 * R + HIGH + 1; c.coordinateSystem = this.camera.coordinateSystem; c.updateProjectionMatrix(); c.updateMatrixWorld(); this._updateMatrix(c, this._matrices[i], this._frustums[i], this._viewports[i]);
    }
  }
}
