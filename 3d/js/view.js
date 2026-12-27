/* 카메라: 등 뒤에서 따라가며, 벽과 땅을 피하고, 큰 몬스터가 화면에 들어오게 한다 */
import * as THREE from '../lib/three.module.js';
import { G, S, V, PI, clamp, lerp, wrap, angDiff, ease, dirTo, smooth, calmMotion } from './core.js'; import { In } from './input.js';
const a = V(), b = V(), c = V(), d = V();
const nz = (t, s) => Math.sin(t * 1.7 + s * 3.1) * .5 + Math.sin(t * 3.3 + s * 7.7) * .3 + Math.sin(t * 7.1 + s * 1.3) * .2;
/* 올라탔을 때: 사냥꾼 앞에서 옆으로 도는 각, 내려다보는 각, 거리 */
const RC = [.62, .34, 2.7, -1];
/* 오른쪽 창이 가린 넓이 */
export const sideW = () => document.querySelector('#panel:not([hidden]) .win.side')?.offsetWidth || 0;
export class View {
  constructor(cam) { this.cam = cam; this.yaw = 0; this.pitch = .16; this.dist = 4.6; this.dk = 4.6; this.p = V(); this.fov = 58; this.shk = 0; this.kick = 0; this.lock = null; this.t = 0; this.side = 0; this.lift = 0; this.free = 0; this.sh = V(); this.cine = null; this.pull = 1; this.up = 0; this.yo = 0; this.jo = 0; this.po = 0; this.job = false; }
  shake(p) { const o = S.v?.opt; if (o && !o.shake) return; this.shk = Math.min(1.25, Math.max(this.shk, p) + p * .15); }
  /* 등 뒤가 막혀 있으면 가장 가까운 트인 쪽으로 */
  open(yaw) {
    const h = G.me, L = G.land, f = y => { let n = 0; for (let i = 1; i <= 10; i++) { const e = i * .46, X = h.x - Math.sin(y) * e, Z = h.z - Math.cos(y) * e, Y = h.y + 1.58 + .16 * e; if (Y < L.h(X, Z) + .28 || G.area && this.block(X, Y, Z)) break; n++; } return n; };
    let b = yaw, bn = f(yaw); for (let i = 1; bn < 10 && i <= 12; i++) for (const s of [1, -1]) { const n = f(yaw + s * i * .26); if (n > bn) { bn = n; b = yaw + s * i * .26; } } return wrap(b);
  }
  snap(yaw) { const h = G.me; if (yaw !== undefined) this.yaw = this.open(yaw); this.pitch = .16; this.p.set(h.x, h.y + 1.42, h.z); this.pull = 1; this.lift = h.y; this.lock = null; this.cine = null; this.yo = this.po = 0; this.job = false; }
  /* 마우스·자동 방향. 1초에 60번 */
  look(dt) {
    const h = G.me, sen = (S.v?.opt.sens ?? 1) * .0023 * (h?.act === 'draw' ? .7 : 1), iv = S.v?.opt.inv ? -1 : 1; if (In.dx || In.dy) { this.yaw = wrap(this.yaw - In.dx * sen); this.pitch = clamp(this.pitch + In.dy * sen * iv, -.62, 1.15); if (Math.abs(In.dx) + Math.abs(In.dy) > 1.5) this.free = 90; In.dx = In.dy = 0; } if (this.free > 0) this.free--; if (!h) return;
    /* 올라탔을 때는 앞쪽 옆으로 돌아가 사냥꾼과 몬스터의 얼굴을 함께 담는다 */
    if (h.act === 'ride' && h.rm) { if (this.free < 60) { const C = h.rm.X.rc || RC, f = h.ry + Math.PI, s = this.rs ||= C[3] || (angDiff(f, this.yaw) < 0 ? -1 : 1), fin = h.rp === 'f' || h.rp === 'g', j = h.rp === 'j', k = ease(j ? 6.5 : 5, dt); if (j) { /* 뛰어오르는 동안은 몬스터 위로 크게 돌아간다 */ if (h.at > 5) this.yaw = wrap(this.yaw + angDiff(this.yaw, h.rm.ry + Math.PI + s * C[0]) * k); this.pitch += (.52 - this.pitch) * k; } else if (h.rp !== 'o' && h.rp !== 'x') { this.yaw = wrap(this.yaw + angDiff(this.yaw, f + s * (C[0] + (fin ? .10 : 0))) * k); this.pitch += (C[1] - (fin ? .20 : 0) - this.pitch) * k; } else if (h.at - h.rp0 > 4) { /* 내려오면서 넘어진 몬스터 쪽을 본다 */ const m = h.rm; this.yaw = wrap(this.yaw + angDiff(this.yaw, Math.atan2(m.x - h.x, m.z - h.z)) * ease(4.4, dt)); this.pitch += (.20 - this.pitch) * ease(4, dt); } } return; } this.rs = 0;
    const m = this.lock; if (m) { if (m.st === 'dead' || (m.fade ?? 1) < .3 || Math.hypot(m.x - h.x, m.z - h.z) > 46) this.lock = null; else { const p = m.aimPt ? m.aimPt(b) : b.set(m.x, m.y + 2, m.z), dist = Math.hypot(p.x - h.x, p.z - h.z), want = Math.atan2(p.x - h.x, p.z - h.z), k = ease(dist < 3 ? 2.2 : 5.5, dt); if (this.free < 60) { this.yaw = wrap(this.yaw + angDiff(this.yaw, want) * k); const pi = clamp(.14 - Math.atan2(p.y - h.y - 1.6, dist + 3.5) * .6, -.25, .5); this.pitch += (pi - this.pitch) * ease(3, dt); } return; } }
    /* 마우스를 쓰지 않으면 걷는 쪽으로 천천히 돈다 */
    if (!this.free && !In.lock) { const sp = Math.hypot(h.vx, h.vz); if (sp > 1.5 && h.act !== 'draw') { const e = angDiff(this.yaw, Math.atan2(h.vx, h.vz)); if (Math.abs(e) < 2.5) this.yaw = wrap(this.yaw + e * ease(1.15 * Math.min(1, sp / 5), dt)); this.pitch += (.16 - this.pitch) * ease(1.2, dt); } const f = G.fightM; if (f && h.act !== 'draw' && G.fightT > 0) { const e = angDiff(this.yaw, dirTo(h, f)); this.yaw = wrap(this.yaw + e * ease(1.3, dt)); } }
  }
  /* 캐거나 갈무리하는 동안에는 어깨 너머 옆으로 다가가 손이 하는 일을 보여 준다. 싸우는 중이면 그대로 둔다 */
  watch(h, dt) {
    const on = (h.act === 'gather' || h.act === 'carve' || h.act === 'revive' || h.act === 'near') && !(G.fightT > 0) && !this.lock && S.v?.opt.gcam !== 0; if (on && !this.job) {
      const f = h.faceTo ?? h.ry, rel = angDiff(f, this.yaw), room = s => { let n = 0; for (let i = 1; i < 8; i++) { const e = i * .42, a = f + s * .82, X = h.x - Math.sin(a) * e, Z = h.z - Math.cos(a) * e; if (this.block(X, h.y + 1.2, Z) || G.land.h(X, Z) > h.y + 1 + .1 * e || G.mons.some(m => (m.hits || []).some(q => Math.hypot(q.x - X, q.y - h.y - 1.2, q.z - Z) < q.r + .15))) break; n++; } return n; }, s0 = rel < 0 ? -1 : 1, s = room(s0) >= room(-s0) - (Math.abs(rel) > .3 ? 2 : 0) ? s0 : -s0; this.jo = Math.abs(rel) > .7 && Math.abs(rel) < 1.7 ? 0 : clamp(angDiff(rel, s * (Math.abs(rel) >= 1.7 ? 1.5 : .82)), -1.3, 1.3);
    } this.job = on; this.yo += ((on ? this.jo : 0) - this.yo) * ease(on ? 4.2 : 3.2, dt); if (Math.abs(this.yo) < .001) this.yo = 0; const hi = h.gt === 'ore' || h.gt === 'hive' || h.gt === 'vine'; this.po += ((on ? Math.max(0, (hi ? .24 : .40) - this.pitch) : 0) - this.po) * ease(on ? 4.2 : 3.2, dt); return on ? hi ? 2 : 1 : 0;
  }
  update(dt, al) {
    this.t += dt; const h = G.me, cam = this.cam; if (this.cine) { this.cine(this, dt); this.finish(dt); return; } if (!h) return; const L = G.land, x = lerp(h.px, h.x, al), z = lerp(h.pz, h.z, al), y = lerp(h.py, h.y, al), sp = Math.hypot(h.vx, h.vz);
    const job = this.watch(h, dt); this.lift += (y - this.lift) * ease(h.act === 'ride' ? 22 : Math.abs(y - this.lift) > 1.5 ? 14 : 9, dt); const low = h.act === 'down' || h.act === 'lie' ? .7 : h.act === 'ride' && h.rp !== 'o' && h.rp !== 'x' ? (h.rp === 'f' ? 1.0 : h.rp === 'g' ? .72 : .42) : job ? job > 1 ? 1.14 : .82 : 1.42; a.set(x, this.lift + low, z); const k = ease(16, dt); this.p.x += (a.x - this.p.x) * k; this.p.z += (a.z - this.p.z) * k; this.p.y += (a.y - this.p.y) * ease(h.act === 'ride' ? 22 : 11, dt);
    const aim = h.act === 'draw' || h.act === 'shoot' || h.act === 'rain', big = G.fightT > 0 && G.fightM ? G.fightM.camD || 1.6 : 0; const on = h.act === 'ride' && h.rp !== 'o' && h.rp !== 'x', C = on && h.rm?.X.rc || RC; let D = on ? h.rp === 'j' ? 5.6 : C[2] + (h.rp === 'f' ? .75 : h.rp === 'g' ? .55 : -.35 * (h.rg || 0)) : aim ? 2.7 : job ? job > 1 ? 3.1 : 2.55 : 4.5 + big; D *= 1 + Math.max(0, this.pitch - .2) * .5; this.dist += (D - this.dist) * ease(on ? 5 : 3.2, dt); this.side += ((G.mode === 'result' ? sideW() / innerWidth * this.dist * .554 * cam.aspect : aim ? .62 : 0) - this.side) * ease(6, dt);
    const fov = (aim ? 46 + (h.lv > 2 ? -3 : 0) : on && h.rp !== 'j' ? h.rp === 'f' ? 50 : h.rp === 'g' ? 54 : 46 : job ? 52 : 58) + (sp > 5.6 ? 6 : 0) + this.kick * 9; this.fov += (fov - this.fov) * ease(5, dt); this.kick *= Math.exp(-6 * dt);
    const yw = this.yaw + this.yo, pt = this.pitch + this.po, cp = Math.cos(pt), dir = c.set(Math.sin(yw) * cp, -Math.sin(pt), Math.cos(yw) * cp), rt = d.set(-Math.cos(yw), 0, Math.sin(yw)); const o = b.copy(this.p).addScaledVector(rt, this.side); o.y += aim ? .12 : .16;
    /* 땅과 나무에 막히면 다가온다. 당길 때는 빠르게, 돌아갈 때는 천천히 */
    const gr = (X, Z) => Math.max(L.h(X, Z), L.water ?? -99), ex = -dir.x * this.dist, ez = -dir.z * this.dist; let ey = -dir.y * this.dist;
    /* 큰 몬스터를 올려다볼 때도 카메라는 풀 위에 떠 있다 */
    const up = clamp(gr(o.x + ex, o.z + ez) + .95 - o.y - ey, 0, 2.4); this.up += (up - this.up) * ease(up > this.up ? 12 : 4, dt); ey += this.up;
    let q = 1; for (let i = 1; i <= 14; i++) { const t = i / 14, X = o.x + ex * t, Y = o.y + ey * t, Z = o.z + ez * t; if (Y < gr(X, Z) + .28 || G.area && this.block(X, Y, Z)) { q = Math.max(.16, (i - 1) / 14); break; } } this.pull += (q - this.pull) * ease(q < this.pull ? 22 : 3.5, dt); const e = this.pull;
    cam.position.set(o.x + ex * e, o.y + ey * e, o.z + ez * e); const gy = gr(cam.position.x, cam.position.z) + .32; if (cam.position.y < gy) cam.position.y = gy; a.copy(cam.position).add(dir); cam.up.set(0, 1, 0); cam.lookAt(a); this.finish(dt);
  }
  block(x, y, z) { for (const s of G.area.near(x, z, .2)) if (s.tall && !s.off && Math.hypot(s.x - x, s.z - z) < s.r + .22) return true; return false; }
  finish(dt) {
    const cam = this.cam; this.shk *= Math.exp(-5.2 * dt); if (this.shk < .003) this.shk = 0; const s = this.shk * this.shk * (S.v?.opt.shake ?? 1) * (calmMotion.matches ? .15 : 1); if (s > 0) { const t = this.t * 13; cam.rotateX(nz(t, 1) * s * .045); cam.rotateY(nz(t, 2) * s * .045); cam.rotateZ(nz(t, 3) * s * .035); cam.position.x += nz(t, 4) * s * .16; cam.position.y += nz(t, 5) * s * .16; }
    if (Math.abs(cam.fov - this.fov) > .01) { cam.fov = this.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  }
  /* 세계의 한 점을 화면 자리(0~1)로 */
  scr(p, o = {}) { a.copy(p).project(this.cam); o.x = a.x * .5 + .5; o.y = .5 - a.y * .5; o.on = a.z < 1 && a.x > -1.02 && a.x < 1.02 && a.y > -1.02 && a.y < 1.02; o.back = a.z >= 1; return o; }
}
