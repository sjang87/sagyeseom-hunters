/* 몬스터의 공격 동작. function* 은 한 장면씩 이어지는 연기라고 생각하면 된다. m.to 로 자세를 정하고 hot 으로 아픈 부위를 켠다 */
import { G, PI, TAU, clamp, lerp, rnd, angDiff, wrap, dirTo, gdist } from './core.js'; import { MON } from './data.js'; import { cast, open } from './foe.js';

export function* hold(m, f, fn) { for (let n = m.q(f), i = 0; i < n; i++) { fn?.(i / n); yield; } }
/* 몸을 돌려 겨누면서 뜸 들이기. 때리기 직전에는 방향이 굳는다 */
function* aim(m, f, k = 1, keep = .72, off = 0) { const n = m.q(f); for (let i = 0; i < n; i++) { const t = m.tg(); if (i < n * keep) m.face(wrap(dirTo(m, t) + off), k); m.look(t, 40); yield; } }
function* turnFace(m, max = 60, tol = .35, k = 1.3) { for (let i = 0; i < max; i++) { const t = m.tg(); m.look(t); if (m.face(t, k) < tol) return; yield; } }
const hot = (m, ids, k, kind, n, r = 0, bad = 0) => cast('H', m.uid, ids, m.pw(k), kind, n, r, bad), cool = m => cast('h', m.uid);
const at = (m, f, s = 0) => [m.x + Math.sin(m.ry) * f + Math.cos(m.ry) * s, m.z + Math.cos(m.ry) * f - Math.sin(m.ry) * s];
/* 앞으로(off 만큼 틀어서, PI 면 뒤로) 내딛기 */
function* lunge(m, d, f, fn, off = 0) { const n = m.q(f), a = m.ry + off; for (let i = 0; i < n; i++) { const k = (1 - i / n) * 2 / n * d * 60; m.go(a, k); fn?.(i / n); yield; } }
function* leap(m, x1, z1, f, H, fn) { const x0 = m.x, z0 = m.z, n = m.q(f); for (let i = 1; i <= n; i++) { const k = i / n; m.x = lerp(x0, x1, k); m.z = lerp(z0, z1, k); m.up = Math.sin(k * PI) * H; fn?.(k); yield; } m.up = 0; }
/* 때리는 순간 머리를 상대 쪽으로 꺾을 각도 */
const side = (m, k = .8) => { const t = m.tg(); return t.none ? 0 : clamp(angDiff(m.ry, dirTo(m, t)), -k, k); };
/* 꼬리치기: 엉덩이를 상대 쪽으로 돌려 겨누고, 휘두르면서 닿을 만큼 뒤로 물러난다. R 은 꼬리가 닿는 거리 */
function* rear(m, f, R) { const n = m.q(f); let d = 0; for (let i = 0; i < n; i++) { const t = m.tg(); d = t.none ? 0 : gdist(m, t); if (i < n * .75) m.face(wrap(dirTo(m, t) + PI), 1.1); yield; } return clamp(d - R, 0, 3); }
const openUp = (m, f) => { m.st = 'dizzy'; m.sT = Math.round(f / (m.rage ? 1.3 : 1)); m.hot = null; m.to(); };
const fast = m => 1 + (m.sp - 1) * .8;
export function* roar(m, big) { yield* turnFace(m, 40, .5); m.to({ hl: -.2, he: -.4, hp: .2, cr: .4, by: -.08 }, 50); yield* hold(m, 20); m.to({ hl: 1.05, he: .25, hp: -.5, mo: 1, by: .12, wo: 1, bp: -.10, tp: .5, ...(m.X.roar || {}) }, 150); cast('R', m.x, m.z, big ? 15 : 13, m.uid); yield* hold(m, 64, k => { m.P.hy.g = Math.sin(k * 26) * .12; m.P.hr.g = Math.sin(k * 33) * .10; }); m.to({}, 40); yield* hold(m, 12); }
export function* walkTo(m, stop, max) { for (let i = 0; i < max; i++) { const t = m.tg(), d = gdist(m, t); if (d < stop) return; m.stride(t, MON[m.kind].spd * m.X.pace * 1.45 * m.sp, 1.2); m.look(t); yield; } }
export function* detour(m) { for (let i = 0; i < 340; i++) { const t = m.tg(); if (i % 12 === 0 && (G.area.clear(m, t, 1, 1.5) || i && m.end)) return; m.stride(t, MON[m.kind].spd * m.X.pace * 1.6 * m.sp, 1.2); m.look(m.wp || t); yield; } }
/* ── 꽃등팽이 ── */
function* snButt(m) { m.to({ he: -1.0, hl: .95, hp: -.2, bz: -.35, bp: -.10, mo: .2 }, 45); yield* aim(m, 30, 1.2); cast('F', 'whoosh', m.x, m.z, m.ry); const a = side(m); m.to({ he: 1.55, hl: -.55, hp: .26, bz: 1.0, bp: .09, mo: .6, hy: a }, 620 * fast(m), 36); hot(m, 'head', 1, 1, 13, .15); yield* lunge(m, 1.7, 12, null, a * .6); cast('F', 'stomp', ...at(m, 4.6), 1); m.to({ he: 1.1, hl: -.7, hp: .15, bz: .4 }, 60); yield* hold(m, 14); m.to({}, 22); yield* hold(m, 18); }
const snWalk = function* (m) { yield* walkTo(m, 5.2, 120); };
function* snTail(m) { const t = m.tg(), s = angDiff(m.ry + PI, dirTo(m, t)) > 0 ? 1 : -1; m.to({ ty: 1.5 * s, tp: .5, bw: .30 * s, hy: -.8 * s, bp: .05 }, 40); const d = yield* rear(m, 27, 3.6); cast('F', 'whoosh', ...at(m, -3), m.ry); m.to({ ty: -1.9 * s, tp: .12, bw: -.85 * s, hy: .5 * s }, 330 * fast(m), 30); hot(m, 'tail', .7, 0, 17, .25); yield* lunge(m, d, 10, null, PI); yield* hold(m, 8); m.to({}, 24); yield* hold(m, 18); }
function* snSpit(m) { m.to({ hl: 1.05, he: -.6, hp: -.5, puff: 1, mo: .15 }, 36); yield* aim(m, 30); m.to({ hl: .25, he: 1.0, hp: .12, mo: 1.2, bz: .2 }, 420, 26); const t = m.tg(), n = m.rage ? 5 : 3; yield* hold(m, 4); for (let i = 0; i < n; i++) { const [x, z] = open(t.x + (i ? rnd(-4.3, 4.3) : 0), t.z + (i ? rnd(-4.3, 4.3) : 0)), p = m.at('lip', 0, 1.42, 4); cast('L', 'slime', p.x, p.y, p.z, x, z, m.q(42), 3.4, 1.85, m.pw(.55), 0, 'slow'); cast('F', 'spit', m.x, m.z, 0, m.uid); m.kick({ he: 7, hp: 3 }); yield* hold(m, 7); } m.to({}, 26); yield* hold(m, 26); }
function* snBloom(m) { m.to({ by: -.30, sv: 1, puff: -.9, hl: -.55, he: -1.0, tp: .2 }, 20); cast('T', 'c', m.x, m.z, 6.4, 0, 0, m.q(50)); cast('F', 'growl', m.x, m.z, 0, m.uid); yield* hold(m, 50); m.to({ by: .42, puff: 1.6, hl: .9, hp: -.3, mo: .8 }, 520, 26); yield* hold(m, 3); cast('S', 'c', m.x, m.z, 6.4, 0, 0, m.pw(1.05), 1); cast('F', 'bloom', m.x, m.z, 0, m.uid); yield* hold(m, 15); m.to({ hl: -.6, by: -.06, weary: 1 }, 24); yield* hold(m, 54); }
/* 껍데기에 쏙 들어가 팽이처럼 돌며 달려든다 */
function* tuck(m, f = 22) { m.ball(1); cast('F', 'tuck', m.x, m.z, 0, m.uid); yield* hold(m, f); }
function* snRoll(m) {
  yield* turnFace(m, 30, .6); yield* tuck(m, 22); const n = m.rage ? 3 : 2;
  for (let r = 0; r < n; r++) { let a = dirTo(m, m.tg()); const f = m.q(r ? 24 : 36); cast('T', 'l', m.x, m.z, a, 18, 1.8, f); for (let i = 0; i < f; i++) { m.spv = lerp(.08, .52, i / f); yield; } hot(m, 'shell', 1.05, 1, 62, .15); cast('F', 'whoosh', m.x, m.z, a); let b = 0; for (let i = 0; i < 58 / m.sp; i++) { m.spv = .52; m.tiltF = Math.min(.2, (m.tiltF || 0) + .02) * Math.cos(angDiff(m.ry, a)); if (m.go(a, 19.5 * m.sp * (i > 48 ? .6 : 1))) { cast('F', 'bump', m.x, m.z, 0, m.uid); if (b++) break; a = dirTo(m, m.tg()); } yield; } cool(m); m.tiltF = 0; for (let i = 0; i < m.q(12); i++) { m.spv *= .9; yield; } }
  m.ry = wrap(m.ry); m.ball(0); openUp(m, 104);
}
function* snSpin(m) { yield* tuck(m, 20); const n = m.rage ? 4 : 3; for (let i = 0, f = m.q(26); i < f; i++) { m.spv = lerp(.05, .6, i / f); yield; } for (let i = 0; i < n; i++) { cast('P', 'petal', m.x, m.z, i * .22, 8.4, 11, TAU * 10 / 11, m.pw(.55)); yield* hold(m, 28); } for (let i = 0; i < 16; i++) { m.spv *= .86; yield; } m.ball(0); openUp(m, 66); }
/* 거리와 상황에 따라 [공격, 고를 확률]을 돌려준다 */
export const BRAIN = {
  snail: (m, t, d, back) => back && d < 6.4 ? [[snTail, 5], [snRoll, 1], [snBloom, 1]] : d < 6 ? [[snButt, 6], [snBloom, 2.4], [snRoll, 1.4], [snSpin, m.rage ? 2.5 : .6]] : d < 16 ? [[snRoll, 4], [snSpit, 3.6], [snWalk, 2.6], [snSpin, m.rage ? 2 : 0]] : [[snRoll, 5], [snWalk, 3], [snSpit, 1]],
};
export const MOVESET = { snail: { snButt, snTail, snSpit, snBloom, snRoll, snSpin } };
/* 앞을 보고 해야 하는 공격: 상대가 이보다 옆에 있으면 먼저 몸을 돌린 다음에 한다 */
export const FRONT = new Map([[snButt, .55], [snSpit, .9]]);
export function* begin(m, f, t, a) { const k = FRONT.get(f); if (k !== undefined && Math.abs(a) > k) yield* turnFace(m, 46, k * .7, 1.7); yield* f(m, t); }
export { aim, turnFace, hot, cool, at, lunge, leap, openUp, fast, tuck, cast, open, side, rear };
